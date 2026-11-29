# Clarium Prototype: Build Spec for Claude Code

Hand this whole doc to Claude Code. It builds one key moment for the Visa case: **Ama's card is declined at a Lidl till because there isn't enough money in her current account.** The words the AI says live in the companion doc, **02-conversation-script.md**. The why behind it is in **00-project-brief.md**.

**Time budget: about 2 hours.** Thinking over polish (the brief says so). Clean and clear beats pretty.

## 1. What we're building

- A clickable phone prototype of Clarium Bank's app, showing the moment after a card decline.
- The AI is **simulated**: scripted replies chosen by simple rules. No real AI, no network calls. The brief allows this.
- It must show **how the experience responds to different inputs, not only the happy path**. That's why there is a hidden demo panel to switch scenarios live.
- Presented over Microsoft Teams screen-share, so it must run locally and be readable when shared.

## 2. Tech

- React + Vite, single page. No backend. All data is a local JSON object.
- Phone frame 390 x 844 in the centre of the screen. Grey page around it.
- Demo panel on the right, hidden by default, toggled with the **D** key (so it doesn't show when presenting unless you want it).
- One plain colour theme. System font. Body 17px, buttons at least 48px tall.
- Bank name: **Clarium**. The word mark with Clarium's own logo (`src/assets/clarium-logo.png`: a white "C" on the logo blue): 24 px with rounded corners next to the word mark in the app header, as the app icon on the push, the SMS and the F/G notifications, and as the favicon. Accent: the logo blue #3349FF. Don't imitate any real bank's branding.
- Accessible: real buttons, labels on icons, contrast at least 4.5:1, works with keyboard.

## 2b. Motion: transitions.dev

All motion comes from [transitions.dev](https://transitions.dev/library.html), using its React versions. Install the skill first, in the project folder:

```
npx skills add Jakubantalik/transitions.dev
```

Use **free transitions only**. Pro ones (confetti, spinner-to-check, modal) need a paid plan and aren't needed.

**Which transition goes where**

| Moment | Transition | Why |
| --- | --- | --- |
| Lock screen push arrives | Toast open/close | Rises in calmly, no jump |
| Push → decline screen, screen to screen | Page side-by-side | Clear forward and back |
| Decline screen title and reason | Texts reveal | The reason lands first, the numbers after |
| Reason loading (and E5 data can't load) | Skeleton loader and reveal | Honest: shows it's checking, never a fake answer |
| "Move €25" → "Moving…" → "€25 moved" | Text states swap | The button tells her what's happening |
| Available in Current updates after the move (€18.20 → €43.20), shown on Done | Number subtle change | She sees the money arrive |
| Amount stepper on Confirm | Number pop-in | Each tap is visible |
| Face ID success, and Done | Success check | Calm confirmation |
| Chat sheet opens (Ask a question) | Panel reveal | Slides up over the decline screen |
| Assistant is looking at her data | Thinking states ("Checking your balance…", "Checking pending payments…") | Shows what it reads, which builds trust |
| Assistant reply | Streaming text | Feels like a reply, not a wall of text |
| "Overdraft details" and cost breakdown | Accordion | Cost is one tap away, never hidden |
| Card frozen (fraud) | Icon swap (card → lock) | The state change is obvious |
| Offline banner (E3), example labels | Banner stacking, Tooltip open/close | Light, out of the way |
| Settings › Assistant on/off | Toggle | Clear on and off |
| Demo panel scenario tabs | Tabs sliding | For the presenter, not Ama |
| Wrong PIN in the Face ID fallback | Error state shake | The only shake, and only on the PIN field |

**Motion rules (this is a stressful moment at a till)**

- Calm, not celebratory. No confetti, no like-button bursts, no bounce on money.
- Nothing over about 300ms, and motion never delays the fix. The happy path still clicks through in under 30 seconds.
- No shake on the decline itself. A shake says "you did something wrong", and the copy rule is no blame.
- Respect `prefers-reduced-motion`: swap every transition for a simple fade.
- One thing moves at a time, so her eye goes to the reason, then the fix.

## 3. Fake data (one place, easy to change)

```json
{
  "customer": { "name": "Ama", "language": "en" },
  "payment": { "merchant": "Lidl", "amount": 42.60, "time": "Sat 11:42", "channel": "in-store" },
  "current": { "balance": 48.20, "pending": [ { "merchant": "Netflix", "amount": 30.00 } ], "available": 18.20 },
  "savings": { "balance": 620.00 },
  "overdraft": { "eligible": true, "limit": 500, "rate_text": "19.9% a year", "cost_example": "about €0.40 if repaid in 30 days" },
  "needed": 24.40,
  "suggested_move": 25.00,
  "settings": { "assistant_on": true, "alerts": "push" }
}
```

The numbers must add up: €48.20 minus €30 pending = €18.20 available. €42.60 minus €18.20 = €24.40 needed. Suggest €25. The overdraft cost is a made-up example (€24.40 at 19.9% for 30 days is about €0.40): label it "example" in the UI. If eligible is false, the overdraft option doesn't appear at all.

## 4. Screens, happy path (6)

1. **Lock screen push.** Copy: script S1. Tap opens screen 2. (If the scenario is SMS-only, show screen 7 instead.)
2. **Decline screen.** Title: the reason in plain words. Shows available balance, the pending Netflix payment, and how much is needed. Options, cheapest first: **Move €25 from Savings (free)** (primary), Ask a question, Talk to us (Pay another way only with the assistant off; see 9d). Small line: "Clarium Assistant (AI) can help. You can turn it off in Settings."
3. **Confirm.** "Move €25 from Savings to Current?" Amount editable (stepper or field), shows "You need €24.40". "Free. Instant." Button: Confirm with Face ID.
4. **Face ID.** Simulated scan, about 1 second, then success.
5. **Done.** Big and clear: "€25 moved. You can try your card again now." The bank can't finish the purchase; Ama has to retry. Secondary: Undo (within 10 minutes, an assumption we'd check).
6. **After the win (optional).** "Want a heads-up when your balance gets low?" Yes / Not now. Asked once, only after success.

## 5. Extra screens

7. **SMS-only.** A phone SMS view with script S2 (reason, available balance, open the app or a number to call; no link, because scam texts copy links). "Open Clarium" under the message opens the decline screen.
8. **Chat (Ask a question).** Bottom sheet over the decline screen. Quick-reply buttons always visible, plus a text box. The customer never has to type.
9. **Handover.** "Connecting you to our team" with what they'll see, expected wait, and the safe options that still work.
10. **Card frozen.** For "I didn't make this": freeze confirmed, fraud team contacted, replacement card.
11. **Settings > Assistant.** Turn the AI on or off, choose push or SMS, "What the assistant can see".

## 6. Chat rules (how the simulated AI picks a reply)

Buttons go straight to their action. Only typed text is matched: lower-cased, on whole words and phrases (so "freeze" doesn't match "free"), to one intent. Checked in this order, first match wins:

| Order | Intent | Trigger words or button | Reply (script) | Then |
| --- | --- | --- | --- | --- |
| 1 | Fraud | "didn't make", "not me", "stolen", "hacked", "fraud", "freeze", "lost my card" | C6 | Three buttons: Freeze with Face ID → screen 10; Talk to a person → screen 9; It was me after all → back to the decline screen, nothing frozen |
| 2 | Wants a person | "person", "human", "agent", "call", "talk to" | C7 | Handover, screen 9 |
| 3 | Distress | "embarrass", "ridiculous", swearing, "!!!", "stressed", "frustrated", "annoyed", "angry", "upset" | C8 | Offer person + fix |
| 4 | Why | "why", "have money", "enough", "balance" | C1 | Show pending item + Move button |
| 5 | Cost | "cost", "free", "fee", "charge", "interest" | C3 | Options with costs |
| 6 | Override | "let it through", "approve", "anyway", "just pay" | C4 | Move button |
| 7 | Fix | "fix", "sort", "move", "transfer" | C2 | Go to screen 3 |
| 8 | Other way | "another card", "cash", "other way" | C5 | Close, alert offer later |
| 9 | Off topic | "mortgage", "loan", "rate", "investment" | C9 | Link out |
| 9b | Thanks (decision 57) | "thanks", "thank you", "thx", "ty", "cheers" (only if nothing above matched) | C15 | None; the quick replies stay |
| 10 | Other language | input has non-Latin letters or common words in French/Spanish/Portuguese | C10 | Reply in that language (one prepared example: French) |
| 11 | Unclear | anything else, first time | C11 | Two buttons |
| 12 | Unclear again | anything else, second time in a row | C12 | Handover offer |

Rules every reply follows: the fact first in one sentence, then one best next step, at most 3 options. Numbers come from the data object only. The AI never approves, overrides or unblocks a payment. Under every assistant reply: "Was this helpful? Yes · No" (text buttons, no emoji). A tap shows "Thanks, that helps us improve" and is recorded in the logic trace as "Feedback: yes/no".

## 7. Scenarios (demo panel switches)

| Key | Scenario | What changes |
| --- | --- | --- |
| 1 | Happy path | As above |
| 2 | Credit only | Savings = €0. Options: Pay another way (first), Use overdraft (cost shown, never pre-selected), Talk to us. Line: "You don't have to use credit." |
| 3 | "Why? I have money!" | Opens chat with that message pre-typed; reply C1 |
| 4 | "I didn't make this" | Opens chat; reply C6, freeze flow |
| 5 | AI unsure | Typed question with no match twice; C11 then C12 |
| 6 | Transfer fails | Screen 4 then error E1 |
| 7 | Face ID fails | Falls back to PIN; after 3 fails, E2 |
| 8 | Reason not stated | Decline screen uses S3 copy and the three safe options, plus Ask a question: any question gets C14 (fraud, person and distress words still win first) |
| 9 | SMS-only | Starts at screen 7 |
| 0 | Reset | Back to the lock screen, data reset |

The panel also has a toggle **Assistant on/off**. When off: no chat, the same buttons and fixes still work.

**Logic trace (shows the conversational logic the brief asks for).** When the demo panel is open, every assistant reply also shows a small card beside the phone, using the ColdTrace model:

```
Intent:     Why ("I have money")
Context:    balance €48.20 · pending Netflix €30 · reason: not enough money
Guidance:   fact first: €18.20 available
Action:     Move €25 (needs Face ID)
Escalation: none
Checks:     numbers match data ✓ · no credit pushed ✓
```

For fraud words: "Escalation: fraud → person, AI skipped". For the second unclear message: "Escalation: unsure twice → offer a person". The trace reads straight from the chat rules in section 6 and the data object; it never shows anything the rules didn't do. Hidden when the panel is closed, so Ama's view stays clean.

## 7b. Events log (metrics built in)

The demo panel gets an **Events** tab. Every event the real product would track appears there live, with seconds since the decline, so the panel can see how each metric would be measured.

| Event | When it fires | Feeds which metric |
| --- | --- | --- |
| decline_shown | Push or SMS appears | Start of every metric |
| push_opened | Push tapped (with seconds since decline) | Push opened within 60 seconds |
| fix_tapped (type) | Move, unfreeze, activate, overdraft, pay another way; "(chat)" when tapped in the chat | Which fix people choose, and where |
| faceid_ok / faceid_fail | Face ID result | Friction and security |
| fix_done / fix_failed | Transfer succeeds or E1 | Fix completed |
| retry_success (simulated) | Done screen shown | Main metric: succeeds within 10 minutes |
| time_to_fix | Done screen: seconds from decline | Time from decline to fix |
| chat_opened, intent (name) | Ask a question; each matched intent | How the AI is used |
| helpful_yes / helpful_no | Was this helpful? tap | AI helpful rate |
| handover_started | Talk to us or a person | Support contacts |
| overdraft_viewed / overdraft_used | Overdraft details or use | Guardrail: overdraft use |
| card_frozen | Fraud flow | Guardrail: fraud |
| undo | Undo tapped | Mistakes or second thoughts |
| error_shown (code) | E1–E5 shown | Guardrail: where the fix breaks |
| auto_topup_offered / accepted / declined | The top-up offer after an in-chat fix; Set it up; Not now | Whether people want the agent to act next time |

At the top of the tab, a running summary: **time to fix** and **fixed: yes/no**. Reset (key 0) clears the log.

## 8. Errors

- **E1 transfer fails:** script E1. Try again / Pay another way / Talk to us. No money moved.
- **E2 Face ID fails:** PIN fallback; after 3 tries, lock and offer a person.
- **E3 no signal:** banner "You're offline. Your fix will still work when you're back online."
- **E4 Reason not stated:** never guess. Script S3.
- **E5 data can't load:** the assistant says so (script C13) and never guesses; the move-money button still works. The decline screen shows the skeleton, then the title, then C13 inline with a "Move money" button whose amount she can edit. No balance or "you need" figure anywhere. In the chat, any question gets C13 after its thinking line (fraud, person and distress words still win first). Switch in the panel's Errors tab.
- **E3** is a switch in the panel's Errors tab. Banner only; the fix still goes through.
- Every error shown is logged as an event (`error_shown` with its code, section 7b).

**Fit with Clarium's app:** reuse the bank's existing transfer, Face ID and card-control screens. New pieces are only the decline screen, the chat sheet and the handover screen, so engineering builds less and customers see familiar patterns.

## 9. Done checklist

- [ ] All 6 happy-path screens click through in under 30 seconds.
- [ ] All numbers match the data object and add up.
- [ ] Every scenario 1 to 9 works from the demo panel, and 0 resets.
- [ ] Chat buttons always visible; typing is optional.
- [ ] The AI never invents a number or a reason.
- [ ] No credit option is ever pre-selected or shown first.
- [ ] The overdraft only shows when eligible is true, and every option shows its cost before she taps.
- [ ] "Talk to us" is reachable from every screen.
- [ ] Assistant off still lets Ama fix it with buttons.
- [ ] Readable over Teams at 100% zoom; demo panel hidden by default (D key).
- [ ] The Events tab logs every event in section 7b, with seconds since the decline, and shows time to fix.
- [ ] Every assistant reply has "Was this helpful? Yes · No", and the tap shows in the logic trace.
- [ ] With the demo panel open, every assistant reply shows its logic trace (intent, context, guidance, action, escalation, checks).
- [ ] Motion matches section 2b, nothing over 300ms, and reduced-motion mode turns it all into fades.
- [ ] Runs offline from localhost.
- [ ] All 14 deck frames in frames/ (section 9e), each under 1 MB, looping, with a PNG fallback and frames/index.html.

## 9b. The other two moments (backup slides, 3 screens each)

Only shown if the panel asks. Build them as simple extra screens reached from the demo panel (keys **F** and **G**), or just make them as SVG frames for the deck. Copy is in the Conversation Script, "Backup slide lines".

**Moment 2: suspected fraud block (key F)**

1. **"Was this you?"** Push and screen: "We paused this €42.60 payment at Lidl to check it's you. Was this you?" Yes / No. No detail on why it was paused.
2. **Yes:** Face ID, then "Thanks. We're checking it now and will let you know shortly." The risk rules decide, not the AI. If released: "You can try your card again now."
3. **No:** "We've frozen your card to protect you. Our fraud team has the details. Your new card is on its way." Call number shown.

The AI may only explain the steps ("How long does a new card take?"). It never says what triggered the check, never unblocks, never says the payment is safe.

**Moment 3: delegated recovery (key G)**

1. **Set the rule once** (offered after a successful fix): "Next time you're short at a till, top up from Savings automatically?" Limit: €25 / €50 / €100. Face ID to switch on.
2. **It acts:** notification after a payment goes through: "We moved €25 from Savings so your €42.60 Lidl payment went through." Undo / Change your rule.
3. **Your rules:** Settings › Automatic top-ups: the rule, its limit, a list of every automatic move, and a switch to turn it off.

Limits shown in the UI: never over the cap, never from credit, never twice in a day without asking.

## 9c. Rules every version must follow (from the brief)

- **Eligibility:** only show overdraft or credit if Ama is eligible. If not, leave it out completely.
- **Costs first:** every option shows "Free" or its fee and interest in euros before she taps. Free, instant fixes come first.
- **Other decline reasons:** use the table "Other decline reasons" in the Conversation Script (extra authentication, frozen card, payment setting off, first use, own limit, bank approval amount, PIN, CVV, credit card at its limit). If time allows, add four as demo scenarios: H extra authentication, I frozen card (unfreeze), J online payments switched off, K credit card at its limit. If there's no time, they're a slide talking point.
- **Credit cards:** "not enough money" on a credit card means the credit limit. Fix: pay some off from Current, or ask for a higher limit only if eligible. Not built; covered in the Q&A.
- **Website (24% of customers prefer it):** the same decline screen and fix should work on online banking as a responsive page. Not built for the demo; say so if asked.
- **Branch and ATM (8% together):** out of scope. Staff and phone teams see the same context if Ama contacts them.

## 9d. Decisions made with Claude Code (26 Nov)

- **Font:** Inter, bundled with @fontsource/inter so it works offline; system font as fallback.
- **Chat matching:** buttons go straight to their action; typed text matches whole words and phrases only.
- **Scenario 2 chat:** "Ask a question" stays, using the no-savings lines in the Conversation Script.
- **Face ID fails:** one failure goes to the PIN screen; 3 wrong PINs lock it (E2). Demo PIN 1234, shown in the demo panel only.
- **Stepper:** €5 steps, €25 to €620. "€X moved" follows the amount picked.
- **Undo:** "Move undone. €25 is back in Savings.", then back to the decline screen with balances reset.
- **Use your overdraft:** Confirm (cost shown) → Face ID → Done "€25 from your overdraft."
- **E1 Try again** succeeds the second time. **E3 offline** is a banner only; the fix still goes through.
- **S3/E4 Try again** goes back to the lock screen with "Try your card at the till again."
- **Alert offer:** one flag, asked once in total.
- **Demo panel:** tabs Scenarios / Errors / Events / Backup; an "eligible" switch; keys 1–9 and 0 only work while the panel is open and are ignored while typing.
- **Logic trace:** part of step 4 (see section 7). **Events log:** section 7b.
- **No Modal** transition.
- **Pay another way (28 Nov, replaces "on every decline screen", BUILD-NOTES 33):** Pay another way shows where it's the free alternative to credit or a way out of a dead end (credit only, assistant off, E1, E2, E4, handover), not on the normal decline screen, so there's one clear fix at the till.
- **Fix inside the chat, and automatic top-ups (28 Nov, BUILD-NOTES 55):** the Move chip in the chat shows a confirm card in the conversation (same parts and rules as the Confirm screen, labelled Clarium, not the assistant); Face ID, the PIN fallback and E1 work as from the Confirm screen. After the move, a Clarium message (not AI) shows the result and Undo, then the assistant offers automatic top-ups once (Set it up → a Clarium rule card in the chat, same parts as the G rule screen, Face ID to switch on; Not now). The decline screen's Move button still opens the full Confirm screen. The fix happens where she asked. She still confirms with Face ID. The agent only acts later, inside a rule she sets.
- **Overdraft in the chat (29 Nov, BUILD-NOTES 59):** in scenario 2, the Overdraft details card in the chat has one button, Use your overdraft (credit), never first and never pre-selected. It opens a Clarium card with the cost first (the same rows as the Overdraft confirm screen); Face ID; then "€25 from your overdraft." in the chat. The whole credit-only flow can finish where she asked.
- **Transactions (28 Nov):** Back on the decline screen opens a Transactions list: the declined payment and the pending one, from the data only. Tapping the declined payment opens the decline screen again. Talk to us at the bottom.
- **Repo:** private GitHub repo clarium-prototype; .claude/skills/ gitignored.

## 9e. Animated SVG frames for the deck

The deck has 14 phone slots. Each gets one animated SVG made from the real prototype, so the slides and the demo match. Make them after step 6 (motion). If time is short, make them after step 5 without motion, then redo them after step 6.

| Slide | File | What it shows |
| --- | --- | --- |
| 4 The moment | frames/04-moment.svg | Lock screen, the push slides in (S1) |
| 7 Happy path | frames/07a-decline.svg | Decline screen: reason first, then the numbers |
| 7 | frames/07b-confirm.svg | Confirm at €25, tap, Face ID scan, tick |
| 7 | frames/07c-done.svg | "€25 moved.", Available goes €18.20 → €43.20 |
| 8 Not the happy path | frames/08a-credit-only.svg | Pay another way first, overdraft cost, "You don't have to use credit." |
| 8 | frames/08b-have-money.svg | "Why? I have money!", thinking states, C1 reply |
| 8 | frames/08c-fraud.svg | "I didn't make this payment", C6, freeze, card → lock |
| 11 Trust | frames/11-settings.svg | Settings › Assistant: toggle, "What the assistant can see" |
| Backup: fraud | frames/b1a-was-this-you.svg | "Was this you?" Yes / No |
| Backup: fraud | frames/b1b-checking.svg | Yes → Face ID → "We're checking it now" |
| Backup: fraud | frames/b1c-frozen.svg | No → card frozen, new card on its way |
| Backup: delegated | frames/b2a-set-rule.svg | Set the rule once, €25 / €50 / €100 |
| Backup: delegated | frames/b2b-we-moved.svg | "We moved €25…" with Undo |
| Backup: delegated | frames/b2c-your-rules.svg | Settings › Automatic top-ups |

How to make them:
- Drive the running app with Playwright and capture each state at 2x (390 x 844, device scale 2).
- Build each SVG from those captures: viewBox 0 0 390 844, the captures embedded as base64 images, animated with CSS keyframes inside the SVG (fade or slide between states, matching section 2b).
- Fully self-contained: no external fonts, images or scripts, so it works inside an <img> tag in the deck.
- Rounded screen corners (radius about 40), no device frame: the deck draws the outline.
- Timing: a short pause at the start, each change 300ms or less, hold the end state at least 1.5 seconds, loop every 4 to 6 seconds. Calm, no bounce.
- With prefers-reduced-motion, show the end state only.
- Under 1 MB each. Save a PNG of each end state in frames/png/ as a fallback.
- Make frames/index.html showing all 14 side by side, so they can be checked in one go.
- Commit and push the frames folder. Claude in the claude.ai chat puts them into the deck.

## 10. Not in scope

- Real AI, real banking APIs, logins.
- Online checkout, subscriptions (talked about, not built).
- Full builds of the fraud block and delegated recovery: optional (section 9b). If time is short, SVG frames on the backup slides are enough.
