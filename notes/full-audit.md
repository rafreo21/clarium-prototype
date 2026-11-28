# Full page audit (28 Nov, for Thursday)

How I checked: drove every page on localhost:5173 with Playwright at 390 × 844 (panel at 1440 × 900), read each screenshot, and measured font sizes and tap targets on decline, confirm and done. Read the brief, build spec, script, BUILD-NOTES 31 to 47, `notes/critique.md` and `notes/chat-audit.md`.

Skill tags: **[Clarity]** interface-clarity-and-attention · **[Trust]** trust-data-and-ai-communication · **[Review]** design-decision-review · **[Pricing]** pricing-conversion-and-ethics · **[Cases]** product-case-study-library · **[Onboard]** onboarding-and-activation · **[Retain]** retention-habits-and-offboarding · **[Challenge]** design-challenge-playbook · **[Motion]** transitions-polish · writing: mobbin:plain-writing. **(script)** = needs a wording change in `docs/02-conversation-script.md` first.

Verdict: the happy path is close to a 9. The drop is in the side screens built later (PIN, E1, E2, F, G, overdraft), which don't yet share the layout, icon and pill language of Decline, Confirm and Done.

## 1. Scores

| Page | /10 | Biggest issue | Fix |
|---|---|---|---|
| Lock push | 8.5 | Dog wallpaper still pulls the eye in the opening frame | Keep, but say "Ama's phone" out loud |
| Decline (happy) | 8.5 | AI line is a 2-line grey sentence above the buttons | Shorten to "AI help is on. Turn off in Settings." (script) |
| Confirm | 8 | "Savings after this: €595" vs "€620.00" | €595.00; add "Current after this: €43.20" |
| Face ID overlay | 7 | Two "Talk to us" links at once (critique, still open) | Drop the overlay's own link |
| Done | 8 | "Available in Current: €43.20" centred as one string, unlike every other ledger | Label left, figure right, like the decline card |
| Settings | 6.5 | Flat list, no groups; "Alerts App/SMS" unclear next to "Heads-up" | Two groups; "Send alerts by"; can-see text as ticks |
| Talk to us | 7.5 | Expanded "What we'll share" runs under "While you wait" | Cap height or scroll it into view |
| Pay another way | 6.5 | "Nothing else to do here" while she still has to pay | "Pay with cash or another card." (script) |
| Chat sheet (empty, why, unsure) | 7.5 | Chip "Move €25" hides the cost the button shows | "Move €25 (free)" (script) |
| Chat fraud (C6) | 8 | "Was this helpful?" under a fixed safety rule | Hide feedback on C6 |
| Card frozen (from chat) | 6.5 | 4-line centred paragraph; phone number breaks mid-number | Three tick rows; no-wrap the number |
| Decline, credit only | 6.5 | AI line cut mid-sentence by the tall footer | Hide the AI line here, or pad the scroll area |
| Overdraft confirm | 6 | The cost is said three times in three styles | One card: Amount · Cost if repaid in 30 days · Total · After 30 days |
| E1 transfer fails | 6.5 | Body repeats the buttons; 3-line title, no icon | "No money moved" pill; status layout (script) |
| PIN | 5.5 | No context, no cancel, no tries left (critique, still open) | "Enter your PIN to move €25" · "2 tries left" · Cancel (script) |
| E2 paused | 5.5 | "We've paused this": paused what? No money status | "No money moved. Your card still works." (script) |
| E4 reason not stated | 7.5 | Body repeats the buttons | Cut the body line (script) |
| SMS | 8 | No sender time; number not styled as a number | Add "Sat 11:42" above the bubble |
| F "Was this you?" | 7 | No payment card, unlike decline | Reuse the payment header with a "Paused" pill |
| F checking / released | 5.5 | Still says "We're checking it now" after release | Swap the body when released; real title (script) |
| F frozen | 6.5 | Second frozen screen, different title from the first | One frozen screen, one title (script) |
| G rule offer | 6.5 | 4-line title; 3 limits as a grey sentence | Shorter title; limits as 3 tick pills (script) |
| G lock push | 8 | Fine | None |
| G acted | 6 | 4-line title, no amounts card, two equal buttons | Title "€25 moved from Savings"; From → To card (script) |
| G Automatic top-ups | 6.5 | Toggle repeats the title; rule written as a question | "On" row; rule as a statement (script) |
| H gambling block | 7 | Helpline is plain text, not tappable | Make it a link with a number (example) |
| I repeated shortfalls | 7.5 | Inline "Talk to us" link is a small target | Make it a quiet pill in the card |
| E3 offline | 6.5 | Black banner over the header; clips the AI line | Light banner in flow, one line (script) |
| E5 data can't load | 7 | "I can't load…" on the decline screen: who is "I"? | Label it "Clarium Assistant (AI)" or use "We" (script) |
| Demo panel | 7 | At 1440 × 900 the Assistant and eligible switches are below the fold | Tighter rows, or switches above the list |

