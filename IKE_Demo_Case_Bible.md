# Investigation Knowledge Engine (IKE)
### Demo Case Bible — One Case, Every Screen, No Placeholders

**Positioning (final):** Not "we built an AI assistant." Not "we built crime analytics."
> **"Existing police systems store records. We store investigations as knowledge."**

**The one invention, underneath every feature:** an **Investigation Knowledge Graph** where nodes aren't only People / Phones / Vehicles / Accounts — nodes are also **Claims, Assumptions, Evidence, Hypotheses, Corroborations, Contradictions**. Every screen below is a *view* over this one graph, not a separate feature. Reasoning Ledger = a query. Officer Handover = a query. Explainability = native, not bolted on.

**Scope honesty (say this on stage, don't wait to be asked):** *"Our prototype creates a persistent investigation identity within its own knowledge layer, demonstrating how police, forensic, and court records can be unified for AI reasoning — we are not proposing to replace ICJS, we're demonstrating the layer ICJS doesn't have."*

---

## THE ONE CASE (used identically on every screen)

**FIR No. 142/2026 — Whitefield Police Station, Bengaluru East**
**Offence:** Kidnapping for Ransom (BNS §137/140, BNSS forensic-mandatory since >7yr punishment)
**Status:** Under Investigation — Chargesheet Pending (Day 45 of 90)
**Investigating Officer:** Inspector Priya Nair (transferred in from Inspector Suresh Rao on Day 30 — this transfer is the Officer Handover demo)

**People**
| Role | Name | Detail |
|---|---|---|
| Victim | Arjun Reddy, 34 | Businessman, recovered safely Day 2 |
| Prime Suspect | Ravi Kumar, 29 | Auto financier, prior loan dispute with victim |
| Named Suspect | Suresh N, 31 | Alleged accomplice |
| Cleared Suspect | Deepak M, 27 | Initially suspected getaway driver — later cleared |
| Witness 1 | Lakshmi R | Neighbor, saw vehicle leaving |
| Witness 2 | Manjunath K | Security guard, mall CCTV area |
| Witness 3 | Farhan S | Shopkeeper near ransom drop point |

**Evidence objects**
- Vehicle: white Maruti Swift, KA-01-AB-1234
- Ravi's phone: +91-98xxx-x412x
- Ransom transfer: ₹5,00,000 → account ending **4521**, transferred Day 9
- CCTV: Prestige Mall entrance camera, ATM camera near drop point
- Tower data: cell ID BLR-WF-0412, ping window Day 0, 22:10–22:40
- MLC: Victoria Hospital, victim treated for minor injuries, MLC No. 88/2026, filed same day as FIR (no delay in this case — used as the "good" contrast example)
- Forensic: rope fiber + fingerprints from recovery vehicle

**Timeline (used identically in Timeline, Replay, and Health screens)**
| Day | Event |
|---|---|
| 0 | MLC filed (Victoria Hospital) → FIR 142/2026 registered same day |
| 3 | Witness statements recorded (W1, W2, W3) |
| 4 | CCTV footage secured (mall + ATM) |
| 5 | Phone dump analysis — Ravi's phone seized |
| 8 | Tower analysis — places Ravi's phone at scene, 22:10–22:40 |
| 9 | DNA/forensic sample sent to FSL (2 days past the ideal same-week window — flagged) + ransom bank transfer independently confirmed |
| 12 | Deepak M's alibi contradicted initial suspicion → **Contradicted, lead dropped** |
| 15 | New evidence: second CCTV angle raises confidence on Ravi–vehicle link |
| 20 | FSL forensic report returned (11-day lab turnaround) |
| 30 | **Officer transfer: Suresh Rao → Priya Nair** |
| 45 | Chargesheet preparation — Weak Assumption Detector run (today, in demo) |

---

## SCREEN-BY-SCREEN CONTENT (all 20 sections, all using the case above)

### 1. Dashboard
Case Health **82% 🟢** · Risk: **Medium** · Status: Under Investigation · Officer: Insp. Priya Nair · District: Bengaluru East · Case age: 45/90 days · Pending: FSL follow-up report, 1 magistrate statement · Latest alert: *"Claim 2 (Suresh N as accomplice) remains single-source — 12 days since witness statement, no corroboration added."*

### 2. Investigation Timeline
Vertical animated timeline using the table above exactly. Each node expands to: documents attached, officer who logged it, and the Reasoning Ledger claims it supports.

### 3. Investigation Replay ⭐ (new feature, requested explicitly)
"▶ Replay Investigation" scrubs Day 0 → Day 45:
- Day 8: *"Tower data increases confidence on Ravi–scene link: Medium → High"*
- Day 12: *"AI: This lead (Deepak M) should be abandoned — alibi independently confirmed by ATM timestamp."*
- Day 15: *"AI: New CCTV angle corroborates Claim 1 — confidence High → Verified."*
Framed like Git history for an investigation: every confidence change has a commit-like entry (what changed, what evidence caused it, timestamp).

### 4. Reasoning Ledger ⭐ (core innovation — expandable cards)
**Claim 1:** *"Ravi Kumar was present at the crime scene at the time of the kidnapping."*
Evidence: Witness W1 (Reliability C, Credibility 3) → Tower data BLR-WF-0412 (A1) → CCTV Day 15 angle (A1) → Bank transfer to acct 4521 (A1)
**Status: Verified — Confidence 94%**

**Claim 2:** *"Suresh N assisted as an accomplice."*
Evidence: Witness W2 only (C3), no corroboration
**Status: Weak — Confidence 41% — flagged**

**Claim 3:** *"Deepak M was the getaway driver."*
Evidence: initial tip (D5) → **Contradicted** by ATM timestamp Day 12
**Status: Discarded — not carried into chargesheet**

### 5. Explainable AI Chat
- *"Why is Ravi the suspect?"* → renders Claim 1's full chain, never free-text
- *"Which evidence is weak?"* → surfaces Claim 2
- *"Generate chargesheet summary"* → compiles only Verified claims, explicitly excludes Discarded/Weak ones with a note why

### 6. Weak Assumption Detector
- Claim 2 (single-source witness) — recommend independent corroboration or magistrate statement
- FSL report: sample sent Day 9, ideally Day 0–2 — flag under BNSS timelines
- No §183 BNSS statement recorded for Suresh N yet — **High risk**

### 7. Officer Handover
Simulated Day 30 transfer, Suresh Rao → Priya Nair. Generated packet: case summary, 3 verified claims, 1 weak claim (with reason), 1 discarded lead (with reason it was dropped — so Priya doesn't reopen it), pending actions (FSL follow-up, magistrate statement), full reasoning history link.

### 8. Criminal Network
Nodes: Ravi, Suresh, Deepak (greyed — discarded), Arjun (victim), phone, vehicle KA-01-AB-1234, account 4521, tower BLR-WF-0412, W1/W2/W3. Edges colored by confidence (green = verified A1, amber = weak C3, grey/dashed = contradicted).

### 9. Investigation Health
Evidence Health 85% · Witness Health 60% (1 of 3 uncorroborated) · Procedural Health 70% (FSL delay flag) · Timeline Health 90% · Confidence Health 82% → **Overall 82%**

### 10. Case Survival Score
**68% — Medium Risk**, not a bare number: *"2 of 3 core claims are Verified with independent corroboration; 1 remains single-source; FSL turnaround (11 days) is within historical norm for this district."* Recommendation: record Suresh N under BNSS §183 before filing.

### 11. Institutional Learning (synthetic, clearly labeled)
- *"Cases with FSL delay >10 days: 61% acquittal rate vs 24% baseline (synthetic training set, n=1,200)"*
- District comparison bar chart, crime-type heatmap, single-witness-claim vs corroborated-claim outcome scatter
- Explicit on-screen label: **"Illustrative model trained on synthetic case data — demonstrates the learning mechanism, not deployed on real KSP history."**

### 12. BNSS Compliance Checklist
✅ Forensic crime-scene visit (mandatory, 7yr+ offence) — done Day 1, within window
⚠️ FSL sample dispatch — Day 9, 2 days past ideal window
❌ §183 statement for Suresh N — not yet recorded — **High risk**
✅ Chain of custody, seized phone — complete

### 13. Voice Assistant
Mic button + live waveform. Demo transcript: officer says *"Why is Ravi a suspect"* (Kannada or English toggle) → transcription shown → spoken reply summarizing Claim 1's chain.

### 14. Camera
Upload/capture flow: photo of recovered rope (forensic tag), OCR preview of a handwritten witness statement extract, object-detection overlay on a CCTV frame highlighting the vehicle plate KA-01-AB-1234.

### 15. Documents
FIR 142/2026, MLC 88/2026, statements W1–W3, FSL forensic report, chargesheet draft (auto-compiled from Verified claims only), CDR printout, bank statement (acct 4521), CCTV frame captures — all PDF-previewable.

### 16. Maps
Crime location (Whitefield), tower ping BLR-WF-0412, vehicle route to drop point, timeline slider synced to the Day 0–45 case timeline.

### 17. Analytics
Case age vs district average, evidence-type breakdown (5 categories used above), confidence distribution across the 3 claims — all real numbers from this case, not filler.

### 18. Evidence Explorer
Filterable table: all evidence items above, tagged by type / confidence grade / officer / date logged.

### 19. Settings
Dark mode, English/Kannada, voice toggle, Insp. Priya Nair's profile (badge, station: Whitefield PS), access logs, audit trail (shows exactly who verified Claim 1 and when).

### 20. Notifications
- "FSL report overdue by 3 days"
- "Claim 2: single-source risk — 12 days unresolved"
- "BNSS Alert: §183 statement pending for Suresh N"
- "Officer transfer completed — handover packet generated for Insp. Nair"
- "Court date: Day 95"

### 21. AI Post-Investigation Review ⭐ (emotional climax — sits at the end of Replay)
Button at the final frame of Investigation Replay: **"Why did this case almost fail?"**
This screen doesn't introduce new data — it's a synthesis query across everything already built (Timeline + Reasoning Ledger + Weak Assumption Detector + Institutional Learning), which is exactly why it's cheap to build and expensive-*feeling* to watch: it's proof the underlying representation is real, not a new feature bolted on for the demo.

Rendered as a short narrative report, using this case's actual events:

> **Wrong assumption:** Deepak M was treated as the getaway driver from Day 0 based on a single uncorroborated tip (Reliability D5). Had this gone into the chargesheet unexamined, it would have introduced a false lead a defence counsel could have used to discredit the entire investigation. **Corrected Day 12** when the ATM timestamp independently contradicted it.
>
> **Evidence that changed the investigation's direction:** the Day 15 second CCTV angle — moved Claim 1 (Ravi Kumar's presence) from Medium to Verified confidence, and was the single piece of evidence that made the chargesheet defensible.
>
> **Dead end, correctly abandoned:** the Deepak M lead — flagged and dropped in 2 days because the Reasoning Ledger surfaced the contradiction immediately, instead of surviving silently in a case diary the way Karnataka's own acquittal data shows unexamined leads often do.
>
> **Procedural lapse that nearly hurt the case:** FSL sample dispatch on Day 9, two days past the ideal window — flagged automatically, closed out before it became a Kishanbhai-style acquittal cause instead of being discovered by a defence lawyer at trial.
>
> **What saved it:** the Weak Assumption Detector catching Claim 2 (Suresh N, single-witness) *before* chargesheet filing rather than after — this is the exact mechanism (uncorroborated assumption reaching a courtroom unexamined) behind Bengaluru's 3.8% chargesheeting rate on comparable offences. This case didn't repeat that pattern, and the system can show *why*, not just claim it.

Closing line on-screen: *"This investigation succeeded not because every lead was right — but because the system never let a wrong one go unexamined."*

---

## EVIDENCE DEPTH SCREENS (opening any evidence item never opens a flat PDF)

### 22. Evidence Viewer (generic pattern, applies to every evidence type)
Clicking **CCTV** doesn't open a PDF — it opens:
```
Prestige Mall Entrance Camera — Day 15, 22:14
Frame 1 / Frame 2 / Frame 3
Object Detection: Vehicle (KA-01-AB-1234)
Confidence: 97%
Timestamp: 22:14
Officer Verified: Yes — Insp. Priya Nair
→ Linked Reasoning Ledger claim: Claim 1 (Verified)
```
Same viewer pattern reused for Phone, Bank, FSL, Documents — every evidence card opens into its own structured viewer, and every viewer ends with the same line: **which Reasoning Ledger claim it supports.** That link-back is what stops this from being 8 disconnected feature pages.

### 23. Phone Forensics Screen (Ravi Kumar's seized phone)
IMEI: 35xxxxxxxxxxxxx · SIM: Airtel, activated 2019 · Call Logs (→ Call Analysis, below) · SMS: 2 messages to Suresh N's number, Day -1 · WhatsApp: last active Day 0, 21:40 · Tower: BLR-WF-0412, matches crime-scene ping · Bluetooth: 1 paired device (car handsfree, same vehicle KA-01-AB-1234) · WiFi: none logged near scene · Location Timeline: 21:40 (home) → 22:10 (scene, tower BLR-WF-0412) → 23:05 (return) · Contacts: Suresh N flagged (12 calls in preceding week, none logged before).
AI explainer: *"This phone matters because its tower location places it at the scene during the exact 30-minute ransom-collection window, and its Bluetooth pairing independently ties it to the same vehicle CCTV identified."*

### 24. Call Analysis (looks like telecom analytics software)
Incoming: 41 · Outgoing: 53 (past 30 days) · Repeated calls: 12 calls to Suresh N in the week before the incident (flagged as a cluster) · Unknown numbers: 3, none resolved · Cluster Analysis: Ravi ↔ Suresh spike Day -3 to Day -1, then silence Day 0–2 (consistent with post-incident caution) · Peak calling hours: 21:00–22:00, matching the incident window · Conversation Network: small graph, Ravi at center, Suresh as the one high-frequency node — this cluster is what originally justified investigating Suresh N (and is exactly the evidence Claim 2 still lacks *independent* corroboration for — the call pattern alone isn't enough, which is precisely why the Weak Assumption Detector flags it).

### 25. CCTV Viewer (real player, not a document)
```
▶ Video — Prestige Mall Entrance, Day 15, 22:00–22:20
   ↓
Detected Vehicle → Bounding box drawn live
   ↓
Number Plate: KA-01-AB-1234
   ↓
Time: 22:14
   ↓
Confidence: 97%
```
Scrubbable timeline below the player, synced to the case Timeline dates.

### 26. Evidence Confidence Heatmap
```
Witness 1 (Lakshmi)     ██████████  High     (C3, corroborated)
Witness 2 (Manjunath)   █████       Medium   (C3, uncorroborated — Claim 2)
Tower Data              ██████████  High     (A1)
Forensic/DNA            ██████████  Very High (A1)
Phone Forensics         ████████    High     (A1)
Bank Transfer           ██████████  Very High (A1)
Call Pattern (Suresh)   █████       Medium   (D3 — pattern only, not proof)
```

### 27. Officer Activity Timeline
```
Insp. Suresh Rao (Day 0–30)
  Day 0  — Logged FIR 142/2026
  Day 4  — Collected CCTV
  Day 3  — Interviewed W1, W2, W3
  Day 12 — Discarded Deepak M lead
  Day 30 — TRANSFERRED
        ↓
Insp. Priya Nair (Day 30–45)
  Day 30 — Received handover packet
  Day 34 — Followed up FSL report
  Day 40 — Updated Reasoning Ledger (Claim 1 → Verified)
  Day 45 — Preparing chargesheet, Weak Assumption Detector run
```
This is the Officer Handover feature's evidence — continuity, visibly unbroken.

### 28. AI Evidence Search
```
Search: "rope"
  → FSL Forensic Report (Day 20) — fiber match section
  → Recovery photo, Day 9 (Camera capture, OCR-tagged)
  → Witness statement, W1 — mentions rope at scene
  → Reasoning Ledger — supports Claim 1
  → Timeline — Day 9 entry
```
One search bar, results pulled from every screen above — because it's one graph underneath, not six databases.

---

## OPERATIONAL LAYER

### 29. Live Camera Mode (upgraded from simple upload)
```
Camera → Capture → Detect Document → OCR → Extract Text
   → Suggest Evidence Type ("Forensic — Rope Fiber Photo")
   → Save → Reasoning Ledger updated (tagged to Claim 1)
```
Demo capture: photo of the recovered rope at the scene → OCR reads the FSL tag number on the evidence bag → auto-suggests "Forensic Evidence" → saves and visibly increments Claim 1's evidence count on screen.

### 30. Offline Mode
Top bar toggle:
```
● ONLINE — Connected          ⇄          ● OFFLINE — Local Cache Active, Pending Sync: 4
```
Framed for field reality: Whitefield PS officers logging evidence at the scene without signal, syncing once back at the station — a real operational need, not a cosmetic toggle.

### 31. Role Switching
```
▾ Inspector | ACP | DCP | SCRB | Admin | Court | Forensics
```
- **Inspector** (Priya Nair): full case view, all 30 screens above
- **SCRB**: only the Institutional Learning + BNSS Compliance rollups, district-level, no single-case drill unless authorized
- **Court**: read-only chargesheet + verified-claims view (no discarded leads visible — matches real disclosure rules)
- **ACP/DCP**: oversight dashboard — case health across all stations, not single-case detail
Same underlying graph, different queries per role — proves the architecture, not just the UI.

### 32. Voice — full state machine (not just a mic icon)
```
🎤 idle → "Listening..." (waveform animates) → "Transcribing..." (text appears live)
   → "Thinking..." (subtle pulse, Reasoning Ledger query running)
   → "Speaking..." (waveform + AI voice reply, English or Kannada)
```
Demo line: officer says *"Why is Ravi a suspect"* → full pipeline visible, ends exactly on Claim 1's chain, spoken aloud.

---

## ANIMATION GUIDELINES (applies across every screen above)
- Timeline: grows node-by-node, not instant
- Network graph: nodes/edges animate in on load
- Confidence bars: fill/shift live when new evidence is added (demo this once, on Claim 2, mid-presentation)
- Replay: plays like a scrubber, not a slideshow
- Evidence cards: slide/expand on click
- Reasoning graph: builds edge-by-edge when a claim is opened
- Voice waveform: continuous, not static
- Notifications: appear as toasts, not a static list
- Case Health / Survival Score: numbers tick and re-color live when evidence changes
The single moment that should carry the most weight: **adding one piece of corroborating evidence to Claim 2 live on stage, and watching Case Health, Survival Score, the Heatmap bar, and the Weak Assumption Detector all update from the same action** — that one interaction proves it's a real graph, not a set of separately-scripted screens.

---

## PREMIUM POLISH LAYER (nothing above this line was changed)

### 33. Live Evidence Feed
Camera upload no longer ends at "Upload Complete" — it visibly chains:
```
Evidence Uploaded (rope photo, Day 9)
   ↓ OCR (reads FSL tag number on evidence bag)
   ↓ Metadata Extracted (date, GPS, officer)
   ↓ Evidence Linked → Claim 1
   ↓ Reasoning Updated (confidence 82% → 94%)
   ↓ Health Score Changed (78% → 82%)
   ↓ Notification Generated: "New forensic evidence linked to Claim 1"
```
Every step visibly fires in sequence — this is the same underlying event the Institutional Learning and Notifications screens consume; it isn't a separate animation, it's the graph updating on screen in real time.

### 34. AI Copilot Panel (permanent right-side panel)
```
💡 Suggestion — New CCTV (Day 15) increases Claim 1 confidence to 94%.
⚠️ Suggestion — Claim 2 still needs corroboration. 12 days unresolved.
⏰ Reminder — Court hearing in 4 days (Day 95).
✅ Recommendation — Record BNSS §183 statement for Suresh N before filing.
```
Present on every screen, not just the AI Chat page — reinforces that the system is always reasoning over the case, not only when asked.

### 35. Live Activity Feed (GitHub-style)
```
09:41 — Priya verified Claim 1
09:46 — New CCTV uploaded (Day 15 angle)
09:47 — Reasoning updated: confidence 82% → 94%
09:49 — Health score changed: 78% → 82%
09:50 — Weak Assumption flagged: Claim 2
```

### 36. Explainability Overlay ("Why?" on every number)
Every score anywhere in the app — Case Health 82%, Survival Score 68%, any confidence bar — carries a small **"Why?"**. Clicking it opens the exact same breakdown as section 9 (Investigation Health) or section 4 (Reasoning Ledger), scoped to that one number. No score on any screen is ever unexplained.

### 37. Split-Screen Replay
Replay (section 3) upgraded: four panes moving in sync — Timeline, Reasoning Graph, Health, Confidence — so scrubbing to Day 15 shows the CCTV node landing on the Timeline *at the same instant* Claim 1's confidence bar jumps and the Reasoning Graph edge brightens. One scrub, four synchronized views — this is the single most cinematic moment in the demo.

### 38. AI Voice Avatar
Section 32's state machine gets a visual identity, not just text states:
```
🎤 Listening   →   🤖 Thinking   →   🔊 Speaking
```
Same underlying pipeline as before; this is the presentation layer on top of it.

### 39. Evidence Dependency Graph
Clicking **Claim 1** on the Reasoning Ledger explodes it into its own animated sub-graph:
```
Claim 1 → Witness (Lakshmi) → Tower (BLR-WF-0412) → Phone (Ravi) →
Bank (acct 4521) → CCTV (Day 15) → DNA (rope fiber) → Vehicle (KA-01-AB-1234) →
Officer (Priya Nair) → VERIFIED
```
This is section 4 and section 8 (Criminal Network) rendered as one animated explosion instead of two separate static screens — visually proves they're the same graph.

### 40. Court Preparation
```
READY FOR TRIAL — FIR 142/2026
Evidence: 6 verified items (Tower, CCTV, Phone, Bank, DNA, Witness 1)
Witnesses: W1 (corroborated), W2 (flagged — single source), W3 (corroborated)
Missing Items: BNSS §183 statement — Suresh N
Contradictions: Deepak M lead — resolved, excluded, documented why
Weak Claims: Claim 2 (Suresh N accomplice) — not yet trial-ready
Expected Defence Argument: "Claim 2 rests on uncorroborated testimony" — anticipate and address before filing
Suggested Preparation: Record §183 statement; do not include Claim 2 in chargesheet until corroborated
```
This is the Post-Investigation Review (section 21) and Weak Assumption Detector (section 6) repurposed as a forward-looking prosecutor's checklist — same data, new lens.

### 41. Mobile View (one screen, proves scalability)
```
📱 IKE Officer App — Insp. Priya Nair
[Capture Evidence] [Voice] [Notifications: 3] [Quick Search] [Camera]
```
Single mock screen, not a full mobile build — signals the architecture isn't desktop-locked without spending build time on a second frontend.

### 42. Admin Dashboard (SCRB)
```
Bengaluru East District — Whitefield PS
Pending Cases: 214 (FIR 142/2026 among them)
Avg. Case Health: 76%
Institutional Learning: "FSL delay >10 days correlates with 61% acquittal (synthetic model)"
BNSS Compliance: 82% station-wide
Alerts: 6 cases with unresolved single-source claims, 2 court dates this week
```
Directly reuses section 11 (Institutional Learning) and section 12 (BNSS Compliance) at district scale — the same architecture argument as everything else here: one graph, rolled up instead of drilled down.

---

**The line worth saying out loud in the pitch:** *"Every screen you just watched is a different query over the same Investigation Knowledge Graph. We didn't build a dashboard, a chatbot, and an analytics tool and wire them together — we built one graph, and everything else is a view."*

---

## DEMO SCRIPT (screen-recording order)
1. Dashboard → 2. Timeline → 3. **Replay** → 4. Reasoning Ledger (expand Claim 1) → **25. CCTV Viewer** (real bounding box on the vehicle, not a PDF) → **23. Phone Forensics** → **24. Call Analysis** (the Suresh cluster) → 5. AI Chat: *"Why is Ravi a suspect?"* → 6. Weak Assumption Detector (Claim 2 flagged) → **26. Confidence Heatmap** → 7. Officer Handover simulation → **27. Officer Activity Timeline** (continuity, visually) → 8. Network graph → **29. Live Camera** (capture rope photo → auto-tags to Claim 1, live) → 10. Survival Score (add corroboration to Claim 2 live — watch Health, Survival Score, Heatmap, and Weak Assumption Detector all move together) → 12. BNSS Compliance → 11. Institutional Learning (labeled synthetic) → **32. Voice** asking the same question aloud → **close on 21. AI Post-Investigation Review** as the final beat, not the middle.

*(31. Role Switching and 30. Offline Mode are shown as a 10-second aside — toggle role to "Court" to show the read-only disclosure view, toggle offline to show the sync badge — proof of depth without derailing the main narrative.)*

**Closing line (now delivered by the Post-Investigation Review, not narrated separately):** *"Every claim on screen has a source, a confidence grade, and a verifier. Nothing you saw was asserted — everything was proven, or flagged as not yet proven. This investigation almost failed twice, and the system caught both times. That's the difference between a case file and investigative knowledge."*
