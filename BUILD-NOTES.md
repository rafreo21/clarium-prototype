# Build notes

## Plan (27 Nov)

**Deadline:** dry run with the mentor on **Wed 2 Dec, 10:30**.

**Build order and priorities**
1. Must-haves before Wed 2 Dec, 10:30: **step 3** (chat), **step 4** (demo panel, scenarios, logic trace, Events tab), **step 5** (errors E1–E5), then **the 14 deck frames** (build spec 9e; static if motion isn't done yet).
2. Then **step 6** (motion, transitions.dev), then **redo the frames with motion**.
3. Only if there's time: ~~the F/G backup screens~~ (built 27 Nov, decision 30), then **H–K**.

**Rules for the rest of the build**
- In step 4, the **logic trace and the Events tab are must-haves**, not extras: they prove "conversational logic" and "how we'd measure it". The trace shows Intent, Context, Guidance, Action, Escalation, Checks and Feedback for every assistant reply, and "Escalation: fraud → person, AI skipped" on scenario 4.
- **If any wording changes**, update docs/02-conversation-script.md, src/copy.js and the copy check (scripts/check-copy.mjs) together, then run `npm test`.
- **Keep the repo private.** The transitions.dev snippets are licensed.
- transitions.dev components start in step 6 (not before), tuned to the 300ms / no-bounce rules through their own variables.

**Final check (prompt 9), after step 6 or before Wed 2 Dec, whichever comes first**
- Go through the build spec section 9 done checklist item by item: pass or fail, one line of proof each, in this file.
- Test with Wi-Fi off. Test at 100% zoom in a shared browser window.
- Write a one-screen cheat sheet: how to start it, keys (D, 1–9, 0, F, G), demo PIN 1234, and which scenarios to show on slide 8 (2, 3, 4; 5 and 6 if time).

## Decisions

Answers to the open questions from the read-through (26 Nov 2026). The matching lines in `docs/` have been updated, so the docs stay the source of truth.

| # | Topic | Decision |
| --- | --- | --- |
| 1 | Scenario 2 (no savings) and the chat | "Ask a question" stays. The chat uses credit-only lines for C1, C2, C3, C4, C8, C10 and C12 (script: "Credit-only chat replies"). If `overdraft.eligible` is false, every overdraft mention and button is dropped from them. |
| 2 | C3 when not eligible | No overdraft sentence and no "Overdraft details" button when `eligible` is false (script: C3 not-eligible version). |
| 3 | E2 Face ID / PIN | One Face ID failure goes to the PIN screen. 3 wrong PINs lock it (E2). Correct PIN is 1234, shown as a hint in the demo panel only. |
| 4 | Card frozen (screen 10) | C6 after-freeze line now includes "A new card is on its way." |
| 5 | Alert offer | One flag, asked once in total (after Done or after C5). Both wordings kept as written. |
| 6 | Balance after the move | Done screen shows "Available in Current: €43.20" with the number subtle change animation. Value = available + amount moved. |
| 7 | Font | Inter, bundled locally with `@fontsource/inter` (works offline), system font fallback. |
| 8 | Chat matching | Whole words and phrases, not substrings (so "freeze" doesn't match "free", "frustrated" doesn't match "rate"). |
| 9 | Chat buttons | Buttons go straight to their action. Only typed text runs the intent matching. "Something else" goes to C11. |
| 10 | Other languages | Short word lists in `src/chatRules.js`. Only French gets the French reply (C10). Spanish, Portuguese or non-Latin input gets C10b: "Sorry, I can only reply in English or French right now. Would you like to talk to someone?" Buttons: Talk to a person · Move €25 (Pay another way in scenario 2). |
| 11 | Off topic (C9) | Matches the topic: mortgages, loans or investments. |
| 12 | Scenarios 3 and 5, thinking lines | Scenario 3 sends its message automatically. Scenario 5 sends two unclear messages one after another. Thinking lines: "Checking your balance…" before C1, C12 and C13; "Checking pending payments…" as a second line before C1; none before C6 or C7. |
| 13 | After-tap behaviour | Undo: "Move undone. €25 is back in Savings." and back to the decline screen with balances reset. Pay another way (button): C5 line and the alert offer. Use your overdraft: Confirm (cost shown) → Face ID → Done with "€25 from your overdraft. You can try your card again now." SMS link opens the decline screen. |
| 14 | Amount stepper | €5 steps, from €25 to €620. Done copy uses the chosen amount. |
| 15 | E1 and E3 | E1 "Try again" succeeds the second time. E3 offline is a banner only; the fix still goes through. |
| 16 | S3 / E4 "Try again" | Goes back to the lock screen with the line "Try your card at the till again." |
| 17 | Talk to us on lock and SMS screens | Lock screen: tapping the push is the route in. SMS screen: the phone number is in the message. Every in-app screen has Talk to us. |
| 18 | Demo panel | Tabs: Scenarios / Errors / Events / Backup (Events added by decision 23). Keys 1–9 and 0 only work while the panel is open, and are ignored while typing. |
| 19 | Modal | Not used. |
| 20 | Logic trace (new, step 4) | With the demo panel open, each assistant reply shows a card beside the phone: Intent, Context, Guidance, Action, Escalation, Checks. Read straight from the chat rules and `data.js`. Hidden when the panel is closed. Added to build spec section 7 and the done checklist. |
| 21 | "Was this helpful?" (new, step 3) | Under every assistant reply: "Was this helpful? Yes · No" as small text buttons, no emoji. After a tap: "Thanks, that helps us improve." The logic trace adds "Feedback: yes" or "Feedback: no". Added to build spec sections 6, 7 and 9, and the script. |
| 22 | C6 after-freeze line (docs sync) | Already done under decision 4: "Your card is frozen. Our fraud team has the details and will contact you within 2 hours. A new card is on its way. If you need us now, call 0800 000 000." |
| 23 | Events tab (new, step 4) | Build spec section 7b. Live log in the demo panel, each event with seconds since the decline: decline_shown, push_opened, fix_tapped (move / unfreeze / activate / overdraft / pay_another_way), faceid_ok / faceid_fail, fix_done / fix_failed, retry_success (simulated, on Done), time_to_fix (on Done), chat_opened, intent (name), helpful_yes / helpful_no, handover_started, overdraft_viewed / overdraft_used, card_frozen, undo. Top of the tab: "Time to fix: Xs" and "Fixed: yes/no". Reset (0) clears it. Shows how the main metric (declined purchases that succeed within 10 minutes) and the week-one signal (push opened within 60 seconds, fix completed) would be measured. Event log in `src/events.js`, tested by `npm run test:events`. |
| 24 | Docs replaced (26 Nov, late) | CLAUDE.md, PROMPTS.md and all three docs replaced with the user's updated kit. Build spec now has 7b (events) and 9d (decisions). Where the new docs state a rule instead of a written-out line, the app derives the line from the script's own wording: the not-eligible scenario 2 lines (overdraft clause dropped), C3 not-eligible, and "Available in Current: €43.20" (build spec 2b). `npm run check:copy` checks the word-for-word lines and the derived ones. |
| 25 | C3 wording (27 Nov) | On screen and in the script: "Moving money from Savings is free. Using your overdraft would cost about €0.40 if you repay it within 30 days (example figure). Paying another way costs nothing from us." The builder note ("only appears if she's eligible") moved to its own line under C3 in the script. |
| 26 | Deck frames and plan (27 Nov) | New build spec section 9e: 14 animated SVG frames for the deck, made from the running prototype with Playwright (2x captures embedded as base64, CSS keyframes, self-contained, rounded corners, no device frame, each change 300ms or less, end state held 1.5 s or more, loop every 4–6 s, reduced motion shows the end state, under 1 MB each, PNG fallback in frames/png/, frames/index.html to check all 14). Made after step 5 (static) if motion isn't done, then redone after step 6. Checklist item added to section 9. Plan, deadline (Wed 2 Dec, 10:30) and priorities in "Plan" above. |
| 27 | C6 is never a dead end; more trigger words (27 Nov) | After C6, three buttons: "Freeze with Face ID" (→ Face ID → card frozen) · "Talk to a person" (→ handover) · "It was me after all" (→ closes the chat on the decline screen, nothing frozen, logs intent fraud_cancelled). In the script, copy.js and the copy check. Fraud triggers add "freeze" and "lost my card"; distress adds "frustrated", "annoyed", "angry", "upset" (build spec section 6). The back stack for Talk to us stays. |
| 28 | Answers to the step 4 calls (27 Nov) | "Enter your PIN" and "Amount" kept (script: Screen labels). Scenario 8 gets "Ask a question" back with new reply C14 (any question; fraud, person, distress first). "No cost from us" under Pay another way on every decline screen. Details in Step 5 below. |
| 29 | E3, E5 and errors as events (27 Nov) | E3 banner and E5 switches in the Errors tab. E5: skeleton, title, C13 inline, Move money from €45 (payment rounded up), no balance anywhere. Every error logs error_shown (E1–E5). Small calls in Step 5 below. |
| 30 | F and G built now (27 Nov) | The user asked to build the backup moments before motion. Keys F and G and the Backup tab; all 6 screens per spec 9b; new labels in the script under Screen labels. All 14 deck frames now come from the prototype. Details under "Steps 7" below. |
| 31 | Visual polish pass (27 Nov) | Before motion, per the user: a money card on the decline screen (This payment · In Current · Held for Netflix (pending) · Available · Still needed, new labels in the script, copy.js and the copy check), actions pinned to the bottom with a home indicator, one green primary per screen, type scale (title 28px semibold, body 17px, meta 15px), 8pt spacing, 24px sides, Done as a hero, chat quick replies in one scrolling row. Wording otherwise unchanged. Details and before/after under "Visual polish" below. |
| 32 | Pills and captions (27 Nov) | The user asked for all buttons to look like the chat chips ("make them look more like pills"). Every button is a one-line, 52px pill; secondaries are soft-fill pills with a fine line (this replaces the 1px outline on the background from the polish brief); "Talk to us" stays a text link. A cost or time limit that made a button wrap ("No cost from us", the overdraft's example cost, "(available for 10 minutes)") is now a caption right under its button, read with it by screen readers (aria-describedby). Disabled: no fill, dashed line, grey text. |
| 33 | "Pay another way (no cost from us)" (27 Nov) | The user asked for the cost inside the button, like "(free)" on the move button. The button now reads "Pay another way (no cost from us)" on every decline screen (since decision 51: not on the normal decline screen); script, copy.js and the copy check updated. The overdraft's example cost and the undo time stay as captions under their buttons (too long for one line). |
| 34 | Step 6 motion (27 Nov) | transitions.dev free snippets pasted verbatim in `src/transitions.css`, tuned only through their variables in `src/motion.css`. Face ID is now an overlay on the screen that asked for it (no longer its own screen), so Confirm stays live under it and its button swaps "Moving…" → "€25 moved" (new Screen labels in the script). Page slides use a static snapshot of the outgoing screen. Details under "Step 6" below. |
| 35 | Clarium's logo (27 Nov) | The user added Clarium's own logo (`src/assets/clarium-logo.png`, 1024 px; `public/apple-touch-icon.png`, 180 px). This replaces the "word mark only, no logo" rule (CLAUDE.md, build spec section 2 and the brief updated). Used at 24 px with rounded corners next to the word mark in every app header, as the app icon on the push, the SMS and the F/G notifications, and as the favicon (32 px) and Apple touch icon. The app uses a 72 px copy (4 KB). The files were committed from the user's Mac (`8d5d9ce`) without touching that copy's working tree. |
| 36 | Accent: the logo blue (27 Nov) | Green #15803D replaced by the logo blue **#3349FF** (white on it 5.9:1; on the background 5.7:1; on the soft surface 5.2:1). Light tint for selected or success backgrounds **#EEF0FF** (blue on it 5.2:1); accent on dark surfaces (the Face ID tick) **#8C9AFF** (6.6:1 on #1C1C1E). Used for the one primary per screen, the success ticks, toggles when on, selected chips (€50, App/SMS), the SMS link and focus rings. (An interim #1D4ED8 from the same morning was superseded.) Only the `--accent` tokens changed; the transitions.dev snippets carry no colour of their own. Brief updated. |
| 37 | Lock-screen wallpaper (27 Nov) | The user's photo (a Labrador in sunglasses on a pool float), scaled to 585 × 1266 (137 KB JPEG, `src/assets/wallpaper.jpg`), committed from their Mac (`53f4f11`). A dark scrim at the top keeps the white clock readable: measured on the pixels, the brightest 1% behind the clock gives 4.59:1, the date 7.45:1, the status bar 6.66:1. |
| 38 | Every word in the script (27 Nov, final check) | The audit found UI labels in copy.js that weren't in the script: the thinking lines, the chat labels, the handover card's labels and screen names, the stepper and screen-reader labels, the overdraft's example-cost line. All added to the script's Screen labels. The handover card's screen names moved from `Prototype.jsx` into copy.js, and "We moved €25" (a hard-coded figure) became "Automatic move". The copy check now covers every string in copy.js. |
| 39 | Heads-up becomes a switch (27 Nov) | The user asked how she knows she'll get the heads-up, and how she undoes "Not now". Once she answers, the question card becomes a switch in the same place: "Heads-up when your balance gets low", On after Yes, Off after Not now, changeable at once. The same switch is in Settings. A switch rather than a toast or badge: it shows the state she chose, stays put, and needs no timer to undo. Still asked only once (decision 5). New label in the script. |
| 40 | Fixes from the final check (27 Nov) | (1) The single-file build had no charset, so opened from disk the chat's language regex broke; fixed (charset first) and the logo and wallpaper are now inlined too. (2) The demo panel's switches had lost their knob in step 6; fixed. (3) During Face ID the status bar (white) sat under the dimming; it now sits above it. (4) The demo keys were ignored for a moment after leaving the PIN screen. (5) The trace card's reply ID went from 13 to 14 px for screen sharing. (6) Deck frames: end state by default, the animation only runs when motion is allowed; WebP at 520 px, each frame under 65 KB as a data URI. |
| 41 | Design critique (27 Nov) | A separate review applying the design skills (interface clarity, trust and AI communication, decision review, pricing ethics, case studies, onboarding, retention, framing, storytelling, challenge playbook, transitions polish) wrote `notes/critique.md`. **Fixed now:** (1) Settings "What the assistant can see" said "It can't move money without your Face ID", implying the AI could with it; now "Your balances and pending payments. It can't move money or approve payments. Only you can move money, with Face ID." (2) Confirm shows "Savings after this: €595" (changes with the stepper), so she sees where the money comes from. (3) The fraud reply (C6) is labelled "Safety step from Clarium", so a fixed safety rule isn't mistaken for the AI. (4) Pay another way says "This €42.60 payment wasn't charged." All in the script, copy.js and the copy check. **Left for the user to decide at first (then fixed in decision 42):** quick replies in one scrolling row (the critique suggests wrapping, because in C6 "It was me after all" starts off screen); the dog wallpaper (critique: may read as a meme in a bank interview); the SMS "Fix it securely" link (critique: scam texts copy this pattern; it's the script's S2); the overdraft as one-tap credit without APR and total to repay (needs figures not in data.js); the handover card in the third person and the 3-minute wait not marked as an example; a figure for "when your balance gets low" (would need a new number in data.js). Talking points for the room are in the critique. |
| 42 | The rest of the critique, fixed (27 Nov) | The user asked to fix all six items left in decision 41. (1) **Quick replies wrap** onto a second row instead of scrolling, so every option shows at once (in C6, "It was me after all" was off screen); this replaces the one-row layout from the polish pass. (2) **Wallpaper softened:** the user's photo stays, blurred (4 px) and dimmed so the push stands out. (3) **SMS without a link** (scam texts copy links): S2 is now "…To fix it, open the Clarium app or call 0800 000 000. We'll never text you a link or ask for your PIN." In the prototype, "Open Clarium" under the message stands in for her opening the app. Script, build spec 9 (scenario 9) and copy updated. (4) **Overdraft shown as credit:** the button and title read "Use your overdraft (credit)"; the confirm adds "To repay: about €25.40 if repaid in 30 days (example)" (the €25 plus the data's example cost) and "After 30 days, interest keeps adding at 19.9% a year until you repay it." (5) **Handover speaks to her:** "What we'll share" · "What you saw" · "Your chat so far" · "What you tried" · "What you want", with her lines as "You:"; the wait reads "about 3 minutes (example)" there and in C7. (6) **Heads-up threshold:** "Heads-up when Current drops below €50 (example)"; €50 sits with the other example figures in copy.js (EXAMPLES.lowBalance). Every new line is in the script and the copy check. |
| 43 | Final skills review: privacy, feedback, freshness (27 Nov) | (1) **No amounts on the lock screen:** S1 is now "Payment declined at Lidl: not enough money in Current. Tap to see why and fix it." Anyone nearby can read a lock screen, so the figures show only after she unlocks and opens the app. (2) **Feedback after "No":** one optional row, "What went wrong? Wrong answer · Not what I asked · Didn't help", then "Thanks, that helps us improve." "No" logs helpful_no at once, so a skipped reason loses nothing; the reason she picks is added to that same event (`amend` in `src/events.js`) and shows in the logic trace as "no: Not what I asked". (3) **Freshness:** "Balances as of 11:42" (the payment time in data.js) in small text under the decline screen's money card. All in the script, copy.js and the copy check; tested in the new `scripts/e2e-extras.cjs`. |
| 44 | Optional scenarios H and I (27 Nov) | Keys H and I (panel open), listed under "Optional: H and I" in the Scenarios tab. **H, gambling block she set:** opens on the decline screen, the payment is to an "Online casino" (a gambling site, not Lidl; no brand). "Your gambling block stopped this payment." Payment row only; "Turning the block off takes 48 hours (example)"; "Support: National Gambling Helpline"; Talk to us. No fix button, no assistant, no credit; the handover gives the block as the reason and offers no Move. The 48 hours sits with the other example figures (EXAMPLES.blockOffHours). **I, repeated shortfalls:** the normal decline screen plus a card under the money card: "Money feeling tight? We can help you look at your options. Talk to us". The free fix stays first; credit is never offered. |
| 45 | Chat sheet, direction C (28 Nov) | From Mobbin directions the user picked (they liked Beside and Cleo AI) and an experience audit (`notes/chat-audit.md`). **Header:** Clarium logo, "Clarium Assistant (AI)", and "Talk to us" as a real link under the name with a 48 px tap area, plus the close X (Beside). **Reply labels:** every assistant reply starts with the logo and "Clarium Assistant (AI)"; the fraud reply (C6) has a lock, "Safety step from Clarium" and a light blue tint, so a fixed safety rule never looks like the AI. **Dock:** chips and message field on a white surface with a line and soft shadow above it, so the last reply and the dock no longer merge (Cleo AI). Chips 17 px, drawn 40 px, 48 px to tap; while a reply loads they stay solid, only dimmed, and keep keyboard focus (`aria-disabled`, not `disabled`). In fraud, "Freeze with Face ID" is the one blue chip. **Field:** one rounded field with a round send arrow inside, 48 px, blue when there's text and grey when empty; its name for screen readers stays "Send". **Taller sheet** (user ask): starts just under the status bar (Beside, Linktree, pliability). **Bug fixed:** a card or row that opens inside the chat (pending payment, overdraft details, "What went wrong?") now scrolls into view. No wording changed. Mobbin references: [Beside](https://mobbin.com/screens/1c709ece-77f1-425c-ae2c-b9cb1ea9c12d), [Cleo AI](https://mobbin.com/screens/f721bb99-5bab-42e6-86f7-bfa03d1346eb), [Linktree](https://mobbin.com/screens/5786891c-7af6-4201-9a82-98cacad75f7c), [pliability](https://mobbin.com/screens/c96290d1-bf57-43ea-9407-685ba460b1aa). Not done (script change, user's call): a "Pay another way" chip for C13 and a Try again route for C14 (audit item 9). |
| 46 | Hierarchy, typography, pills and trust (28 Nov) | Using the interface-clarity and trust skills, and Revolut and Monzo on Mobbin. **Decline:** the payment leads (as [Revolut's declined payment](https://mobbin.com/screens/95dc85c9-8a4c-47a8-b765-74b8ba18b04f)): a shop icon with a declined badge, €42.60 struck through (it wasn't charged), a "Declined" pill, "Lidl · Sat 11:42"; then the reason; then the balances (In Current · Held for Netflix with a "Pending" pill · Available · Still needed); the payment row left the card. Applies to E4, E5 and H too. **Confirm:** a From → To card with each account's balance (as [Monzo](https://mobbin.com/screens/d45476c7-7c1d-4ea5-816c-9cda0337b647) and [Revolut](https://mobbin.com/screens/fc89f975-5bd6-4bea-a648-8143caacdc24) Move money); "You need €24.40." and "Savings after this" right under the amount; "Free" and "Instant" as two pills beside the button. No balances when the data can't load. **Pay another way:** laid out like Done and Card frozen (icon, title, line). **Trust gaps fixed:** (1) every assistant reply that shows a figure says what it used and when: "From your accounts, 11:42"; (2) Talk to us shows what is being shared while she waits, with no fake progress; (3) "What we'll share" comes right under the connecting line, folded, with the details a tap away; "What you tried" is in plain words ("Started moving money") instead of event names, and each screen she saw is listed once. **Type:** four sizes (28 titles, 17 body, 15 labels and secondary lines, big amounts); pills always carry words, never colour alone. All new words in the script, copy.js and the copy check. |
| 47 | Talk to us, short lines (28 Nov) | The user: "text here is too long". The handover paragraph became short lines: "Connecting you to our team." (title, with a headset icon) · a pill with a clock: "About 3 minutes (example)" · "What we'll share" with three ticked pills: Payment · Reason · What you tried · "While you wait:" above the two buttons. Script, copy.js and the copy check updated. |
| 48 | Fixes from the full audit (28 Nov) | The audit's top 10, fixed. (1) **Decline:** the AI note moved under "Ask a question" as an "AI" pill + "You can turn it off in Settings.", so the footer never cuts it off (credit-only, E3). (2) **F checking:** a status screen titled "Checking it's you"; when released the title becomes "You can try your card again now." and the checking line goes. (3) **PIN:** says what it's for ("To move €25 from Savings", etc.), "2 tries left" / "1 try left" after a wrong PIN, and Cancel back to the screen that asked. (4) **Face ID:** one "Talk to us" (the page's own is hidden behind the scan). (5) **Overdraft confirm:** one card with Amount, Interest, Example cost and To repay; the repeated cost line is gone. (6) **E1/E2:** status layout with an icon, a short title and a "No money moved" pill; E1's sentence that repeated the buttons is gone. (7) **Card frozen:** C6 and F's "No" share one screen: "Your card is frozen." and three ticked lines; the phone number never breaks. (8) **Cost on every option:** the chat chip says "Move €25 (free)"; Pay another way says "(no cost from us)" on Talk to us and E1. (9) **G:** offer titled "Automatic top-ups" with the question under it; the three limits as ticked lines; the acted screen is titled "€25 moved" with the sentence under it. (10) **Type and numbers:** figures in rows and cards at 17px; "Savings after this: €595.00" with cents like every other list figure. New words in the script, copy.js (`fix48`) and the copy check. |
| 49 | The audit's other small fixes (28 Nov) | **Pay another way:** title "Pay with cash or another card." (says what to do; C5 stays the chat reply). **Credit only:** "You don't have to use credit." moved above the buttons, so the footer is shorter. **Done:** the Undo caption reads "Available for 10 minutes" (no brackets). **Settings:** two groups, Assistant and Alerts; "Send alerts by" for App · SMS; what the assistant can see as three ticked lines. **Talk to us:** opening "What we'll share" scrolls it into view. **Icons:** every status screen uses one 72px circle (Card frozen was a rounded square). Left as is: "Was this helpful?" stays under the C6 safety reply (CLAUDE.md: every assistant reply has it). New words in the script, copy.js and the copy check. |
| 50 | The assistant on its own button (28 Nov) | The user: "Ask a question" wasn't action-focused and didn't say it was AI. The button is now **Ask Clarium Assistant**, with the assistant's mark before it and an "AI" pill after it (screen readers: "Ask Clarium Assistant (AI)"). Then, "too much text": the line under it went. The AI pill on the button says it's AI; "You can turn it off in Settings." is now the first line in the chat, where the assistant is used. Same on E4 and E5, and the credit-only footer is shorter. The build spec still calls the feature "Ask a question"; the script wins for wording. |
| 51 | One clear fix at the till (28 Nov) | The user: at the till she needs one obvious fix. On the normal decline screen (enough in Savings, assistant on), "Pay another way" was a fourth choice she doesn't need: the free move and Ask Clarium Assistant already cover it (C3 and C5 mention paying another way). The screen now shows Move €25 from Savings (free) · Ask Clarium Assistant · Talk to us, with "This €42.60 payment wasn't charged." under "Balances as of 11:42" (existing copy, trust.notCharged). Pay another way stays where it's a real choice: credit only (first), assistant off (it comes back), E1, E2, E4/S3, Talk to us, and its own screen. Build spec 9d and decision 33 updated. Partly reverses change 9 of decision 48. **Dry run, change 3:** the AI's credit-only "I have money" reply (C1, scenario 2) now says what "another way" means: "You can pay with cash, another card or your phone wallet, which costs nothing from us." The overdraft sentence and its cost stay as they were ("Or use your overdraft, which has a cost."); the not-eligible version drops it. No new chips or flows. |
| 52 | Smaller chat chips (28 Nov) | The user: the quick-reply chips were "too big" (three stacked rows). Chips are now 15px, weight 500, drawn 34px tall with 11px sides, so "Show the pending payment" and "Something else" share a row. The tap area stays 48px (CLAUDE.md), and the colours are unchanged. Frames 08b and 08c remade. |
| 53 | Back → Transactions (28 Nov) | The user: the decline screen reads like the payment's detail page, so it needs a Back. Back (top left, the iPhone place) on every decline screen opens **Transactions**: Lidl · Sat 11:42 · €42.60 (struck through) with a "Declined" pill and a chevron, which opens the decline screen again; Netflix · −€30.00 with a "Pending" pill. Then, at the user's ask ("2 more, 2 successful", "tailored icons"), two earlier payments that went through: Bus fare · Fri 18:05 · −€2.40 and Pharmacy · Fri 09:14 · −€8.90. These are example figures the user asked for, kept in data.js (`recent`) and used in no calculation (an exception to "don't invent numbers", made on request). Each row has an icon for its kind: groceries (Lidl), entertainment (Netflix), transport, health, savings. Talk to us at the bottom; Settings top right. After a move, the Lidl row leads to Done, like every other way back. New words in the script and copy.js. |
| 54 | Navigation on every screen (28 Nov) | The user: "it's lacking navigation". One rule: **Back** (top left) goes one step back; **Close** (X, top right) ends a finished flow. Done, Card frozen, E2 (paused for security) and Pay another way (keeps Back too): Close → Transactions. After a move, Transactions lists it on top: From Savings (or From your overdraft) · Sat 11:42 · +€25.00. E1 (transfer failed): Back → Confirm. F (Was this you?, Checking, Card frozen) and G (the offer, €25 moved): Close → the lock screen, ending that moment. Already had a way out: Confirm, Overdraft confirm, Talk to us, Settings, Automatic top-ups (Back); PIN (Cancel); Transactions is the top. |
| 55 | The fix inside the chat, then automatic top-ups (28 Nov) | Asked for as "decision 52"; numbered 55 because 52–54 were already taken (chips, Transactions, navigation). **Why:** the fix happens where she asked. She still confirms with Face ID. The agent only acts later, inside a rule she sets. The AI never moves money on its own. (1) **In-chat confirm ("now"):** the Move €25 (free) chip no longer leaves the chat. A confirm card appears in the conversation, built from the same parts as the Confirm screen (`MoveParts.jsx`: From → To with balances, You need, Free · Instant), labelled **Clarium** with a Face ID pill, not the assistant (the rules move the money; the AI only suggested it). Confirm with Face ID (primary) · Change amount (opens the full Confirm screen) · Cancel ("Cancelled. No money moved."). It opens and closes with the transitions.dev accordion (250ms, off with reduced motion), takes focus on its title, and Face ID is reachable by keyboard. After Face ID, the card closes to "Confirmed with Face ID" and a Clarium card (not AI: no "Was this helpful?") says "€25 moved. You can try your card again now." with Available in Current €43.20 and Undo (Available for 10 minutes). Face ID fail → the PIN screen → back in the chat; E1 shows inside the card (No money moved · Try again · Talk to us). The decline screen's Move button still opens the full Confirm screen. Logic trace: a "Clarium (rules)" card: "Action: Move €25 (Ama confirmed with Face ID). The AI did not act." (2) **Auto top-up offer ("next", the bridge to G):** straight after the in-chat move, the assistant asks once: "Want me to do this automatically next time you're short, up to €50? You can change or turn it off any time." Set it up · Not now, neither pre-selected. Set it up opens the existing G rule screen with €50 chosen; after Face ID she's back in the chat: "Done. Next time you're short at a till, I'll move up to €50 from Savings and tell you straight after." Not now (or Not now / Close on the rule screen) closes it; not asked again this session. Only after a successful move, never with the assistant off. On the chat path it replaces the low-balance heads-up (closing the chat after the move shows Done without it); the heads-up stays on the button path. **Events:** fix_tapped "move (chat)", faceid_ok / faceid_fail, fix_done "move (chat)", auto_topup_offered / accepted / declined (added to build spec 7b). **Also:** reopening the chat no longer replays the typing on older replies. New suite `scripts/e2e-chatmove.cjs` (34 checks). Inspired by Chime's review-transfer card (amount, From/To, speed), GoPay's done card (icon, one-line result, next step) and Cleo's yes/no reply chips (Mobbin). |
| 56 | Automatic top-ups set up in the chat, smaller card buttons (28 Nov) | The user: "why is Set it up a page and not a component?" Decision 55 reused the G rule screen as asked, but leaving the chat for one decision broke the pattern the move had just set. **Set it up** now adds a Clarium card in the chat with the same parts as the G screen (shared `RuleFields`: Choose a limit €25 · €50 · €100 with €50 chosen, "You can change or turn this off any time.", the three limits ticked), Confirm with Face ID and Not now. Face ID (or the PIN) turns it on; the card closes to "Automatic top-ups · Limit €50 · Confirmed with Face ID" and the assistant confirms. The G screen stays for backup key G, and Settings › Automatic top-ups is where the rule is changed later. **Smaller buttons in the chat cards** (the user: "not too big"): 15px labels, drawn at the 48px minimum (CLAUDE.md) instead of 52px. **Then, quieter** (the user: "not too big and all up in our face, simplicity is key"): the chat cards use 17px titles (was 20), 15px text, 13px labels and pills, slimmer account rows (28px icons, 8px rows), a plain lock + Face ID tag instead of a filled pill, and tighter spacing. Tap areas stay 48px. |
| 57 | The assistant says "You're welcome" (29 Nov) | The user: when she says thanks or thank you, reply "You're welcome. Anything else you'd like me to do for you?" New reply C15 and intent "Thanks" ("thanks", "thank you", "thx", "ty", "cheers"), matched after every other intent, so "thanks, but why?" still gets C1. It was falling to C11 ("I'm not sure I understood") before. The quick replies stay as they were. In E4/E5 a plain thanks (no question mark) gets C15 too. Script, copy.js, build spec section 6 and the chat unit tests updated. |
| 58 | The top-up offer names Clarium, not the AI (29 Nov) | The user: the offer shouldn't sound like the AI acts. "Want me to do this automatically…" → "Want Clarium to top up automatically next time you're short, up to €50? You can change or turn it off any time." The confirmation after Set it up says "we'll move" instead of "I'll move". Script, copy.js and the tests updated; only frame 08d remade. |
| 59 | The credit-only flow finishes in the chat (29 Nov) | The user: "finish the whole flow in the chat, add card components too". In scenario 2 the Overdraft details card gets one quiet button, **Use your overdraft (credit)**: never first (Pay another way stays the first quick reply), never pre-selected, and only where the overdraft is eligible. It opens a Clarium card with the cost first, from the same parts as the Overdraft confirm screen (shared `OverdraftFacts`: Amount, Interest, Example cost, To repay), "After 30 days…", "You need €24.40.", Confirm with Face ID, Cancel. Face ID (or the PIN) → the card closes to one line and a Clarium card says "€25 from your overdraft. You can try your card again now." with Available €43.20. No Undo (as on the overdraft Done screen) and no top-up offer (that rule moves from Savings, and there are none). E1 shows inside the card. Events: fix_tapped / fix_done "overdraft (chat)", overdraft_used. Trace: "Use €25 of the overdraft (Ama confirmed with Face ID). The AI did not act." No new wording. Frame 08e (credit-only answer in the chat) added. |
| 60 | The assistant's steps show on every reply that checks her money (29 Nov) | The user: "check all AI steps in the chat, I don't see it". Checked live: the thinking lines worked, but only before C1, C12, C13 and C14 (decision 12), at 0.5 s each, so most questions showed none and the rest flashed past. Now each line holds 0.9 s, and every reply that looks at her money shows what it's checking: C1 balance → pending payments; C2 balance → Savings; C3 Savings → costs (no savings: overdraft → costs); C4, C8, C10, C12, C13, C14 balance. Three new lines: "Checking your Savings…", "Checking your overdraft…", "Checking the costs…". Replies that don't use her data stay instant (C5, C9, C10b, C11, C15), and C6 and C7 skip the AI. Script, copy.js and tests updated; no frame changed. |
| 61 | Happy path screens 2 and 3 match the deck (30 Nov) | **The user asked for these wording and layout changes.** Screen 2 (Confirm): the main button reads **"Move €25"** (the amount she chose) instead of "Confirm with Face ID"; tapping it opens Face ID, then goes straight to screen 3. The "€25 moved" the user saw on screen 2 in a captured frame was not a state bug: it was the deliberate text swap after Face ID ("Moving…" → "€25 moved", build spec 2b). It is removed from screen 2 (the overdraft confirm keeps it, as no other screen was to change). Screen 3 (Done): headline "€25 moved." unchanged; the line under it is now **"Now tap your card at the till again."** (replaces "You can try your card again now."; the chat's result card keeps the old line); the balance card shows "Available in Current: €43.20" on the left and an **Undo** text link on the right (accessible name "Undo moving €25", 48px to tap), which undoes the move and disappears 10 minutes after the move; the big grey "Undo this move" button and its "Available for 10 minutes" caption are gone; the heads-up card is unchanged; the main button is **"Done"** (primary, full width, where Move €25 is on screen 2), which goes to Transactions; Talk to us alone at the bottom. On the overdraft Done screen (same screen) the new line and Done apply too; it still has no Undo. New lines in copy.js and the script: confirm.move, done.tapAgain, done.undoLink, done.undoName, done.doneButton. |
| 62 | Happy path as vector SVGs for the slides (30 Nov) | The user asked for one animated SVG per screen plus a looping happy path, self-contained, with real text (the deck's upload strips embedded images, so the existing frames show blank there). `npm run frames:vector` (scripts/frames/vector.cjs) draws each screen from the running prototype: boxes, borders and the app's own SVG icons as vector shapes; every line of text as real `<text>` in system fonts (Inter first, then -apple-system, Segoe UI, Roboto, Helvetica, Arial), each line pinned to its measured width with textLength so it lines up without Inter installed; the Clarium logo (a PNG in the app) redrawn as a vector (gradient square, white C). No images, no data: URLs, no external files. Output in frames/svg/: **decline.svg** (the payment, then the title, the numbers and the buttons reveal in turn; a tap on Move €25 from Savings (free); loops, 4.6 s), **confirm.svg** (a tap on Move €25, then a short Face ID moment: scanning, then the tick; 4.4 s), **done.svg** (the check draws in, the words and card rise; holds; 4.6 s), **happy-path.svg** (decline about 2.5 s → tap → page slide → confirm about 2 s → tap Move €25 → Face ID → page slide → done, check draws in, hold about 3 s → back to the start; loops every 11 s). Motion: transitions.dev patterns (texts reveal, page side-by-side, toast, success check), each change 300 ms or less, no confetti, no shake. With prefers-reduced-motion the motion is off: each screen file shows its screen; happy-path.svg shows the done screen (the end of the path). 7–22 KB each. The PNGs of screens 2 and 3 (frames/png/07b-confirm.png, 07c-done.png) and their raster frames were remade from the updated app; 07b now ends on screen 2 with "Move €25" after the Face ID moment. |
| 63 | Slide 8 chat frames show the whole exchange (1 Dec) | **The user asked for these changes.** The four chat frames (08b, 08d, 08e, 08c) started mid-scroll and looked one-sided. Each is recaptured with Ama's message first under the chat header, then the AI's answer, then the action, only after the sheet, the cards and any Face ID moment have settled (no faded card, no Face ID overlay). To fit one screen, the AI's replies are **shortened, keeping every number and the meaning**: C1 "€48.20 minus €30 held for Netflix (pending) leaves €18.20 for this €42.60 payment. Quickest fix: €25 from Savings, free and instant." (was "You have €48.20, but €30 is held for a pending payment to Netflix. That leaves €18.20, and this payment is €42.60. The quickest fix is to move €25 from Savings. It's free and instant."); the credit-only C1 "…for this €42.60 payment. Free ways first: cash, another card or phone wallet. Or the overdraft, which has a cost." (the not-eligible version stops after "phone wallet."). C6 now says it stops and hands over to a person, as the user described: "Thanks for telling us. I'll stop here: this needs a person on our fraud team. First, let's freeze your card to protect your money." (was "…Let's freeze your card now to protect your money. Confirm with Face ID."). The chat's result card now says "Now tap your card at the till again." with Undo as a small link (named "Undo moving €25") and "within 10 minutes". Frame 3 now asks "Why? I have money!". Frame 4 is short, so for the picture only the chat list gets room below to scroll her message to the top (the app is unchanged). PNGs keep their names; the raster SVGs and the 08d/08e WebPs were remade; new vector SVGs of all four in frames/svg/ (her question, the AI typing, the answer, then the action, each step 250 ms; holds about 3 s; loops; static with reduced motion). The exporter now also draws the chips' pill backgrounds (a CSS ::before) and the text box placeholder. |
| 64 | SVGs survive a stripped `<style>`; real video for the slides (1 Dec) | Reported from the deck: its file server strips the `<style>` block from every SVG, so the CSS motion is lost, and confirm.svg kept its Face ID overlay on screen. Every layer that is hidden at rest now also carries `opacity="0"` as an attribute, so with the styles gone each SVG still shows its clean still screen (checked for all eight with the style block removed; happy-path shows the done screen). For motion that plays on the slides, `npm run frames:video` (scripts/frames/video.cjs) renders each vector SVG frame by frame on its own timeline and encodes it with ffmpeg: **frames/mp4/** (780 × 1688, 30 fps, H.264, one loop: 5.4 s for the chat frames, 4.4–4.6 s for the screens, 11 s for happy-path; square corners so it sits on any slide colour; 0.1–0.7 MB) and **frames/gif/** (390 × 844, 15 fps, rounded corners on transparency, 1.2–3.6 MB). Same eight names as frames/svg/. |
| 65 | Animated WebP of every frame for the slides (1 Dec) | The deck strips all SVG animation (CSS and SMIL) and can't play video, so `npm run frames:video` now also writes **frames/webp/** for all eight: decline, confirm, done, happy-path, 08b-have-money, 08d-chat-moved, 08e-credit-chat, 08c-fraud. 780 × 1688, 30 fps timeline (identical frames merged), looping forever, rounded corners on transparency like the PNGs, lossy quality 82, 0.17–1.23 MB (cap about 1.5 MB). Same timing as the MP4s (within 0.02 s). The GIF fallback in frames/gif/ is 390 × 844, 15 fps, looping. The earlier 08d and 08e WebPs (from the raster pipeline, played once) are replaced by these. |
| 66 | Done button when the fraud check clears (1 Dec) | **The user spotted it.** Once the check releases the payment ("You can try your card again now."), the screen had only the × and Talk to us, with no main action, unlike every other end screen. It now shows a primary **Done** button (the existing done.doneButton, so no new words), doing the same as the ×. While checking, there is still no main action: there is nothing for her to do yet. |

### Build spec 9d checked against the build (26 Nov)

| 9d item | Status |
| --- | --- |
| Font: Inter, bundled, system fallback | Built (step 1) |
| Chat matching: buttons act directly, typed text whole words | Matches decisions 8–9; built in step 3 |
| Scenario 2 chat keeps Ask a question | Copy in `copy.js` (chatCredit); built in steps 3–4 |
| Face ID → PIN, 3 wrong → E2, PIN 1234 in panel | Matches decision 3; built in step 5 |
| Stepper €5, €25–€620, "€X moved" follows amount | Matches decision 14; `copy.js` done line takes the amount; built in step 2 |
| Undo line and return to decline | Copy in `copy.js`; built in step 2 |
| Use your overdraft: Confirm → Face ID → Done | Copy in `copy.js`; built in step 4 |
| E1 retry succeeds; E3 banner only | Matches decision 15; built in step 5 |
| S3/E4 Try again → lock screen line | Copy in `copy.js`; built in step 5 |
| Alert offer asked once | Matches decision 5; built in step 2 |
| Demo panel tabs, eligible switch, keys | Matches decisions 18 and 23; built in step 4 |
| Logic trace (7), Events log (7b) | Event log built and tested; tab and trace built in step 4 |
| No Modal | Not used |
| Repo: private GitHub repo, .claude/skills/ gitignored | Done. Private repo github.com/rafreo21/clarium-prototype, pushed after each step (from step 3, straight from the build session; the Mac copy updates with git pull). .claude/skills/ gitignored; skills-lock.json committed. |

### Small calls made while writing these up (calmest, simplest option)

- Not-eligible versions of the credit-only lines are the user's lines with the overdraft parts removed, word for word otherwise. They're written out in `copy.js` (the script now gives them as a rule), so nothing is improvised at runtime.
- When `eligible` is false in scenario 2, the decline screen line "You don't have to use credit." is also dropped (there's no credit on screen to refer to).
- Events: `decline_shown` (second 0) is when the alert appears. A wrong PIN logs `faceid_fail` with type `pin`. `fix_done` sets Fixed to yes; `time_to_fix` is logged with `retry_success` when the Done screen shows (7b). After `undo`, Fixed goes back to no. Switching scenario also clears the log, not only Reset (0), since each scenario has its own decline. `handover_started` carries where it came from (`talk_to_us` or `person`).
- Details agreed earlier that the new docs no longer spell out, kept here as the record: thinking lines (balance before C1, C12, C13; pending as a second line before C1; none before C6, C7); scenario 3 sends its message automatically, scenario 5 sends two unclear messages; SMS link opens the decline screen; Pay another way (button) shows C5 and the alert offer; overdraft Done has no Undo; C9 topic: "rate" → mortgages.
- Overdraft Done screen has no Undo (Undo is defined only for a move from Savings). To confirm.
- The overdraft amount on its Confirm screen is fixed at €25 (no stepper), so the cost shown matches the example figure.

## Progress

### Step 1: data and phone frame (done)

- React 18 + Vite 5 scaffold. `npm run dev` starts it on http://localhost:5173.
- `src/data.js`: the data object from build spec section 3, unchanged. `freshData()` gives each scenario its own copy. `checkNumbers()` checks in cents that 48.20 − 30 = 18.20 and 42.60 − 18.20 = 24.40, and that €25 ≥ €24.40. `availableAfter()` gives the Done screen's €43.20.
- `src/copy.js`: every line of the conversation script, including the decisions above. Lines with numbers are functions of the data, so wording stays word for word and numbers still come from `data.js`. The C3 overdraft parts (€0.40, 30 days) are read out of `overdraft.cost_example` rather than typed again.
- Fixed example figures that aren't in the data object (3-minute wait, 2 hours, €200 limit, 10-minute undo, 0800 000 000, clarium.example/fix) live in one `EXAMPLES` block in `copy.js`, as the script labels them examples.
- `src/format.js`: €30 / €48.20 style, plus French "18,20 €" for C10.
- Phone frame 390 × 844 on a grey page, status bar showing 11:42 from `payment.time`, placeholder lock screen. The frame keeps its design size and only scales down when the window is shorter than the phone (checked: 1280 × 720 window shows the whole phone at about 80%), so nothing is cut off on a laptop screen-share.
- Inter is bundled with `@fontsource/inter` (no web font requests). Body text 17px.
- `npm run check:copy`: renders all 54 copy lines with the data and confirms each appears word for word in the script. Result after the 26 Nov doc update: 49/49 word for word, 7/7 derived lines use only doc wording, numbers add up.

**Checked in Chromium:** frame measures exactly 390 × 844, Inter loaded, body 17px, zero requests to anything but localhost, no console errors.

### Step 2: the 6 happy-path screens (done)

- **Screens** (`src/screens/`): 1 Lock screen with the S1 push → 2 Decline → 3 Confirm with the €5 stepper → 4 simulated Face ID (1 second, then a success check for 0.4 s) → 5 Done with "Available in Current: €43.20" and Undo → 6 the after-the-win alert offer, shown as a card under Done.
- **Also wired, so no button is a dead end:** Pay another way (C5 line and the alert offer), Talk to us → a basic handover screen (screen 9, finished in step 3), Undo → decline screen with "Move undone. €25 is back in Savings." and balances reset.
- **Money moves only after Face ID** (`moveFromSavings` in `App.jsx`, called from the Face ID success). Amounts are worked out in cents.
- **Stepper:** €5 steps from €25 (the €24.40 needed, rounded up to the next €5) to €620 (the Savings balance), both read from the data. "€X moved" and "Available in Current" follow the amount picked.
- **Events** are logged as she goes (decline_shown, push_opened, fix_tapped, faceid_ok, fix_done, retry_success, time_to_fix, undo, handover_started). The Events tab that shows them comes in step 4.
- **Accessibility:** real buttons; each screen's heading takes focus when it opens; stepper buttons have labels ("€5 less", "€5 more") and the amount is announced; Face ID state is announced; every button is at least 48 × 48.
- **Not wired yet:** "Ask a question" does nothing until the chat exists (step 3).

**UI words that aren't in the script** (all in `ui` in `copy.js`): "Back", "Face ID", and screen-reader-only labels ("Clarium notification. Opens the app.", "€5 less", "€5 more", "Amount to move", "Checking Face ID", "Face ID confirmed"). The handover screen's heading is "Talk to us", the button that leads there. The payment line on the decline screen ("Lidl · €42.60 · Sat 11:42") is data only.

**Small calls (calmest, simplest option):**
- The alert offer (screen 6) sits as a card under Done instead of a separate screen, so no new "Continue" wording is needed. Yes or Not now closes the card; the script has no confirmation line, so none is shown.
- Face ID is a full dark screen (like the system sheet), with Talk to us at the bottom so it's reachable from every screen.
- The overdraft Done screen (scenario 2) is built into Done already (no Undo), but reached in step 4.

**Tested in Chromium** (`scripts/e2e-happy-path.cjs`, 34/34 pass):
- Push tap to Done in **3.2 seconds** with short human pauses (target: under 30 seconds).
- Every line on every screen matches the script; €18.20, €30, €24.40, €42.60, €25 and €43.20 shown where expected. After €40: "€40 moved" and €58.20.
- Stepper: minus disabled at €25, plus stops at €620.
- Undo returns to the decline screen with the notice and the original balances; the Events summary goes back to "Fixed: no".
- Alert offer asked once in total (not again after a second move).
- Talk to us reachable from Decline, Confirm, Face ID, Done and Pay another way.
- Keyboard only: Tab + Enter opens the push, then Tab + Enter starts the move.
- No requests outside localhost, no console errors.

### Step 3: chat, handover, card frozen, Settings (done)

- **Chat sheet** (screen 8, `src/components/ChatSheet.jsx`): a bottom sheet over the decline screen, opened by "Ask a question". Opening line and its three buttons; quick-reply buttons always visible above an optional text box. The decline screen behind is inert while it's open. Escape or Close shuts it; "Talk to us" is in the sheet header.
- **Rules** (`src/chatRules.js`, pure JS): the 12 intents in build spec order, first match wins, on lower-cased typed text, **whole words and phrases with Unicode-aware word edges** (so "cartão" and "refusée" match, and "freeze" never matches "free"). Buttons go straight to their action (`BUTTON_REPLIES` for the ones that lead to a reply). C12 fires on the second unclear message in a row.
- **Variants**: savings 0 → the scenario 2 lines (C1, C2, C3, C4, C8, C10, C10b, C12 buttons); `overdraft.eligible` false → every overdraft mention and button dropped (C3 normal included).
- **Checks on the way out**: every number in a reply is checked against `data.js` (plus the labelled example figures) before it's shown. A reply with any other number is blocked and replaced by C12 (script: "If a check fails: show the safe fallback (C12) and offer a person"). Also checked: credit never first, never when not eligible, at most 3 options.
- **Thinking lines** (decision 12): "Checking your balance…" before C1, C12, C13; "Checking pending payments…" as a second line before C1; none for the rest. 500 ms each.
- **"Then" actions**: C2 (typed) → Confirm; C5 (typed) → Pay another way screen with the alert offer; C6 → "Confirm with Face ID" → Face ID → card frozen; C7 → handover. Each after 1.2 s so the reply can be read.
- **"Was this helpful? Yes · No"** under every assistant reply (not under the opening greeting). A tap shows "Thanks, that helps us improve." and sets the reply's trace feedback to yes/no (shown in the trace in step 4).
- **Events logged**: chat_opened, intent (name, typed and button), helpful_yes / helpful_no, overdraft_viewed, handover_started (talk_to_us or person), card_frozen.
- **Logic trace data** is built with every reply now (Intent, Context, Guidance, Action, Escalation, Checks, Feedback); step 4 shows it in the demo panel. Fraud: "fraud → person, AI skipped"; second unclear: "unsure twice → offer a person"; C1 matches the build spec example word for word.
- **Handover** (screen 9) finished: the script line, the safe options that still work (Move only if there are savings and no move yet; Pay another way), and **What the person receives**, built from what happened: reason, amount, merchant, time, what Ama was shown (e.g. "Push → Decline screen → Chat"), the chat so far, what was tried (from the event log), and one line of what she wants (her last message).
- **Card frozen** (screen 10): the C6 after-freeze line word for word (first sentence as the heading), a lock icon, Talk to us. Reached by C6 → Face ID.
- **Settings > Assistant** (screen 11): a Settings button on the decline screen header. Assistant On/Off switch (off: no "Ask a question", no AI line, chat closes, every fix still works), Alerts App / SMS, and "What the assistant can see". Talk to us at the bottom.
- **Back** from Talk to us and Settings now uses a back stack, so Settings → Talk to us → Back → Back returns to where she started.

**Fix found in testing (27 Nov):** after a move, Done → Talk to us → Pay another way → Back led back to the decline screen, and the chat then explained the decline with the after-move balance ("You have €73.20… That leaves €43.20"). Now (1) once a move has gone through and isn't undone, nothing leads back to the decline screen (Back goes to Done; only Undo returns to it), and (2) the decline screen and the chat always use the balances at the moment of the decline. Covered by 4 new checks in `scripts/e2e-chat.cjs` (58/58).

**UI words that aren't in the script** (all in `ui` in `copy.js`): "Close", "Send", "Type a message" (input label and placeholder), "Settings" (header button and screen heading), "Pending" (on the pending payment card), "Overdraft limit", "Interest", "Example cost" and the "Example" tag (overdraft details), "Card frozen" (lock icon label), the handover labels ("What the person receives" is from the script; "Reason", "Amount", "Merchant", "Time", "What Ama was shown", "The chat so far", "What was tried", "What she wants" follow the script's list), and "Nothing yet". C6's button reuses "Confirm with Face ID". Screen names in "What Ama was shown" (Push, Decline screen, Chat, Confirm, Face ID, Done, Pay another way, Card frozen, Settings).

**Small calls (calmest, simplest option):**
- Buttons that lead to a reply show her choice as a message bubble first, like typed text.
- "Show the pending payment" shows a small card (Netflix · €30 · Pending) from the data; "Overdraft details" shows limit, rate and the example cost from the data (only when eligible). The accordion motion comes in step 6.
- "Something else" counts as the first unclear message, so an unclear message typed right after it gets C12.
- When a reply has no buttons of its own (C2, C5, C7, C9, C10), the previous quick replies stay, so buttons are always visible.
- "Fix it now" (C11) goes straight to Confirm; with no savings it gives the scenario 2 C2 line instead.
- Word lists: French (pourquoi, argent, carte, compte, bonjour, merci, refusé(e), paiement, payer, aidez, c'est, je, ne, pas, mon, ma); Spanish/Portuguese (por qué, porque, dinero, tarjeta, cuenta, hola, gracias, pago, ayuda, porquê, dinheiro, cartão, conta, olá, obrigado/a, pagamento, não); swearing (damn, shit, fuck, fucking, bloody, crap, wtf); plus non-Latin letters.
- "freeze my card" and "I'm so frustrated" used to fall to C11 (unclear). Decision 27 added "freeze" and "lost my card" to fraud, and "frustrated", "annoyed", "angry", "upset" to distress.

**Tests**
- `npm run test:chat`: 71/71 (after decision 27). Every intent by typed trigger, the near-misses, all variants, credit rules, thinking lines, the trace, and the number check (46 numbers across all replies × 4 data variants, all from data.js or the labelled examples; a reply saying €99.99 is blocked and becomes C12).
- `scripts/e2e-chat.cjs` (Chromium): 62/62 (54, + 4 for the fix below, + 4 for C6's three buttons). All 12 intents typed in the real chat, the 4 near-misses, C11 then C12, thinking lines, feedback both ways, pending card, overdraft details, C2 → Confirm, C5 → Pay another way, C6 → Face ID → card frozen, C7 → handover with what the person receives, Talk to us from the sheet, card frozen and Settings, Escape closes, Settings on/off and App/SMS, assistant off still fixes with buttons, every number shown is in data.js, all chat controls at least 48 × 48, no requests outside localhost, no console errors.
- `scripts/e2e-happy-path.cjs`: still 34/34.

**Every intent, typed (from `npm run test:chat -- --table`)**

| Typed | Result | Expected |
| --- | --- | --- |
| I didn't make this payment | fraud → C6 | fraud → C6 |
| that was not me | fraud → C6 | fraud → C6 |
| my card was stolen | fraud → C6 | fraud → C6 |
| I think I was hacked | fraud → C6 | fraud → C6 |
| this is fraud | fraud → C6 | fraud → C6 |
| freeze my card | fraud → C6 | fraud → C6 |
| I lost my card | fraud → C6 | fraud → C6 |
| can I talk to a person | person → C7 | person → C7 |
| human please | person → C7 | person → C7 |
| get me an agent | person → C7 | person → C7 |
| can you call me | person → C7 | person → C7 |
| I want to talk to someone | person → C7 | person → C7 |
| this is so embarrassing | distress → C8 | distress → C8 |
| ridiculous | distress → C8 | distress → C8 |
| what the hell!!! | distress → C8 | distress → C8 |
| I'm so stressed | distress → C8 | distress → C8 |
| damn it | distress → C8 | distress → C8 |
| I'm so frustrated | distress → C8 | distress → C8 |
| I am annoyed | distress → C8 | distress → C8 |
| this makes me angry | distress → C8 | distress → C8 |
| I'm upset | distress → C8 | distress → C8 |
| Why? I have money! | why → C1 | why → C1 |
| why | why → C1 | why → C1 |
| I have money | why → C1 | why → C1 |
| there's enough in there | why → C1 | why → C1 |
| what is my balance | why → C1 | why → C1 |
| will this cost me? | cost → C3 | cost → C3 |
| is it free | cost → C3 | cost → C3 |
| any fee? | cost → C3 | cost → C3 |
| will you charge me | cost → C3 | cost → C3 |
| interest? | cost → C3 | cost → C3 |
| just let it through | override → C4 | override → C4 |
| approve it | override → C4 | override → C4 |
| pay it anyway | override → C4 | override → C4 |
| just pay | override → C4 | override → C4 |
| fix it | fix → C2 | fix → C2 |
| sort it | fix → C2 | fix → C2 |
| move money | fix → C2 | fix → C2 |
| transfer from savings | fix → C2 | fix → C2 |
| I'll use another card | otherWay → C5 | otherWay → C5 |
| I have cash | otherWay → C5 | otherWay → C5 |
| I'll pay the other way | otherWay → C5 | otherWay → C5 |
| what about my mortgage | offTopic → C9 | offTopic → C9 |
| can I get a loan | offTopic → C9 | offTopic → C9 |
| what rate do you offer | offTopic → C9 | offTopic → C9 |
| investment advice | offTopic → C9 | offTopic → C9 |
| pourquoi ma carte est refusée | otherLanguage → C10 | otherLanguage → C10 |
| ¿por qué no funciona mi tarjeta? | otherLanguage → C10b | otherLanguage → C10b |
| o meu cartão não funciona | otherLanguage → C10b | otherLanguage → C10b |
| почему отказ | otherLanguage → C10b | otherLanguage → C10b |
| hmm | unclear → C11 | unclear → C11 |
| "hmm", then "blah" | unclear → C11, then unclearAgain → C12 | C11 then C12 |
| freeze my card | fraud → C6 | fraud, not cost ("free" is inside "freeze") |
| I'm so frustrated | distress → C8 | distress, not off topic ("rate" is inside "frustrated") |
| I feel awful | unclear → C11 | not cost ("fee" is inside "feel") |
| remove the card | unclear → C11 | not fix ("move" is inside "remove") |
| recall that payment | unclear → C11 | not person ("call" is inside "recall") |
| separate accounts | unclear → C11 | not off topic ("rate" is inside "separate") |
| the agency sent me | unclear → C11 | not person ("agent" is inside "agency") |
| (all replies × 4 data variants) | 46 numbers checked | all from data.js or the labelled examples |
| (a reply saying €99.99) | blocked → C12, offer a person | never shown |

### Step 4: demo panel, scenarios, logic trace, Events tab (done)

- **Structure:** `src/App.jsx` is now the page (panel, trace column, keys, event log); `src/Prototype.jsx` is the phone. Each scenario remounts the phone, so every scenario starts clean. `src/scenarios.js` holds all 10 setups in one place.
- **Panel** (`src/components/DemoPanel.jsx`): on the right, hidden by default, **D** toggles it. Tabs **Scenarios / Errors / Events / Backup**. Keys **1–9 and 0** switch scenarios only while the panel is open, and never while typing (chat box or PIN pad). Switches: **Assistant** on/off (same switch as Settings > Assistant) and **Overdraft eligible**. **Demo PIN: 1234** shown in the panel only. Reset (0) also turns both switches back on.
- **Scenarios** (build spec section 7):
  1. Happy path (lock screen).
  2. Credit only: savings €0. Decline shows "€18.20 available. You need €24.40 more."; **Pay another way first** (primary), **Use your overdraft** with "Example cost: about €0.40 if repaid in 30 days" on the button (secondary, never pre-selected), Ask a question, Talk to us, "You don't have to use credit." Overdraft → its Confirm (amount, rate, example cost) → Face ID → "€25 from your overdraft. You can try your card again now." (no Undo). With eligible off: no overdraft anywhere, no credit line.
  3. Opens the chat and sends "Why? I have money!" automatically → C1.
  4. Opens the chat and sends "I didn't make this payment" → C6 with its three buttons.
  5. Sends "hmm" then "what does that mean" → C11, then C12.
  6. Transfer fails: Face ID → **E1** (Try again · Pay another way · Talk to us); Try again succeeds the second time.
  7. Face ID fails once → **PIN screen**; 3 wrong PINs → **E2** (Talk to us); 1234 completes the move.
  8. Reason not stated: **S3** decline (Try again · Pay another way · Talk to us; no chat, no guess). Try again → lock screen "Try your card at the till again."
  9. SMS-only: starts on the **SMS screen** with S2; the link opens the decline screen.
  0. Reset: lock screen, data, events and switches reset.
- **Logic trace** (`src/components/TraceColumn.jsx`, must-have): with the panel open, one card per assistant reply beside the phone, newest first and outlined: Intent, Context, Guidance, Action, Escalation, Checks, Feedback, read from the trace data each reply carries. Scenario 4: "Escalation: fraud → person, AI skipped". Second unclear: "unsure twice → offer a person". A blocked reply shows the **original failure** ("numbers match data ✗ (99.99) · … · reply blocked, fallback shown"), not the fallback's checks. Feedback shows "–", then "yes" or "no" after the tap. Hidden when the panel is closed. 15–16px text.
- **Events tab** (must-have): the live log from `events.js` (`useSyncExternalStore`), each event with seconds since the decline, and **Time to fix** and **Fixed** at the top. Reset (0) and every scenario clear it.
- E1, E2 (with the PIN screen) and E4 are built now because scenarios 6, 7 and 8 need them. E3 (offline) and E5 (data can't load) and their switches come in step 5.

**UI words that aren't in the script:** "Enter your PIN", "Delete" (PIN key label), "N of 4 digits entered" and "Face ID didn't recognise you" (screen reader only), "Amount" (overdraft confirm), "Clarium" as the SMS sender. The wrong-PIN line reuses the script's "The PIN didn't match." The overdraft confirm's heading reuses "Use your overdraft". The panel's own words are in `panel` in `copy.js` (presenter only, never on the phone).

**Small calls (calmest, simplest option):**
- Scenarios 3–5 start on the decline screen with the chat open (no lock screen first), so the panel can show them in one key press.
- Scenario 8 shows no "Ask a question": the reason isn't known, so there's nothing the assistant can explain from data.
- Face ID fails only on the first attempt in scenario 7; the PIN then decides. Digits typed on the keyboard go to the PIN pad, not to the scenario keys.
- Back from Pay another way now returns to wherever she came from (Talk to us included); after a move it still never reaches the decline screen.
- A test-only hook (dev builds only, `window.__clariumForceText`) lets the browser test force a wrong number into a reply to prove the block and the trace. It does nothing in the built prototype.

**Tested in Chromium at 1440 × 900** (`scripts/e2e-panel.cjs`, 74/74):
- Panel hidden by default; D opens and closes it (trace hides with it); 1–9 ignored while closed and while typing "5d" in the chat box; the PIN typed on the keyboard doesn't switch scenarios.
- All 10 scenarios as above, including E1 retry, E2 after three wrong PINs and the 1234 path, S3 → lock line, SMS link.
- Eligible switch off: overdraft gone from the decline screen and from the chat (C3 not-eligible). Assistant switch off: no Ask a question, no AI line, scenario 3 opens no chat, the fix still works.
- Trace: all seven rows on C1 with the build spec's values; Feedback "–" then "yes"; scenario 4 fraud escalation; scenario 5 two cards, newest first, "unsure twice"; a forced €99.99 reply is blocked, C12 shown, the trace shows the original ✗ (99.99), and €99.99 never reaches the phone.
- Events tab: Time to fix in seconds, Fixed yes; live update to Fixed no after Undo; Reset leaves only the new decline_shown.
- At 1440 × 900 with the panel open, the phone stays at least 85% size beside the trace and panel; trace text 15px or more. No requests outside localhost, no console errors.
- Also still passing: `e2e-chat.cjs` 63/63 (one check updated for the Back change), `e2e-happy-path.cjs` 34/34, `npm test` (copy 51/51 + 6 derived, events 11/11, chat 71/71).

### Step 5: errors E3 and E5, and the 27 Nov answers (done)

- **Decision 28 (answers to the step 4 calls):**
  - "Enter your PIN" and "Amount" kept; now in the script under **Screen labels** and in the copy check.
  - **C14** (scenario 8): "We can't see the exact reason for this one yet, so I won't guess. Here's what I can see: €18.20 is available in Current. You can try again, pay another way, or talk to someone." Buttons: Talk to a person · Pay another way. "Ask a question" is back on the S3 decline screen; any typed question (and the question buttons) get C14; fraud, person and distress words still win first. Trace: Intent = what she asked · Context "reason code missing · available €18.20" · Guidance "says it can't see the reason" · Action "none" · Escalation "reason unknown → offer a person".
  - **"No cost from us"** under "Pay another way" on every decline screen (normal, credit only, reason not stated, data can't load).
- **E3 offline:** switch in the panel's Errors tab. The banner ("You're offline. Your fix will still work when you're back online.") sits under the status bar on every screen; in-app screens move down to make room. Banner only: the move still goes through.
- **E5 data can't load:** switch in the Errors tab. The decline screen shows a skeleton (0.8 s, with Talk to us), then the title, then C13 inline with **Move money** · Pay another way (No cost from us) · Ask a question · Talk to us. No balance, no "you need" figure: the only number is the payment amount, which came with the decline. Move money → Confirm without "You need", the amount starts at **€45** (the €42.60 payment rounded up to €5, a known figure, not a guess about her balance) and steps by €5 from €5. Done shows "€X moved…" without the "Available in Current" line (unknown). In the chat, any question gets C13 after "Checking your balance…"; fraud, person and distress still win first.
- **Every error is logged:** new event `error_shown` with its code (E1–E5), added to build spec 7b and `events.js`.
- **Talk to us from every screen:** checked on 20 screens, including every error (E1, E2, E3 banner, E4, E5 skeleton and decline), the PIN screen, the overdraft confirm and card frozen. Lock screen: the push is the route in; SMS: the number in the message (decision 17).
- **From your screenshot:** "Overdraft details" now leaves the quick replies once its card is shown (it used to add a second, identical card), and the "Example" tag next to "Example cost" is gone (it said the same thing twice).

**Small calls (decision 29, calmest, simplest option):**
- C14 gets the "Checking your balance…" thinking line, since it reads the available balance.
- When the reason or the balance is unknown (scenario 8, E5), a distress message gets the no-savings C8 ("You can pay another way, or I can connect you to someone right now."), so the assistant never suggests moving €25 when it can't back that with data.
- E5's Confirm starts at the payment amount rounded up to €5, as above.

**Tests**
- `scripts/e2e-errors.cjs` (new, Chromium 1440 × 900): 37/37. Cost label on all decline screens; scenario 8 C14 typed and by button, its trace, C14 → person, fraud still first; E3 banner on lock, decline, confirm and Done, the fix goes through, banner off; E5 skeleton (busy, Talk to us visible), then title and C13, only €42.60 on screen, chat C13 after its thinking line, Confirm from €45 with no "You need", stepper, Done without Available; error_shown for E1–E5; Talk to us from 20 screens; no requests outside localhost, no console errors.
- `npm test`: copy 55/55 word for word + 6 derived, events 11/11, chat 75/75 (4 new tests for C14 and C13).
- Still passing: `e2e-happy-path.cjs` 34/34, `e2e-chat.cjs` 63/63, `e2e-panel.cjs` 74/74 (button checks updated for "No cost from us"; scenario 8 now expects Ask a question).

### Deck frames, first 8 (build spec 9e, static: before motion)

- `npm run frames` (with `npm run dev` running) makes them: `scripts/frames/capture.cjs` drives the prototype with Playwright and captures each state at 2x (390 × 844, device scale 2); `scripts/frames/build.py` (Pillow) builds the SVGs, the PNG fallbacks and `frames/index.html`.
- **Made:** `04-moment`, `07a-decline`, `07b-confirm`, `07c-done`, `08a-credit-only`, `08b-have-money`, `08c-fraud`, `11-settings`, each with `frames/png/<name>.png` (end state, 2x, rounded corners).
- **Each SVG:** viewBox 0 0 390 844; captures embedded as base64 PNG (quantised to 256 colours, text stays crisp); CSS keyframes inside the SVG; rounded screen corners (radius 40), no device frame; no external fonts, images or scripts (checked: 0 external references, 0 scripts). Calm fades and small rises (no bounce), each change 300 ms, the end state held 1.5 s or more, loops of 4–5.5 s. With reduced motion, the end state only (every layer rests in its end state when not animating).
- **Sizes:** 51–225 KB each (limit 1 MB). The largest is 08b (three full chat states).
- **What moves:** 04 the push rises in · 07a title, then the numbers, then the options · 07b confirm, a tap on "Confirm with Face ID", the scan, the tick · 07c the tick, then "Available in Current" €18.20 → €43.20 · 08a title, numbers, options (Pay another way first), "You don't have to use credit." · 08b "Checking your balance…", "Checking pending payments…", C1 · 08c C6, a tap on "Freeze with Face ID", the scan, card frozen with the card icon, then card → lock · 11 the switch goes Off → On, then "What the assistant can see" appears.
- **Checked:** `frames/index.html` opened as a file in Chromium: all 8 load in `<img>` tags, start states at 0.3 s and end states at 3.2 s; reduced motion shows the end state (checked on the SVG opened directly; the headless browser doesn't pass the setting into `<img>` SVGs, and without animation every frame rests on its end state anyway).
- **Backup frames:** made after F and G were built (see "Deck frames: all 14" below).
- **Redo after step 6:** run `npm run frames` again once motion is in, so the frames match the demo.

### Steps 7: backup moments F and G (done, 27 Nov, ahead of step 6 at the user's request)

- **Keys F and G** (panel open, not typing) or the panel's **Backup** tab. The Scenarios tab lists only 1–9 and 0.
- **F, suspected fraud block** (`src/screens/BackupScreens.jsx`):
  1. Push and screen: heading "Was this you?", the line "We paused this €42.60 payment at Lidl to check it's you.", **Yes / No** side by side, same style (neither pre-selected). No detail on why it was paused.
  2. Yes → Face ID → "Thanks." / "We're checking it now and will let you know shortly." The risk rules decide, not the AI: after 2.5 s (demo), "You can try your card again now." appears.
  3. No → "We've frozen your card to protect you." / "Our fraud team has the details. Your new card is on its way." / "If you need us now, call 0800 000 000." Logs card_frozen.
- **G, delegated recovery:**
  1. Set the rule once: "Next time you're short at a till, should we top up from Savings automatically?", "Choose a limit:" €25 / €50 / €100, "You can change or turn this off any time.", the three limits, **Confirm with Face ID** · Not now. (G starts here, as if after a successful fix, so it logs no decline.)
  2. It acts: lock screen notification "We moved €25 from Savings so your €42.60 Lidl payment went through." → screen with **Undo** · **Change your rule**. Undo → "Move undone. €25 is back in Savings." The move is the suggested €25, within whatever limit she chose.
  3. Settings › Automatic top-ups: switch (On/Off), the rule, the limit, the three limits, and every automatic move ("Sat 11:42 · Lidl €42.60 · €25 from Savings").
  - Not now: no rule, nothing moves, no notification.
- **Talk to us** on every F and G screen (the lock screens use the push, decision 17).
- **New labels** (script: Screen labels, and the copy check): "If you need us now, call 0800 000 000." (reused from C6), "Never over your limit. Never from credit. Never twice in a day without asking." (spec 9b's limits as one line), "Automatic top-ups", "Limit", "Automatic moves". The rule offer's three parts are cut from the script line, so the words stay exact.
- **Decision 30:** F and G built now (the user asked), before step 6. The AI chat isn't added to F or G: spec 9b only allows it to explain the steps, and nothing in the demo needs that.
- **Tests:** `scripts/e2e-backup.cjs` 29/29 (keys F/G only with the panel open, Backup tab, F Yes and No paths with the release, G limit choice, Face ID, notification, Undo, Change your rule, the rules screen and switch, Not now, Talk to us on all six screens, no requests outside localhost, no console errors). All other suites still pass: happy path 34/34, chat 63/63, panel 74/74, errors 37/37, `npm test` (copy 62/62 + 6 derived, events 11/11, chat 75/75).

### Deck frames: all 14 (static, before motion)

- The 6 backup frames are made from the F and G screens by the same `npm run frames`: `b1a-was-this-you` (push rises, tap, "Was this you?"), `b1b-checking` (tap Yes, Face ID, "Thanks…", then the release line), `b1c-frozen` (tap No, card frozen, card → lock), `b2a-set-rule` (€25 → tap €50, tap Confirm, Face ID tick), `b2b-we-moved` (notification rises, tap, "We moved €25…" with Undo), `b2c-your-rules` (Automatic top-ups, the automatic moves appear). 51–83 KB each; all 14 are 51–224 KB, with PNG fallbacks.
- `frames/index.html` shows all 14; checked: all 14 load in `<img>` tags, 0 external references, 0 scripts. (Chrome starts an SVG's animation when it comes on screen, so frames lower on the page run a little behind the top ones.)

### Visual polish (27 Nov, before motion)

**References.** The Mobbin screenshots mentioned in the brief didn't arrive in this session (nothing attached, none in the project folder), so the patterns below come from common mobile banking layouts rather than specific screens. Nothing was copied: Clarium's own colours, Inter, icons and copy throughout.

| Pattern | Where | Taken from |
| --- | --- | --- |
| Key figure right-aligned in a list card, payment on top, a total row in bold at the bottom | Decline money card | Common banking "transaction detail" / receipt breakdowns |
| Actions stacked at the bottom, primary first, in thumb reach above the home indicator | Every app screen | Common mobile checkout and confirm screens |
| Success as the hero: large tick, short headline, one supporting line, then a summary card | Done | Common "payment sent" screens |
| Quick replies in one horizontal scrolling row above the input | Chat | Common chat assistants |

**Decline money card** (all figures from data.js, always with cents so the column lines up):

| Row | Value |
| --- | --- |
| This payment (Lidl · Sat 11:42) | €42.60 |
| In Current | €48.20 |
| Held for Netflix (pending) | −€30.00 |
| Available | €18.20 |
| **Still needed** | **€24.40** |

- The card replaces the body sentence ("€18.20 available. €30 is held… You need €24.40 more…") on the normal and credit-only decline screens, so the same facts aren't said twice. The sentence stays in copy.js and the script. E4 (reason not stated) and E5 (data can't load) show only the payment row.
- **Layout:** `AppScreen` takes a `footer`: actions pinned to the bottom (8px gap, 32px above the home indicator), content scrolls above. Home indicator bar on every screen (white on dark screens).
- **Buttons:** see decision 32 (pills). One green primary per screen at most; Handover keeps Pay another way secondary next to Move; Done has no primary (Undo is secondary).
- **Type:** title 28/34 semibold; Done headline 40/48; body 17px; meta 15px #5B5B61 (6.4:1 on the background, 5.9:1 on the soft surface). Disabled text #6B6B70 (4.6:1).
- **Done:** 88px tick centred, "€25 moved." large, "You can try your card again now." under it, then the "Available in Current: €43.20" card, then the alert offer. Undo and Talk to us at the bottom. The script line is split at its first full stop; no wording changed.
- **Chat:** quick replies in one row that scrolls sideways (the last one peeks to show there's more); Send is a dashed outline with grey text when the box is empty, solid green when there's text.

**Before and after** (2x, `node scripts/shots.cjs <before|after>`):

| | Before | After |
| --- | --- | --- |
| Decline | ![](notes/screens/before-decline.png) | ![](notes/screens/after-decline.png) |
| Done | ![](notes/screens/before-done.png) | ![](notes/screens/after-done.png) |
| Chat | ![](notes/screens/before-chat.png) | ![](notes/screens/after-chat.png) |

- **Tests:** browser suites updated for the card, the captions and the split Done headline (text compared with spaces collapsed; buttons read with their caption). All pass: happy path, chat, panel, errors, backup; `npm test` (copy 63/63 + 6 derived, events 11/11, chat 75/75).

### Step 6: motion (27 Nov)

All motion comes from the transitions.dev skill (free transitions only). The snippets are pasted verbatim into `src/transitions.css` (with `_root.css`); our tuning is in `src/motion.css`, through the snippets' own variables, plus layout glue. Small React wrappers in `src/components/Motion.jsx` follow each snippet's own orchestration (classes, forced reflow, timings read from the CSS variables).

| Moment (build spec 2b) | Transition | Where | Our tuning |
| --- | --- | --- | --- |
| Push arrives | Toast | `LockScreen` (S1, F and G pushes) | open 300ms |
| Screen to screen | Page side-by-side | `PageStage` around every screen; Back and Undo slide the other way | as shipped, 250ms, 8px |
| Decline title, then the numbers | Texts reveal | Decline: title, then the money card 120ms later | 300ms, stagger 120ms |
| E5 data can't load | Skeleton loader and reveal | Decline (E5): one 800ms pulse, then reveal | reveal 300ms |
| Confirm button after Face ID | Text states swap | "Confirm with Face ID" → "Moving…" → "€25 moved" → Done | as shipped, 150ms |
| Available in Current €18.20 → €43.20 | Number subtle change | Done card | 300ms |
| Stepper amount | Number pop-in | Confirm | 300ms, **no lift, no overshoot** (no bounce on money) |
| Face ID success, Done | Success check | Face ID card, Done tick | all 300ms, rotate 20°, no bob overshoot; dash length 36 for our tick |
| Chat sheet | Panel reveal | Ask a question (and close) | open 300ms, close 250ms |
| Assistant reading her data | Thinking states | "Checking your balance…" → "Checking pending payments…" | our colours (4.5:1) |
| Assistant reply | Streaming text | Every assistant reply | 25ms a word, 250ms fade |
| Pending payment, overdraft details | Accordion | The cards the assistant shows open in place | as shipped, 250ms |
| Card frozen | Icon swap (card → lock) | Card frozen (C6 and F) | as shipped, 250ms |
| Offline banner (E3) | Banner stacking | E3 | open 300ms, 16px rise |
| Settings switches | Toggle | Assistant on/off, Automatic top-ups | 250ms, **no overshoot** |
| Demo panel tabs | Tabs sliding | Scenarios / Errors / Events / Backup | our colours |
| Wrong PIN | Error state shake | PIN dots only (the only shake) | as shipped, 280ms |

- **Not used:** Tooltip (the app has no tooltips or example-label hints to open), and every Pro transition.
- **Static snapshot for page slides:** `PageStage` keeps the last frame of the outgoing screen as plain HTML (ids stripped, `inert`, `aria-hidden`) and slides it out while the new screen slides in, then removes it. Nothing on the snapshot can run, so Face ID never scans twice.
- **Face ID as an overlay:** a dark card that rises in like a toast over the screen that asked for it (Confirm, overdraft confirm, the chat's Freeze, F's Yes, G's rule, E1's Try again). The screen underneath is `inert`. Its Talk to us sits under the card. On Confirm, after Face ID the button reads "Moving…" then "€25 moved" (about 0.55 s each, so each can be read) before Done; if the transfer fails (scenario 6), "Moving…" goes straight to E1, never "moved".
- **Reduced motion:** every slide, rise, blur and scale becomes a 200ms opacity fade (`@media (prefers-reduced-motion: reduce)` in `motion.css`, on top of each snippet's own guard). Number swaps, the shake and the toggle are instant. The thinking shimmer is off.
- **Durations:** nothing runs longer than 300ms except the skeleton's single 800ms pulse (it is the loading time itself, not a transition) and the thinking shimmer loop (ambient, while she waits).
- **Tests:** the browser suites wait for a page slide to finish before reading the screen (the outgoing snapshot is on screen for 250ms), and for the sheet to slide down after Escape. All pass: happy path 34/34 (**4.7 s** push to Done with human pauses, under 30 s), chat 63/63, panel 74/74, errors 37/37, backup 29/29; `npm test` (copy 64/64 + 6 derived, events 11/11, chat 75/75).
- **Bug found and fixed:** the demo keys were ignored for a moment after leaving the PIN screen (the outgoing snapshot of the PIN pad counted as "typing"); the check now looks only at the live page.
- **Yes / No spacing (user ask):** F's Yes and No sit side by side again, equal, with the usual 8px gap (moving them into the footer had stacked them with no gap).
- **Card frozen hierarchy (user ask):** both card-frozen screens (C6 and F "No") now lead with the icon (card → lock), centred, then the title, then the details, like Done.
- **Chat chips smaller (user ask):** the pills are drawn 36px tall with 15px text; each keeps a 48px tap area.

### Deck frames with the new look and motion (27 Nov)

- `npm run frames` remade all 14 from the polished, animated prototype. Captures wait for each page slide and reveal to finish. The 07b frame now shows Confirm → tap → Face ID overlay → tick → "Moving…" → "€25 moved". For the capture only, the text swap runs at 300ms and the tick is drawn at once, because these states pass faster than a 2x screenshot. "€25 moved" is written into the button, as its real next label, and only the button is taken.
- **Size:** screenshots embedded as WebP at 560px wide (full phone width); each SVG is under 120 KB. Slide 8's three frames (08a, 08b, 08c) are capped at 78 KB each, with 08b embedding only the parts that change, so slide 8 is about 202 KB in all (limit 240 KB).

| Frame | KB | Loop |
| --- | --- | --- |
| 04-moment | 20 | 4.0 s |
| 07a-decline | 45 | 4.0 s |
| 07b-confirm | 81 | 5.5 s |
| 07c-done | 36 | 4.0 s |
| 08a-credit-only | 50 | 4.0 s |
| 08b-have-money | 74 | 4.5 s |
| 08c-fraud | 73 | 5.5 s |
| 11-settings | 33 | 4.0 s |
| b1a-was-this-you | 35 | 4.0 s |
| b1b-checking | 46 | 5.5 s |
| b1c-frozen | 41 | 4.0 s |
| b2a-set-rule | 59 | 4.5 s |
| b2b-we-moved | 41 | 4.0 s |
| b2c-your-rules | 35 | 4.0 s |

- **Checked in `frames/index.html`:** all 14 load in `<img>` tags, with no requests outside the file and no scripts. 07b was checked at 1.6 s (scan), 2.9 s ("Moving…") and 4.0 s ("€25 moved").

## Final check (prompt 9), 27 Nov

Run on the latest build (logo, logo blue, wallpaper, heads-up switch). Tools added for it: `scripts/audit.cjs` + `scripts/audit-check.mjs` (every line on the phone, from all five browser suites), `scripts/e2e-contrast.cjs` + `scripts/lock-contrast.py`, `scripts/e2e-offline.cjs`, `scripts/frames/check.cjs` (now part of `npm run frames`).

| Check | Result |
| --- | --- |
| Browser suites | happy path 36/36 · chat 63/63 · panel 74/74 · errors 37/37 · backup 29/29 |
| `npm test` | copy: 177/177 strings in copy.js in the script, 64/64 lines word for word, 6/6 derived lines · events 11/11 · chat rules 75/75 |
| Every line on the phone vs the script | 191 different lines seen across the five suites (after decisions 41–42): most word for word in the script, 21 screen chrome (clock, word mark, PIN keys…), the rest Ama's own typed messages, the handover card (built from script lines, screen names and event names), data values, or the amount she chose (and Savings after it). **0 unexplained.** |
| Every number on every screen vs data.js | **0** numbers that aren't in data.js, a fixed example figure (EXAMPLES in copy.js) or derived by a stated rule (stepper steps, Available after the move, G limits). |
| Contrast | 196 text/colour pairs on 21 screen states: lowest **5.86:1**; white on the logo blue 5.9:1. Softened wallpaper, from pixels: clock 5.01:1, date 7.01:1, status bar 7.17:1 against the brightest 1% behind them. |
| Wi-Fi off | Network cut to everything but localhost from the start and the browser offline after load: happy path, chat (C1), scenario 2, F, G and 0 all work; Inter loads from the app; no request leaves localhost. The single-file build (`artifact/clarium.html`) works opened from disk, offline. 10/10. |
| Shared window, 1440 × 900, 100% zoom | Phone at full size (scale 1), demo panel and trace column beside it, no scrolling, every text 14 px or larger. |
| Deck frames | 14/14: end state by default, animation only under `prefers-reduced-motion: no-preference`; with reduced motion each matches its end state in an `<img>` and on its own (mean difference under 2.7/255); each under 65 KB as a data URI; slide 8 179.8 KB; all load in `frames/index.html`. |

## Done checklist (build spec section 9)

- [x] All 6 happy-path screens click through in under 30 seconds. **Proof:** e2e-happy-path: 4.8 s from push tap to Done, with human pauses.
- [x] All numbers match the data object and add up. **Proof:** `checkNumbers` adds up (€48.20 − €30 = €18.20; €42.60 − €18.20 = €24.40; €25 ≥ €24.40); the audit found 0 numbers on any screen that don't come from data.js.
- [x] Every scenario 1 to 9 works from the demo panel, and 0 resets. **Proof:** e2e-panel 74/74 runs each of 1–9 and 0; e2e-backup runs F and G.
- [x] Chat buttons always visible; typing is optional. **Proof:** quick replies pinned above the text box in one scrolling row; e2e-chat 63/63 drives every reply by buttons.
- [x] The AI never invents a number or a reason. **Proof:** every reply's numbers are checked against data.js before it shows (a wrong one is blocked, tested); test-chat 75/75; the audit's 0 stray numbers include every chat reply.
- [x] No credit option is ever pre-selected or shown first. **Proof:** scenario 2: "Pay another way (no cost from us)" is first and primary, the overdraft second with its cost; e2e-panel checks the order.
- [x] The overdraft only shows when eligible is true, and every option shows its cost before she taps. **Proof:** e2e-panel "Eligible off" drops it from the screen and the chat; costs: "(free)", "(no cost from us)" and the overdraft's example cost under its button.
- [x] "Talk to us" is reachable from every screen. **Proof:** e2e-errors checks 20 screens, e2e-backup the 6 F/G screens, e2e-happy-path the Face ID overlay.
- [x] Assistant off still lets Ama fix it with buttons. **Proof:** e2e-chat and e2e-panel switch it off and reach "€25 moved."
- [x] Readable over Teams at 100% zoom; demo panel hidden by default (D key). **Proof:** 1440 × 900 at 100%: phone at full size, no scrolling, nothing under 14 px; panel hidden until D (e2e-panel).
- [x] The Events tab logs every event in section 7b, with seconds since the decline, and shows time to fix. **Proof:** test-events 11/11; e2e-panel reads the live log and Time to fix.
- [x] Every assistant reply has "Was this helpful? Yes · No", and the tap shows in the logic trace. **Proof:** e2e-chat and e2e-panel (trace Feedback "–" → "yes").
- [x] With the demo panel open, every assistant reply shows its logic trace (intent, context, guidance, action, escalation, checks). **Proof:** e2e-panel checks each row, including the fraud and blocked-reply cases.
- [x] Motion matches section 2b, nothing over 300ms, and reduced-motion mode turns it all into fades. **Proof:** 17 free transitions placed as in 2b (table under Step 6); every change 300 ms or less; reduced motion: 200 ms fades.
- [x] Runs offline from localhost. **Proof:** `scripts/e2e-offline.cjs` 10/10 (above).
- [x] All 14 deck frames in frames/ (section 9e), each under 1 MB, looping, with a PNG fallback and frames/index.html. **Proof:** `scripts/frames/check.cjs` 45/45; each under 65 KB as a data URI; PNG fallbacks in frames/png/.