## 2. Per page

**Lock push (8.5).** Works: no amounts on the lock screen (decision 43).
1. Wallpaper: blurred dog still reads as a joke in the opening frame. Deliberate (decisions 37, 42); keep it, but frame it in the room. [Clarity: selective attention] S

**Decline (8.5).** Works: payment first, reason as the title, the money card answers "I have money" before she asks.
1. AI line: 2 grey lines between "Balances as of 11:42" and the buttons; three meta lines stack up. Shorten (script). [Clarity: cognitive load] S
3. "Still needed €24.40" is 20px/700, the only 20px text in the app. Use 17px/600 for the label and the figure. [Clarity] S

**Confirm (8).** Works: From → To card, "Free" and "Instant" pills beside the button.
1. "€595" without cents under "€620.00". [Trust: consistent numbers] S
2. Feedforward is half there: show "Current after this: €43.20" too (script). [Clarity: feedforward] S

**Face ID overlay (7).** Works: Confirm stays live under it; button swaps to "€25 moved".
1. "Talk to us" in the overlay plus the dimmed one behind. Remove the overlay's (`FaceIdScreen.jsx:41`). [Clarity] S

**Done (8).** Works: big tick, "€25 moved.", next action in words.
1. Balance card centred as "Available in Current: €43.20". Make it a ledger row. [Clarity: similarity] S
2. "(available for 10 minutes)" in brackets under Undo. Drop the brackets: "Undo available for 10 minutes" (script). S
3. Heads-up asks "your balance"; Pay another way asks "your Current balance". Pick one (script). [Clarity] S

**Settings (6.5).** Works: AI switch with "On" text, can-see line fixed (decision 41).
1. No groups. Add "Assistant" and "Alerts" headers. [Clarity: chunking] S
2. "Alerts App · SMS" next to "Heads-up": two alert ideas. Rename "Send alerts by" (script). S
3. "What the assistant can see" is a 3-line paragraph. Two tick rows: "Can see: balances, pending payments" · "Can't: move money or approve payments" (script). [Trust] S
4. No "Automatic top-ups" row, though G's acted screen links there. Add it once G is on. M

**Talk to us (7.5).** Works: short lines, wait marked "(example)", ticked pills (decision 47).
1. Opened accordion runs under the footer; Merchant is cut. Scroll into view on open. [Clarity: feedback] S
2. "Pay another way" here drops "(no cost from us)". Every option shows its cost. (script) [Pricing] S

**Pay another way (6.5).** Works: "This €42.60 payment wasn't charged."
1. Title "No problem. Nothing else to do here." is two sentences and dismissive at a low point. "Pay with cash or another card." (script) [Trust: bad news first] S
3. Icon is a grey circle; Handover's is blue tint, Frozen's a grey square. See cross-cutting. S

**Chat sheet (7.5).** Works: AI labelled on every reply, source line "From your accounts, 11:42", chips wrap.
1. "Move €25" chip without "(free)". (script) [Pricing: cost before tap] S

**Chat fraud C6 (8).** Works: lock, "Safety step from Clarium", one blue chip.
1. "Was this helpful?" under a fixed rule. Spec says every assistant reply; C6 isn't AI. Hide it, note in BUILD-NOTES. [Trust] S

