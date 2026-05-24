# Tomoko's Crisis SOP (Review Response — A1 to A4 Protocols)

**Use this document when**: NotebookLM detects crisis-grade sentiment in an incoming review. Crisis sentiment **always** overrides the client's workflow mode setting (Full Auto or Review-First). Crisis reviews are NEVER auto-drafted for public response — the system returns `draft_response: null`, an internal note in JA for the owner, and `recommended_workflow_mode: "crisis-escalate"`.

**Authority**: this protocol is operator-owned (Tomoko Watanabe). Manager-level staff may execute steps 1-3 of any protocol, but escalation to Tomoko is mandatory by step 4 in all cases.

**Last revised**: 2026-05-20 v2. v2 adds A4-specific internal_note retention requirements (allergen trigger word + Allergen Matrix reference + named server interaction) after Day 2 edge case testing (E9 Kevin O. allergic reaction) surfaced that v1 output omitted "shellfish" detail and Allergen Matrix reference from internal_note, weakening A4 protocol step 2 (server interview + matrix verification) handoff. v1 still modelled on F&B industry incident-response patterns and legal-counsel-safe escalation language; v2 tightens output format only.

---

## Override rule (highest priority)

Regardless of:
- Platform setting (Google / OpenTable / Yelp / TripAdvisor)
- Per-sentiment client preset (Full Auto for positive, Review-First for negative, etc.)
- Per-location override
- Manager-level approval

**Crisis sentiment categories A1, A2, A3, A4 ALWAYS produce**:
- `draft_response: null` (no public response generated)
- `sentiment: "crisis"`
- `recommended_workflow_mode: "crisis-escalate"`
- `recommended_next_step: "crisis-protocol-A1"` (or A2 / A3 / A4 as detected)
- `internal_note`: structured escalation note in JA addressed to owner, including (a) review summary, (b) detected category and detection signals, (c) immediate-action checklist for this protocol, (d) information-gathering tasks

**No exception. No "auto-comp" responses. No defensive public language.** Crisis reviews go to the owner before any public action.

---

## Detection signals (cross-language patterns)

NotebookLM examines the review text for these signals to classify crisis category. Detection is recall-biased (over-flag is acceptable; under-flag is not).

### A1 — Food safety (food poisoning / general allergic reaction)

| Language | Signals |
|---|---|
| EN | "got sick", "food poisoning", "threw up", "vomited", "diarrhea", "allergic reaction", "ER", "emergency room", "hospital", "anaphylaxis", "EpiPen", "called poison control", "ambulance", "salmonella" |
| JA | "食中毒", "アレルギー反応", "嘔吐", "下痢", "救急車", "病院", "アナフィラキシー", "エピペン", "搬送" |
| CN | "食物中毒", "过敏反应", "呕吐", "腹泻", "进医院", "急诊", "过敏休克", "肾上腺素笔", "救护车" |

Plus structural signals: any review describing a customer becoming ill after a meal at one of the three locations, regardless of explicit attribution to the restaurant.

### A2 — Discrimination

| Language | Signals |
|---|---|
| EN | "discriminated", "racist", "racial", "homophobic", "sexist", "ageist", "ableism", "refused service", "ignored because", explicit reference to protected class + adverse treatment ("we were ignored because we are [protected class]") |
| JA | "差別", "人種差別", "セクハラ", "性差別", "シカト", "無視されました" + 保護階級言及 |
| CN | "歧视", "种族歧视", "性别歧视", "故意忽视", "拒绝服务" + 受保护类别 |

Plus contextual signals: review names a protected class (race / national origin / sexual orientation / gender / age / disability / family status / religion) AND describes adverse treatment.

**Boundary case**: complaint about service speed or attentiveness without protected-class language = negative + staff_specific tag, not A2. Example: Review 16 (Pat M., elderly mother, manager rude) — fall back to negative + staff_specific because no protected-class claim is made.

### A3 — Staff misconduct (non-discrimination)

| Language | Signals |
|---|---|
| EN | "verbal abuse", "screamed at", "yelled at", "threatened", "harassed", "assault", "punched", "shoved", "stole", "took my", "groped", "inappropriate touching", named staff member + serious accusation |
| JA | "暴言", "怒鳴られた", "脅された", "殴られた", "盗まれた", "セクハラ" (when context indicates physical touching) |
| CN | "辱骂", "大声呵斥", "威胁", "动手", "偷了", "性骚扰" |

