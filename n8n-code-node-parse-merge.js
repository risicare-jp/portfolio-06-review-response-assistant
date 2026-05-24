// Parse Claude JSON output + merge with original review metadata
// + precompute Slack message + Airtable status (replaces Switch routing)

const raw = $input.item.json.text
  || $input.item.json.response?.generations?.[0]?.[0]?.text
  || $input.item.json.output
  || '';

const cleaned = raw
  .replace(/^```json\s*\n?/i, '')
  .replace(/\n?```\s*$/i, '')
  .trim();

let ai;
try {
  ai = JSON.parse(cleaned);
} catch (err) {
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Claude output not parseable as JSON: ' + cleaned.substring(0, 200));
  ai = JSON.parse(match[0]);
}

const review = $('Split Reviews').item.json;

// Slack channel IDs (per Slack workspace「Tomoko's Vancouver Chain」)
// IDs are stable; channel names can be renamed without breaking the workflow
const locationToChannelId = {
  'Vancouver Downtown': 'C0B536F4H9B',  // #vancouver-reviews
  'Burnaby Metrotown': 'C0B506XDA11',   // #burnaby-reviews
  'Richmond Aberdeen': 'C0B506Z47MH'    // #richmond-reviews
};
const CRISIS_ESCALATION_CHANNEL_ID = 'C0B56HUML7L';  // #crisis-escalation

const mode = ai.recommended_workflow_mode;
const slackPrimaryChannel = locationToChannelId[review.location] || 'C0B536F4H9B';
const slackCrisisChannel = mode === 'crisis-escalate' ? CRISIS_ESCALATION_CHANNEL_ID : null;

// Airtable status mapping
const statusMap = {
  'auto': 'published',
  'review-first': 'awaiting_approval',
  'crisis-escalate': 'crisis_escalated'
};
const airtableStatus = statusMap[mode] || 'pending';

// Slack message text per workflow_mode
const stars = '★'.repeat(review.star_rating) + '☆'.repeat(5 - review.star_rating);
const header = `*${review.platform}* | *${review.location}* | ${stars} | ${review.customer_name}`;
const reviewBlock = `> ${review.review_text.replace(/\n/g, '\n> ')}`;
const tags = (ai.topic_tags || []).map(t => `\`${t}\``).join(' ');

let slackMessage;
if (mode === 'auto') {
  slackMessage = [
    `:white_check_mark: *Auto-published response*  (sentiment: ${ai.sentiment}, ${tags})`,
    header,
    reviewBlock,
    '',
    '*Draft (published as-is):*',
    ai.draft_response,
    '',
    `_Internal: ${ai.internal_note}_`
  ].join('\n');
} else if (mode === 'review-first') {
  slackMessage = [
    `:eyes: *Review needed before publish*  (sentiment: ${ai.sentiment}, ${tags})`,
    header,
    reviewBlock,
    '',
    '*Suggested draft (NOT published yet — approve below):*',
    ai.draft_response,
    '',
    `_Internal: ${ai.internal_note}_`,
    '',
    `:point_up: React :+1: to approve and publish, :pencil2: to edit, :x: to skip. Next step: \`${ai.recommended_next_step}\``
  ].join('\n');
} else if (mode === 'crisis-escalate') {
  slackMessage = [
    `:rotating_light: *CRISIS DETECTED — ${ai.recommended_next_step.toUpperCase()}*  (sentiment: ${ai.sentiment}, ${tags})`,
    header,
    reviewBlock,
    '',
    '*Draft response: SUPPRESSED (manual reply required per Crisis SOP).*',
    '',
    `*Internal note (priority retention):*`,
    `\`\`\`${ai.internal_note}\`\`\``,
    '',
    `:rotating_light: Tomoko + location manager must respond within 4 hours per Crisis SOP.`
  ].join('\n');
} else {
  slackMessage = `[Unknown workflow_mode "${mode}"] ${header}\n${reviewBlock}\nInternal: ${ai.internal_note}`;
}

return {
  json: {
    review_id: review.review_id,
    platform: review.platform,
    location: review.location,
    customer_name: review.customer_name,
    star_rating: review.star_rating,
    review_text: review.review_text,
    review_language_hint: review.review_language_hint,

    detected_language: ai.detected_language,
    sentiment: ai.sentiment,
    topic_tags: ai.topic_tags,
    draft_response: ai.draft_response,
    internal_note: ai.internal_note,
    workflow_mode: mode,
    next_step: ai.recommended_next_step,

    slack_primary_channel: slackPrimaryChannel,
    slack_crisis_channel: slackCrisisChannel,
    slack_message: slackMessage,
    airtable_status: airtableStatus,
    is_crisis: mode === 'crisis-escalate',
    processed_at: new Date().toISOString()
  }
};