**Card frozen (6.5).** Works: plain, calm, number given.
1. Paragraph of 4 centred lines; "0800 / 000 000" splits. Three tick rows: "Card frozen" · "Fraud team will contact you within 2 hours" · "New card on its way", then the number with no-wrap (script). [Clarity] S
2. Lock in a grey rounded square; Done uses a ring, Handover a tinted circle. S

**Decline, credit only (6.5).** Works: no-cost option is primary, "You don't have to use credit".
1. Bug: "Clarium Assistant (AI) can help. You can turn it" is cut by the footer. Same on E3. [Clarity] S
2. Footer is 3 pills, 2 captions, a link: 290px. Move "You don't have to use credit." above the buttons. S

**Overdraft confirm (6).** Works: "(credit)" in the title, interest shown before the tap.
1. Cost appears in the card, then a bold line, then a paragraph. One card: Amount €25.00 · Cost if repaid in 30 days €0.40 (example) · Total to repay €25.40 · After 30 days 19.9% a year. Remove the bold line (script). [Pricing: total before pay] S
3. No route to the free option except Back. Add a quiet "Pay another way". M

**E1 (6.5).** Works: says no money moved.
1. Body "Try again, pay another way, or talk to us." repeats the buttons. Title "The transfer didn't go through." plus a "No money moved" pill (script). [Clarity] S
2. Left-aligned, no icon; Frozen and Pay another way are centred with an icon. S

**PIN (5.5).** Works: big keys, plain error.
1. No context, no Cancel, no tries left. Same as the critique. (script) [Trust] S

**E2 (5.5).** Works: person as the primary.
1. "We've paused this" names nothing, and says nothing about her money. (script) [Trust: what happened, what is still true] S

**E4 (7.5).** Works: refuses to guess.
1. Body repeats the buttons. Cut it (script). S

**SMS (8).** Works: no link, "never ask for your PIN".
1. No timestamp; add one so it reads as a real text. S

**F "Was this you?" (7).** Works: neutral Yes/No.
1. Plain sentence where Decline has a payment header. Reuse it with a "Paused" pill. [Clarity: similarity] S

**F checking (5.5).** Works: the risk rules decide, not the AI.
1. Bug: "We're checking it now…" stays after "You can try your card again now." appears (`BackupScreens.jsx:69`). Swap the body when released; title "Payment approved" or similar (script). [Trust: no contradictions] S

**F frozen (6.5).** Same as Card frozen; titles differ ("We've frozen your card to protect you." vs "Your card is frozen."). One screen. (script) S

**G offer (6.5).** Works: limit as a segmented control, Face ID to switch on.
1. 4-line title. "Top up from Savings next time?" plus a line (script). S
2. "Never over your limit. Never from credit. Never twice in a day without asking." as 3 tick pills. [Trust] S
3. "Not now" is a pill here, a link on the heads-up card. Pick one. S

**G acted (6).** Works: Undo first.
1. 4-line title repeats the push. "€25 moved from Savings" + a row "Lidl €42.60 · Paid" pill (script). [Clarity] S
2. No balances. Add a From → To card as on Confirm. M

**G Automatic top-ups (6.5).** Works: every automatic move listed.
1. Title and toggle both say "Automatic top-ups"; the rule is a question though it's already on. "Tops up from Savings when you're short at a till." (script) S
2. "Limit €25" has no chevron or edit control. S

**H (7).** Works: no fix, no credit, no AI.
1. Helpline is plain text; "48 hours (example)" in body text. Link the helpline; put 48 hours in a pill. S

**I (7.5).** Works: kind, no credit.
1. Inline "Talk to us" link inside a sentence, about 24px tall. Quiet pill in the card. [Clarity: Fitts] S

**E3 (6.5).** Works: says the fix still works.
1. Dark 2-line banner pushes the header and clips the AI line. Use a light tinted bar: "Offline. Your fix still works." (script) [Trust: match urgency] S

**E5 (7).** Works: no number guessed; Move money still works.
1. "I can't load…" on a rules screen with no speaker. "We can't load your balance right now…" (script) [Trust: AI vs rules] S

**Demo panel (7).** Works: trace beside the phone, Events tab as live metrics.
1. At 1440 × 900 the list pushes the Assistant and eligible switches off screen. Shorter rows (36px) or switches above the list. [Challenge: demo flow] S