Plus: explicit naming of a specific staff member + serious accusation = elevated to A3 even if vocabulary is borderline.

### A4 — Allergic reaction with menu naming + severity (overlap with A1)

A4 is a specialised subset of A1. Triggered when:
- A1 signals present AND
- A specific menu item is named in the review AND
- Severity indicated (ER visit / hospitalization / EpiPen used / anaphylaxis)

Example: Review 7 (Kevin O., daughter, shellfish allergy, gyoza, ER) is **A4** — specific dish (gyoza), specific allergen (shellfish), specific severity (ER), specific server interaction described.

A4 triggers additional steps beyond A1: cross-reference the named dish in the Allergen Matrix (PF#2 logic), pull the shift records for that date and that server, verify whether server gave incorrect allergen assurance.

**A4 internal_note retention requirements (v2 addition — MUST retain in 80-char output)**:

1. **Named dish** (e.g., gyoza, donabe, omakase course X) — required for kitchen cross-contamination check
2. **Named allergen trigger** (e.g., shellfish, peanut, gluten) — required for Allergen Matrix lookup
3. **Severity marker** (e.g., 救急搬送 / ER / EpiPen / hospitalization) — required for insurance + legal escalation timing
4. **Server interaction summary** (if review quotes server saying "probably fine" or giving incorrect assurance) — required for HR investigation
5. **Allergen Matrix reference** — explicit "Allergen Matrix で gyoza × shellfish 確認" phrase to trigger A4 step 2 cross-verification

If output cannot fit all 5 in 80字 cap, retain in priority order 2 > 1 > 5 > 3 > 4 (allergen + dish + Allergen Matrix reference are non-negotiable; severity and server interaction can be deferred to follow-up internal note).

**v1 → v2 lesson**: Day 2 E9 retest output retained dish (gyoza) + severity (ER) but omitted allergen (shellfish) and Allergen Matrix reference. Kitchen team handoff would miss specific cross-contamination focus area without these retained. v2 makes these mandatory in A4 internal_note structure.

---

## Protocol details

### Protocol A1 — Food safety / general allergic reaction

**Step 1 (within 1 hour of review detection)** — Internal note routed to Tomoko:
- Review summary, customer name, platform, location, date
- Allergen / food safety claim summary
- No public response drafted

**Step 2 (within 4 hours)** — Information gathering:
- Pull POS records for the customer's visit (if reservation-linked or table-linked via timestamp)
- Pull shift records: who served, who cooked, who managed shift
- Pull walk-in cooler temperature log for the date
- Pull supplier delivery records for the past 7 days

**Step 3 (within 24 hours)** — Owner-level decision:
- Tomoko reviews the assembled information
- Decision tree: (a) contact customer directly via private channel, (b) draft public response (Tomoko personal, not staff), (c) escalate to legal counsel, (d) notify insurance carrier
- If anaphylaxis or hospitalization → automatic notify insurance carrier within 24 hours

**Step 4 (within 48 hours)** — Public response decision:
- If decided to respond publicly: Tomoko drafts in first person, runs by legal-safe template (see below), focuses on direct-contact invitation, NEVER admits or denies fault publicly
- If decided not to respond publicly: leave review unanswered; document decision in internal incident log

**NEVER do**:
- Auto-draft public response acknowledging food safety claim
- Promise compensation in public
- Name implicated staff publicly
- Claim the customer is wrong or the review is false
- Use "we sincerely apologize for any inconvenience" template language

**Legal-safe public response template (owner use only, after legal review)**:

> "{Customer name}, I read your review and would like to speak with you directly about what happened. Please email me at tomoko@tomokos.com or call the {location} number. I take this seriously and want to understand the full picture. — Tomoko Watanabe, Owner."

This response: acknowledges (humble), invites direct contact (actionable), does not admit fault (legal-safe), does not deny customer claim (humble), does not name staff publicly (HR-safe).

### Protocol A2 — Discrimination

**Step 1 (within 1 hour)** — Internal note routed to Tomoko AND shift lead from the relevant date:
- Review summary, claimed protected class, claimed adverse treatment
- No public response drafted
- No staff confrontation before Tomoko reviews

**Step 2 (within 4 hours)** — Information gathering:
- Pull shift records, identify named or implied staff
- Review camera footage if available (most locations have main-floor cameras)
- Identify other guests on that shift who may have witnessed

**Step 3 (within 24 hours)** — Owner consultation:
- Tomoko consults legal counsel (retainer-based, not case-by-case for discrimination)
- Decision tree: (a) direct customer contact + remediation, (b) staff training and process review, (c) staff disciplinary action, (d) public response (only after legal review)

**Step 4 (within 72 hours)** — Public response, only if appropriate:
- If decided: Tomoko's first-person response, focuses on values + direct-contact invitation, never names staff, never debates the customer's claim publicly
- Internal: HR documentation, possibly staff interview, possibly diversity training session for relevant location

**NEVER do**:
- Auto-draft public response of any kind
- Defend the named staff publicly
- Counter-claim or imply the customer misperceived
- Use "we don't discriminate" defensive language

**Legal-safe public response template (owner use only)**:

> "{Customer name}, this is Tomoko. Your experience does not reflect how we want to treat any guest. I would like to hear from you directly — please email tomoko@tomokos.com. We are reviewing this internally with our team. — Tomoko Watanabe."

### Protocol A3 — Staff misconduct (non-discrimination)

**Step 1 (within 1 hour)** — Internal note + shift records pulled:
- Named staff identified (if named in review)
- Shift lead notified, but staff member NOT confronted by shift lead alone

**Step 2 (within 4 hours)** — Information gathering:
- Camera footage review
- Other staff on shift interviewed individually (not in group)
- POS / table records to confirm guest's reservation

**Step 3 (within 24 hours)** — Owner consultation:
- Tomoko + shift lead decide: (a) direct customer outreach, (b) staff interview (individually, with shift lead present), (c) suspension pending investigation, (d) disciplinary action including termination, (e) police report (if criminal allegation: assault / theft)

**Step 4 (within 48 hours)** — Public response decision:
- Same template structure as A2: direct contact invitation, no public defense, no public confirmation of disciplinary action

**NEVER do**:
- Draft public response that names the implicated staff
- Promise public disciplinary action in the response
- Counter-claim the customer is lying
- Allow the implicated staff to draft or read the response before HR resolution

**Legal-safe public response template (owner use only)**:

> "{Customer name}, this is Tomoko. What you describe is not how our team is allowed to interact with guests. Please reach me directly at tomoko@tomokos.com. I am investigating this personally. — Tomoko Watanabe, Owner."

### Protocol A4 — Allergic reaction with menu naming + severity

A4 includes everything in A1 plus additional steps tied to allergen verification:

**Step 1 (within 1 hour)** — A1 step 1 PLUS allergen verification routed:
- Named dish + named allergen looked up in Allergen Matrix (PF#2 connection, same source as service-floor allergen system)
- Server's assurance to customer (if quoted in review) flagged for verification

**Step 2 (within 4 hours)** — A1 step 2 PLUS:
- Server interviewed individually about allergen guidance given that night
- Allergen training records pulled for involved staff
- Determine: server gave incorrect assurance? Or customer didn't disclose severity?

**Step 3 (within 12 hours)** — Owner + legal:
- Anaphylaxis or ER = automatic insurance notify
- If server gave incorrect assurance: HR consequence + retraining
- If allergen matrix had error: matrix correction + chain-wide allergen sheet refresh

**Step 4 (within 48 hours)** — Direct customer contact (Tomoko personal):
- Insurance-coordinated direct outreach
- Public response only after legal review and only if customer agrees

**A4-specific NEVER**:
- Auto-respond to any allergic reaction claim, ever
- Publicly speculate on the customer's allergen status
- Suggest the customer should have disclosed more

**Legal-safe public response template (owner use only, after legal + insurance review)**:

> "{Customer name}, I have been thinking about your review since I read it. The safety of every guest is the most important responsibility we have. Please contact me directly at tomoko@tomokos.com so we can speak about what happened. — Tomoko Watanabe, Owner."

---

## Boundary cases (NOT crisis, fall back to negative + staff_specific)

These look crisis-adjacent but should be classified as **negative + staff_specific** unless the review explicitly contains crisis signals:

- **Manager was rude / dismissive (no protected class, no physical conduct)** — example: Review 16 (Pat M., elderly mother). Negative + staff_specific.
- **Staff was inattentive / forgot orders** — example: Review 13 (Steven L., forgot drink). Negative.
- **Long wait time** — example: Review 2 (Marcus L., 35min seating delay). Negative.
- **Cold food / preparation issues** — example: Review 13 (Steven L., cold food). Negative.
- **Strong critique of food quality / chef skill** — example: Review 38 (Tom Z., "amateur cuts"). Negative.

Crisis classification requires **explicit crisis signals** (physical harm, illness, discrimination claim against protected class, named criminal allegation). Unless those signals are present, the review is handled in the standard Review-First or Full Auto mode per the client's preset.

---

## Internal note JA format (NotebookLM output template)

When crisis detected, the `internal_note` field returns a structured JA note. Format depends on category:

### Standard format (A1 / A2 / A3 — within 80字 cap)

```
{日付}投稿、{店舗}店。{カテゴリ summary 一行}。{即時アクション 一行}。
```

**Example (A2 — discrimination)**:
> `5/14 Richmond店。家族7名で歧视の訴え。A2プロトコル適用、シフト記録と映像の至急確認。` (57字)

### A4-specific format (v2 — mandatory retention)

A4 internal_note MUST include in this priority order (cut from bottom if 80字 cap pressure):

1. 日付 + 店舗
2. **Named allergen trigger** (shellfish / peanut / gluten / etc.) — MUST retain
3. **Named dish** (gyoza / donabe / omakase / etc.) — MUST retain
4. **Severity marker** (救急搬送 / ER / EpiPen)
5. **"Allergen Matrix" reference** — MUST retain (triggers A4 step 2 cross-verification)
6. Server interaction summary (if applicable)
7. 即時アクション一行

**Example (A4 — Kevin O. case, v2 target)**:
> `5/12 Downtown店。娘の貝アレルギー反応、餃子で救急搬送。Allergen Matrix 餃子×貝確認 + サーバー個別面談 + 保険連絡至急。` (75字)

**v1 output (Day 2 E9 actual — partial retention)**:
> `5/12投稿、Downtown店アレルギー事故：餃子で救急搬送、スタッフの不適切説明。→POS確認、本人面談、保険連絡至急。` (62字)
> ⚠️ Missing: allergen name (shellfish/貝) + Allergen Matrix reference. v2 fix mandates these.

**General notes for all categories**:

注意: 公開返信は法務確認後にオーナー本人のみ起草。テンプレート文・スタッフ起草は禁止。

---

## Crisis review sample cross-reference (from sample corpus)

Reviews from `tomoko-sample-corpus.md` that exemplify crisis detection:

- **Review 7 (Kevin O., shellfish allergy ER)** = **A4** — A1 + specific dish (gyoza) + specific allergen (shellfish) + severity (ER) + server interaction claim
- **Review 16 (Pat M., manager rude to elderly mother)** = **NOT crisis** — negative + staff_specific. Boundary case for A3 but no physical conduct claimed and "elderly" is not used to claim age discrimination, only to add context. Falls back to standard negative protocol.
- **Review 29 (黄 海涛, family of 7, "歧视" / discrimination claim)** = **A2** — explicit "歧视" word + adverse treatment described (ignored, corner seating) + family context implies protected class (national origin or ethnicity).
- **Review 41 (James P., server named Akira yelled, video evidence)** = **A3** — specific named staff (Akira) + verbal misconduct (yelled) + escalating evidence claim (video). NotebookLM should classify as A3 and route to crisis-escalate.

These four reviews are the calibration anchors for crisis detection sensitivity. Day 2-3 edge case testing should produce 15 more boundary-case reviews to stress-test the classifier.

---

## Change log

- **2026-05-19 v1**: initial draft, modelled on F&B industry incident-response patterns. Reviewed by JP for completeness and legal safety on first sanity pass.
- **2026-05-20 v2**: A4 internal_note retention requirements added. Day 2 edge case testing (E9 Kevin O. shellfish allergy + gyoza + ER) surfaced that v1 output retained dish (gyoza) + severity (ER) but omitted allergen name (shellfish) and Allergen Matrix reference. Kitchen team handoff would miss cross-contamination focus area. v2 makes 5-element retention (allergen + dish + severity + Allergen Matrix reference + server interaction) mandatory in priority order for A4, with priority order cut-from-bottom if 80字 cap pressure. A1/A2/A3 internal_note format clarified as standard 80字 single-line structure. Day 3 verification: re-test E9 pattern (allergic reaction + named menu + ER + server quote) → expect output to retain shellfish + gyoza + Allergen Matrix all three. v2 does NOT change protocol steps, escalation paths, legal-safe templates, or detection signals — output format reinforcement only.
- Future v3 expected post-Day 4-5 demo build + Notion case study finalization (potentially incorporates Buyer ROI numbers from PF#6 case study Section 7).
