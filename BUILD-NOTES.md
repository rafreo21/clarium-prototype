# Build notes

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
| 18 | Demo panel | Tabs: Scenarios / Errors / Backup. Keys 1–9 and 0 only work while the panel is open, and are ignored while typing. |
| 19 | Modal | Not used. |
| 20 | Logic trace (new, step 4) | With the demo panel open, each assistant reply shows a card beside the phone: Intent, Context, Guidance, Action, Escalation, Checks. Read straight from the chat rules and `data.js`. Hidden when the panel is closed. Added to build spec section 7 and the done checklist. |
| 21 | "Was this helpful?" (new, step 3) | Under every assistant reply: "Was this helpful? Yes · No" as small text buttons, no emoji. After a tap: "Thanks, that helps us improve." The logic trace adds "Feedback: yes" or "Feedback: no". Added to build spec sections 6, 7 and 9, and the script. |
| 22 | C6 after-freeze line (docs sync) | Already done under decision 4: "Your card is frozen. Our fraud team has the details and will contact you within 2 hours. A new card is on its way. If you need us now, call 0800 000 000." |

### Small calls made while writing these up (calmest, simplest option)

- Not-eligible versions of the credit-only lines are the user's lines with the overdraft parts removed, word for word otherwise. They're written out in the script so nothing is improvised at runtime.
- When `eligible` is false in scenario 2, the decline screen line "You don't have to use credit." is also dropped (there's no credit on screen to refer to).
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
- `npm run check:copy`: renders all 54 copy lines with the data and confirms each appears word for word in the script. Result: 56/56 (incl. the "Was this helpful?" lines added later), numbers add up.

**Checked in Chromium:** frame measures exactly 390 × 844, Inter loaded, body 17px, zero requests to anything but localhost, no console errors.

## Done checklist (build spec section 9)

- [ ] All 6 happy-path screens click through in under 30 seconds.
- [ ] All numbers match the data object and add up. (Data and copy checked in step 1; screens still to check.)
- [ ] Every scenario 1 to 9 works from the demo panel, and 0 resets.
- [ ] Chat buttons always visible; typing is optional.
- [ ] The AI never invents a number or a reason.
- [ ] No credit option is ever pre-selected or shown first.
- [ ] The overdraft only shows when eligible is true, and every option shows its cost before she taps.
- [ ] "Talk to us" is reachable from every screen.
- [ ] Assistant off still lets Ama fix it with buttons.
- [ ] Readable over Teams at 100% zoom; demo panel hidden by default (D key).
- [ ] Logic trace shows for every assistant reply when the panel is open, matches what the rules did, and is hidden when the panel is closed.
- [ ] "Was this helpful? Yes · No" sits under every assistant reply; a tap shows "Thanks, that helps us improve." and adds "Feedback: yes" or "Feedback: no" to the logic trace.
- [ ] Motion matches section 2b, nothing over 300ms, and reduced-motion mode turns it all into fades.
- [ ] Runs offline from localhost.