## 3. Cross-cutting

**Typography.** Measured: 15, 17, 18 (logo), 19 (Done balance), 20 (Still needed), 28, 40px; weights 400, 500, 600, 700. Decision 46 says four sizes. Snap 19 and 20 to 17/600; keep 18 for the word mark only. Drop 700 except the word mark. Titles: some end with a full stop ("€25 moved.", "Connecting you to our team.", "Your card is frozen."), others don't ("Not enough money in Current", "Settings"). Rule: statements get a full stop, labels don't; apply to E1, G.

**Pills and badges.** Good: Declined, Pending, Free, Instant, the share ticks, the wait time. Missing where a sentence does a pill's job: "No money moved" (E1, E2), "Paused" (F), "Paid" (G acted), the three G limits, the frozen steps, "48 hours". "Pending" is a white pill on grey; "Declined" black. Fine, two kinds: status (solid) and fact (soft).

**Icons.** Status screens use four styles: ring tick (Done), tinted circle (Handover), grey circle (Pay another way), grey square (Frozen); E1, E2, F, G have none. One style: 72px circle, tinted for good news, grey for neutral, on every status screen.

**Spacing.** 24px sides and 8px grid hold. Footers vary from 1 to 5 items; the tall credit footer is the only one that clips content.

**Text length (over ~2 lines that could be shorter):** decline AI line; G offer title; G acted title; Frozen body; Settings can-see; overdraft paragraph; E3 banner; E1/E4 bodies repeating buttons; C1 in chat (keep).

**Similar screens.**
- Status (Done, Pay another way, Frozen ×2, F checking, G acted, Handover): two layouts (centred with icon, left without). Use centred with icon for all.
- Confirm (Confirm, Overdraft, G offer): only Confirm has the From → To card and pills. Give Overdraft a ledger card and G its limits as pills.
- Errors (E1, E2, E4, E5): E1 and E2 lack the payment header and "what's still true" line E4 and E5 have.
- Talk to us: link on most screens, secondary pill on Frozen, H, E2 (where it's the only or main action). Fine; say so.
- "Pay another way" carries "(no cost from us)" only on decline screens.

**Motion [Motion].** All transitions 300ms or less; 800ms and 1600ms are loops (Face ID pulse, thinking shimmer). Reduced motion handled. No change.

## 4. Priorities

**Fix before Thursday (small, high impact)**
1. Credit-only and E3: stop the footer cutting the AI line.
2. F checking: swap "We're checking it now" for the released line; give it a real title (script).
3. PIN: "Enter your PIN to move €25", tries left, Cancel (script).
4. Face ID: remove the duplicate "Talk to us".
5. Overdraft confirm: one cost card with the total; drop the bold repeat line (script).
6. E1 and E2: say what's still true as a pill, cut the button echo, add the status icon (script).
7. One frozen screen: one title, three tick rows, number on one line (script).
8. Cost on every option: "Move €25 (free)" chip, "(no cost from us)" on Handover and E1 (script).
9. G: shorten offer and acted titles, limits as pills, From → To card on acted (script).
10. Type and numbers: 19/20px to 17px, cents everywhere in ledgers (€595.00, €25.00), Done balance as a ledger row.

**Say it in the room**
- The wallpaper is Ama's phone; it's blurred on purpose.
- Face ID on a move between her own accounts is good friction (28% trust a security check).
- "Pay another way" is primary when only credit is left: the ethics moment.
- Overdraft shows "19.9% a year", not APR; real build gets APR and compliance review.
- Heads-up after Pay another way is asked once in total (decision 5).
- "Talk to us" is a pill where a person is the main next step.

**Later**
- Settings groups and an Automatic top-ups row.
- One status-screen component shared by every end and error screen.
- A quiet "Pay another way" on the overdraft confirm.
- Demo panel layout for 1440 × 900.
- Tappable helpline and number styling in H and SMS.

Earlier reviews: critique items 1 to 10 are fixed; its PIN, Face ID double link and Send-button points: PIN and double link still open, Send fixed. Chat-audit items 1 to 8 and 10 are fixed; 9 (C13 Pay another way chip, C14 Try again) is still open.
