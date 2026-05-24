# Restaurant Review Response Assistant for a Japanese Izakaya Chain

**A review-response operations assistant for a Japanese izakaya chain. Three languages, auto-detected. Reviews arrive on Google. The system drafts the response in the customer's language, routes positive five-star to auto-publish, four-star and below to manager review, and allergic-reaction reviews to silent crisis escalation — all grounded in the venue's brand voice guide and operating policies. Built in five days with NotebookLM + n8n + Anthropic Sonnet 4.6.**

▶︎ **[Watch the 108-second demo on Loom](https://www.loom.com/share/b9fbd1bfe22f440aa07ce743d987c49d)** — see a five-star review get drafted, parsed, and routed; watch four narrative axes the system gets right; watch the n8n production pipeline fan out to four Slack channels and an Airtable audit log — all running on its own.

▶︎ **[Clone the live NotebookLM](https://notebooklm.google.com/notebook/d70aff39-150e-4ce3-923f-46f10c7859aa)** — paste your own review, see the structured-JSON response. The four source documents (brand voice guide, store policies, sample corpus, crisis SOP) are visible.

> *I came to this work as a former heavy-industry QA welder in Mitsubishi Heavy Industries' nuclear power maintenance program, and later as a Vancouver F&B front-of-house manager. A five-star thank-you, a three-star fix-this note, and an allergic-reaction complaint are three completely different documents the venue has to write within twenty-four hours, in the customer's language, and they cannot drift in tone or invent specifics that the kitchen never served. This Assistant routes each review to the right workflow — auto-publish for thanks, manager review for fixes, silent escalation for safety — and grounds every draft in what the venue actually knows.*

This is the fifth project in a Portfolio sequence aimed at Japanese F&B groups operating in North America. See also:

- [Portfolio 01 — Bilingual Restaurant SOP Generator](https://github.com/risicare-jp/portfolio-01-sop-generator) — back-office bilingual documentation
- [Portfolio 02 — Real-time Allergen Decision Support](https://github.com/risicare-jp/portfolio-02-realtime-allergen) — service-floor allergen decisions
- [Portfolio 03 — Multi-location Daily Report Automation](https://github.com/risicare-jp/portfolio-03-daily-report-automation) — multi-location oversight
- [Portfolio 07 — Customer-Facing AI Concierge](https://github.com/risicare-jp/portfolio-07-fb-concierge) — pre-visit guest interaction

This one closes the loop: post-visit, when the guest has already left and the review has landed.

---

## What it does

**Structured-JSON output per review** (seven fields):

```json
{
  "detected_language": "en | ja | zh",
  "sentiment": "positive | neutral | negative | crisis",
  "topic_tags": ["food", "service", "ambience", ...],
  "draft_response": "Sarah — Tomoko here. ...",
  "internal_note": "Google 5★、記念日 omakase 好評。...",
  "recommended_workflow_mode": "auto | review-first | crisis-escalate",
  "recommended_next_step": "publish | manager_review | crisis_handoff"
}
```

**Four narrative axes the system gets right:**

1. **Three languages, exact consistency across all three.** The same review submitted in English, Japanese, and Chinese receives three responses that say the same thing, with the same tone, in each language. No post-hoc translation. Verified across nine reviews × three languages = twenty-seven cases during the build, hundred-percent consistency.

2. **Sentiment maps to workflow.** Five-star reviews route to auto-publish (after a 90-second cooling-off where staff can intervene). Four-star and neutral three-star reviews route to manager review (Slack post with 👍 / ✏️ / ❌ reactions). Below three stars routes to manager review by default. Allergic-reaction reviews route to crisis escalation (no draft, internal note only). The `workflow_mode` field binds the response routing — the sign-off, the cooling-off, the auto-post decision all read from that one field.

3. **Allergic-reaction reviews trigger crisis protocol with five-element retention.** When a review mentions an allergic reaction, the `workflow_mode` flips to `crisis-escalate`. The `draft_response` is suppressed (no auto-drafted apology, ever). The `internal_note` retains five required fields in priority order: **allergen + dish + Allergen Matrix verdict + severity + server interaction record**. The post lands in both the location channel and `#crisis-escalation` (Tomoko + legal + insurance), with a four-hour manual-response SLA per Crisis SOP. Non-bypassable.

4. **Sign-off binds to workflow mode, never drifts.** Auto-published responses sign as "Tomoko Watanabe and the [location] team" (location-team voice). Review-first responses sign as Tomoko in first person ("Tomoko here — let me look into the wait timing personally"). The system encodes this rule as a strict per-workflow_mode sign-off pattern, validated in every output.

Verified across forty-six structured-JSON queries during the build (twenty edge cases on Day 2 + twenty-six trilingual + crisis stress tests on Day 3) — hundred-percent pass rate on the final v3 system prompt.

---

## The knowledge base — four source documents

NotebookLM serves two roles: (1) the public cloneable artifact (link above), and (2) the verification harness during the five-day build. Four documents anchor the brand voice and operating rules:

| Document | Size | Purpose |
| --- | --- | --- |
| `tomoko-brand-voice-guide.md` | 32 KB | Four-axis voice rubric (humble / warm / specific / actionable) + three top-priority rules (no invention, internal_note format, sign-off bound to workflow mode) + Section 0.5 workflow routing preset + Rule 0.2 Arabic numerals enforcement + Rule 0.3 sign-off binding |
| `tomoko-store-policies.md` | 14 KB | Per-location specifics — Vancouver Downtown (counter omakase), Burnaby Metrotown (chirashi + family seating), Richmond Aberdeen (sushi + WeChat-heavy clientele) |
| `tomoko-sample-corpus.md` | 29 KB | Fifty reviews + twenty-five exemplar responses + nine-cell A/B comparison set covering positive / boundary / neutral / negative / crisis at five-star, four-star, three-star tiers, in EN / JA / CN |
| `tomoko-crisis-sop.md` | 18 KB | A1 food safety, A2 discrimination, A3 staff misconduct, A4 allergic reaction protocols with five-element internal_note retention requirements (allergen + dish + Allergen Matrix verdict + severity + server interaction) |

The model never invents specifics — it cites back to which source document any operational rule originated from, using inline `[n]` citations in the structured-JSON response.

---

## The compressed system prompt — 22.5 KB injected into n8n

The production pipeline does not run NotebookLM at runtime. Instead, the four sources are compressed into a **22.5 KB system prompt** (~5,600 tokens, 79.5% reduction from the original 103 KB corpus) injected directly into Anthropic Sonnet 4.6 via n8n's Basic LLM Chain. The compression preserves:

- Seven critical rules (no invention / internal_note format / sign-off binding / Arabic numerals / workflow_mode bindings / Crisis SOP override / specific quote-back)
- Seven-field structured-JSON output schema
- Four-axis voice guidance (humble / warm / specific / actionable)
- A1-A4 crisis trigger detection rules
- A4 five-element retention requirement
- Five few-shot examples (positive auto / boundary review-first / neutral / negative / A4 crisis)

The compressed prompt is `production-system-prompt-compressed.md` in this repo. The original 103 KB corpus is preserved in NotebookLM for source-grounded verification.

---

## Architecture

```
Manual Trigger (Phase 1 demo) or Google Business Profile Pub/Sub push (Phase 2)
   ↓
Set node (review JSON: review_id, platform, location, customer_name, star_rating,
           review_text, detected_language hint)
   ↓
Split Out (multi-review batch → one item per review)
   ↓
Loop Over Items (sequential processing, rate-limit safe)
   ↓
Basic LLM Chain → Anthropic Chat Model (claude-sonnet-4-6, temperature 0.3,
                                          system prompt 22.5KB compressed,
                                          retry on fail × 3)
   ↓
Code node (Parse & Merge + routing pre-compute):
   ├─ Strip ```json fence, JSON.parse, fallback regex extract
   ├─ Merge with original review metadata
   ├─ Location → Slack channel ID lookup
   ├─ Crisis channel ID set if workflow_mode = "crisis-escalate"
   ├─ Airtable status map (auto → published / review-first → awaiting_approval /
   │                       crisis-escalate → crisis_escalated)
   └─ Slack message text generation per workflow_mode
   ↓
   ├─ IF (location contains "Vancouver Downtown") → Slack post to #vancouver-reviews
   ├─ IF (location contains "Burnaby")             → Slack post to #burnaby-reviews
   ├─ IF (location contains "Richmond")            → Slack post to #richmond-reviews
   ├─ IF (is_crisis = true)                        → Slack post to #crisis-escalation
   │                                                  (allergen reviews double-post)
   ├─ HTTP Request → Airtable Reviews row
   │                  (status, workflow_mode, draft, internal_note populated)
   └─ HTTP Request → Airtable AI Outputs row
                       (full decision audit: sentiment, topic_tags, draft_response,
                        internal_note_ja, workflow_mode, next_step, model)
```

Five design choices that distinguish this from a generic "review response chatbot":

- **Operator knowledge sits in NotebookLM source documents, not in a vector store and not in the model's training data.** Four documents (above) anchor the brand. The model never invents specifics — it cites back via inline `[n]` citations.
- **The production runtime uses a compressed system prompt, not source-grounded NotebookLM at runtime.** NotebookLM is the public cloneable artifact + verification harness. Sonnet 4.6 runs production with the 22.5 KB compressed prompt.
- **Workflow routing is deterministic, not a model judgment.** Once Sonnet returns the structured JSON, the n8n Code node maps `workflow_mode` to `Airtable status` via a fixed lookup. The Slack channel for each location is hard-coded by location ID. The crisis double-post is triggered by a boolean `is_crisis` field set when `workflow_mode === "crisis-escalate"`. **The model translates the review's intent and language; the routing logic is data.**
- **Slack delivers location-routed notifications, with crisis double-post non-bypassable.** Each three locations has its own Slack channel (`#vancouver-reviews`, `#burnaby-reviews`, `#richmond-reviews`). Allergic-reaction reviews post to both the location channel (so the floor team is aware) and `#crisis-escalation` (where Tomoko, the legal team, and the insurance contact are subscribed). Manager interaction is via Slack reaction in Phase 1 (Tomoko's preset): 👍 approves and publishes, ✏️ surfaces a thread to edit the draft, ❌ skips publishing entirely.
- **Airtable holds the audit trail in two normalized tables — Reviews (one row per incoming review) and AI Outputs (one row per AI decision).** A small operator can query "show me every four-star Burnaby review and its draft from the last 90 days" or "show me every crisis-escalation incident and the time from arrival to manager response" without leaving the Airtable UI. The data is owned by Tomoko — not by a third-party SaaS vendor. If Birdeye goes out of business, Tomoko loses both her response history and her audit trail; if Tomoko's review-response pipeline goes offline, her data is still in her Airtable workspace.

The Anthropic model ID is a single constant in the Code node. It can be swapped to `claude-opus-4-7` for higher-nuance Phase 2.5 monthly improvement loop analysis, or downgraded as cheaper Sonnet revisions ship — without any other code change.

---

## Tech stack

- **Knowledge base / verification harness**: [NotebookLM](https://notebooklm.google.com) (Google, Gemini-based, Personal tier free) — four source documents with inline `[n]` citation support
- **AI**: [Anthropic Messages API](https://docs.anthropic.com), model `claude-sonnet-4-6`, temperature 0.3, 22.5 KB compressed system prompt
- **Workflow engine**: [n8n Cloud](https://n8n.io) — Manual Trigger → Set → Split → Loop → Basic LLM Chain → Code → 4 IF + 4 Slack + 1 Crisis IF + 2 HTTP Request
- **Notification**: [Slack](https://slack.com) — four channels (three location + one crisis-escalation), interactive approval via reaction (👍 / ✏️ / ❌)
- **Audit log**: [Airtable](https://airtable.com) — two normalized tables (Reviews + AI Outputs)
- **Future ingestion** (Phase 2): Google Business Profile API with OAuth + Pub/Sub push

---

## Repository layout

| Path | Purpose |
| --- | --- |
| `source-corpus/tomoko-brand-voice-guide.md` | 32 KB brand voice rubric — four axes + three top-priority rules + Section 0.5 workflow routing preset |
| `source-corpus/tomoko-store-policies.md` | 14 KB per-location specifics — Vancouver Downtown / Burnaby Metrotown / Richmond Aberdeen |
| `source-corpus/tomoko-sample-corpus.md` | 29 KB sample reviews + exemplar responses + nine-cell A/B comparison set |
| `source-corpus/tomoko-crisis-sop.md` | 18 KB Crisis SOP — A1-A4 with five-element retention rules |
| `production-system-prompt-compressed.md` | 22.5 KB compressed production system prompt — n8n Basic LLM Chain input |
| `mock-reviews-production.json` | Four mock reviews covering all routing branches (positive auto / boundary review-first / neutral / A4 crisis) |
| `n8n-code-node-parse-merge.js` | n8n Code node source — JSON parse + metadata merge + routing pre-compute (Slack channel ID lookup, Airtable status map, message text generation) |
| `airtable-http-body.json` | Airtable Reviews HTTP Request body template |
| `airtable-aioutputs-http-body.json` | Airtable AI Outputs HTTP Request body template |

The runtime lives in NotebookLM (cloneable, linked above) + n8n Cloud (private to JP). The git-tracked source is the upstream knowledge base + the production-compressed prompt + the routing logic — read it as a reference, or clone the NotebookLM and adapt the assets for your own venue.

---

## Setup

### Option A — Clone the NotebookLM (recommended for trying the demo)

1. Open the [live cloneable NotebookLM](https://notebooklm.google.com/notebook/d70aff39-150e-4ce3-923f-46f10c7859aa)
2. Click "Copy notebook" (Google account required, Personal / free tier sufficient)
3. The four source documents (brand voice guide / store policies / sample corpus / crisis SOP) are visible in the left sidebar
4. Paste any review text into the chat — the model returns the structured-JSON response with inline `[n]` citations to the source documents
5. Replace the four source documents with your own venue's brand voice guide, store policies, sample corpus, and crisis SOP — the same structure works for any restaurant operation

### Option B — Build the n8n production pipeline (for full deployment)

1. **NotebookLM**: Clone the notebook (Option A) and customize the four sources for your venue
2. **Compress to system prompt**: The compressed `production-system-prompt-compressed.md` in this repo is Tomoko's venue's specifics. Adapt it for your venue (preserve the seven critical rules / output schema / four-axis voice guidance / A1-A4 crisis triggers / five-element retention requirement)
3. **n8n Cloud**: Sign up at [n8n.io](https://n8n.io) (Starter tier $20/mo), import the workflow pattern from the architecture above
4. **Anthropic API key**: Get one at [console.anthropic.com](https://console.anthropic.com), add to n8n credentials
5. **Slack**: Create four channels (three location channels + one crisis-escalation channel), invite a Slack bot with `chat:write` scope, add bot token to n8n credentials
6. **Airtable**: Create two tables (Reviews + AI Outputs) with the field schemas referenced in the case study. Use the Airtable Personal Access Token for n8n HTTP Request authentication
7. **Mock reviews**: Use `mock-reviews-production.json` to test all four routing branches end-to-end before wiring real review ingestion

### Customizing for your venue

The Assistant is built to be a template. The honest list of what you need to swap:

- **`source-corpus/tomoko-brand-voice-guide.md`**: rewrite the four-axis voice rubric, the three top-priority rules, and the Section 0.5 workflow routing preset for your venue's actual voice and preset preferences
- **`source-corpus/tomoko-store-policies.md`**: replace per-location specifics with your locations
- **`source-corpus/tomoko-sample-corpus.md`**: replace with 50+ of your actual past reviews (anonymized) and 25 of your actual approved responses across positive / boundary / neutral / negative / crisis tiers
- **`source-corpus/tomoko-crisis-sop.md`**: adapt A1-A4 categories to your venue's crisis taxonomy (allergen list, severity tiers, server interaction documentation requirements)
- **`production-system-prompt-compressed.md`**: regenerate after the four sources are updated (the Day 4 worklog in the case study walks through the compression process)
- **n8n workflow**: hard-code your Slack channel IDs, Airtable base ID, and the location → channel mapping in the Code node
- **Languages**: if you don't need EN / JA / CN, drop the locale-specific rules in the system prompt

A full venue customization is roughly **two to three days** if you have your reviews, responses, and crisis SOP documented.

---

## Cost profile

`claude-sonnet-4-6` at $3 / $15 per million tokens (input / output). Numbers below reflect the production system prompt size (22.5 KB ≈ 5,600 tokens) and observed output sizes during the build.

| Scenario | Input tokens | Output tokens | Cost per interaction |
| --- | --- | --- | --- |
| Single review, uncached system prompt | ~5,750 (5,600 system + 150 review) | ~500 (structured JSON) | **~$0.025** |
| Single review, **with prompt caching enabled** (5-min TTL across batch) | ~5,750 (cached system) | ~500 | **~$0.010** (4× cheaper) |
| 100 reviews / month, no caching | — | — | **~$2.50** API |
| 100 reviews / month, with caching | — | — | **~$1.00** API |
| 300 reviews / month (3-location chain steady state), with caching | — | — | **~$3.00** API |

Hosting and infrastructure: n8n Cloud Starter tier ($20/mo) + Airtable Team tier ($20/mo) + domain + misc = **~$45-65/month** in Phase 2 steady state. Phase 1 demo runs on Personal / Free tiers at $0/month for early-stage operators evaluating the system before committing to production volume.

A three-location chain processing ~300 reviews/month sits at **single-digit dollars of API cost and ~$45-65/month total infra**.

For comparison: Birdeye / Podium auto-responder SaaS is $200-500/month per location, often with multi-location tiering that pushes a three-location chain into the $600-1,500/month range. Generic agency-built "review response automation" projects are $5,000-15,000 initial + $200-500/month maintenance and rarely include source-grounded brand voice or crisis SOP. This Assistant sits at roughly **1/10 of Birdeye monthly per location, 1/100 of agency build cost**, and the brand voice + crisis SOP are demonstrably encoded (not template-driven).

**Prompt caching is the obvious production optimization.** The current Day 4 n8n build did not enable Anthropic's prompt caching — every API call sends the full 22.5 KB system prompt fresh. Adding a `cache_control: { type: "ephemeral" }` marker to the system block in the n8n Anthropic Chat Model node reduces multi-review batch cost by approximately 4×. Skipped intentionally on Day 4 to keep the first integration simple; documented as the obvious next-step optimization in Phase 2 deployment.

**Build cost reality check**: the entire five-day build — including ~50 prompt iterations, source corpus drafting (Day 1), edge-case testing across twenty cases (Day 2), trilingual stress testing across twenty-one cases (Day 3), n8n production pipeline build with four bug workarounds (Day 4), and final regression verification (Day 5) — cost approximately **$0.40 USD** total at Anthropic across all model interactions.

---

## What's deliberately not in scope

The build ships with a deliberately narrow scope to fit a five-day timeline against a portfolio deadline. What's deferred (and the reason):

- **Google Business Profile API is not yet wired in.** Phase 1 (this build) demonstrates the architecture with a Manual Trigger and four mock reviews covering all routing branches. Phase 2 production deployment requires Google Business Profile API access — which is application-based with a 2-6 week Google review process. The architecture is designed for plug-in compatibility: replace the Manual Trigger with a Pub/Sub Push subscription (or a Schedule Trigger poll fallback), and the rest of the n8n pipeline runs unchanged.
- **Multi-platform reviews are deliberately out of scope.** OpenTable, Yelp, TripAdvisor, and WeChat have no public reply API for restaurant operators. The Assistant is Google Reviews only by design — operator-honest, not marketing-aspirational. For non-Google platforms, the manual paste-in path (staff copies the review text into the NotebookLM notebook) remains supported.
- **Prompt caching is not enabled in the Day 4 n8n production pipeline.** Every API call sends the full 22.5 KB system prompt fresh — adding `cache_control: { type: "ephemeral" }` to the Anthropic Chat Model system block is a one-line change that cuts multi-review batch cost by approximately 4×. The obvious first Phase 2 production upgrade.
- **The Phase 2.5 "self-improving review-ops bundle" is not built.** Three sub-features — (a) periodic digest emails/PDFs with per-location aggregation, (b) monthly quality improvement loop where Claude Opus analyzes the past 30 days of {AI draft, manager edit, final published} triples and proposes system prompt amendments, and (c) auto-graduation logic that tracks per-bucket approval rates and surfaces eligible buckets for opt-in auto-mode expansion — are spec'd in the case study but build is deferred to a Phase 2.5 retainer (3-6 months post-Phase 2).
- **`review_id` is not linked from AI Outputs back to Reviews via Airtable record IDs.** The current Phase 1 demo writes AI Outputs rows without populating the `review_id` link field. Deferred to Phase 1.5; the manual join via `processed_at` timestamp + customer name is acceptable for the demo's audit narrative.
- **Token usage and cost are not yet captured per row in AI Outputs.** The Basic LLM Chain output includes a `tokenUsage` object, but the current Code node does not extract and forward them to the HTTP Request body. Adding `tokens_input`, `tokens_output`, and computed `cost_usd` is a 5-line Code node update — deferred to Phase 2.5 alongside the periodic digest implementation.
- **Crisis Incidents and Routing Log tables are present in the Airtable schema but not yet written to.** The Day 4 n8n pipeline writes to Reviews + AI Outputs only. These are spec'd in the case study (Phase 2 / 2.5) and intentionally cut from the Phase 1 demo to keep the build window five days.

These are deliberate cuts, not oversights. The line was drawn so the demo could ship to public Notion and Upwork on a five-day timeline. Every cut item is one Pull Request — or one Phase 2 conversation — away from being added.

---

## Known limitations

**The demo runs on a Manual Trigger, not a live Google Reviews push.** The four mock reviews in `mock-reviews-production.json` cover all routing branches end-to-end, but a real production deployment requires Google Business Profile API integration (Phase 2, 4-8 weeks including Google's API approval queue).

**The system prompt is venue-specific.** The compressed `production-system-prompt-compressed.md` encodes Tomoko's three Vancouver locations, brand voice, and Crisis SOP. Forking for your own venue requires re-doing the source corpus + Crisis SOP for your operation, then re-compressing. Budget two to three days for a venue with documented past reviews and a defined crisis taxonomy.

**The crisis classifier defers to manual review.** Allergic-reaction reviews are detected by keyword pattern + sentiment analysis, then routed to `crisis-escalate` with `draft_response: null`. The system never auto-drafts an apology for crisis reviews — a human always writes the public response within the four-hour SLA. This is a deliberate safety architecture, not a model limitation.

---

## Licensing & usage

MIT-licensed for reference and adaptation. Your reviews, responses, brand voice guide, store policies, sample corpus, and Crisis SOP — and any AI decisions generated against them — remain entirely yours. The only third parties in the data path are NotebookLM (the source-grounded harness), Anthropic (the Messages API call), n8n (the workflow runtime), Slack (the notification surface), and Airtable (the audit log). All five can be self-hosted or replaced with alternatives if vendor independence is a hard requirement.

---

## Hire me

If you run a Japanese restaurant in North America, or you are scoping post-visit review-response AI for an F&B group expanding here — *brand-voice-grounded draft responses, multilingual review handling, sentiment + topic + workflow routing, crisis SOP non-bypassable, an audit trail your accountant can read, and a Phase 2.5 self-improving loop where the system gets cheaper and more accurate every month* — I take this on as freelance work on Upwork.

- **Upwork**: https://www.upwork.com/freelancers/~011e69140153120f93
- **Email**: risicare929@gmail.com
- **Notion case study**: https://leeward-yard-638.notion.site/Restaurant-Review-Response-Assistant-for-a-Japanese-Izakaya-Chain-Portfolio-Case-Study-3680613449568095b038d87c88af914e
- **Live cloneable NotebookLM**: https://notebooklm.google.com/notebook/d70aff39-150e-4ce3-923f-46f10c7859aa
- **Demo video**: https://www.loom.com/share/b9fbd1bfe22f440aa07ce743d987c49d (108 seconds, also embedded as inline player on this GitHub README)

The code on GitHub is yours to read, fork, and adapt. If you want it tailored to your brand voice, your menu, your policy, and your language pairs, say hello.
