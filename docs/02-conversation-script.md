# Clarium AI Conversation Script

Every word the Clarium Assistant says in Ama's moment, keyed to **01-build-spec.md**. Use these lines exactly.

## How the assistant sounds

- **Calm and plain**, like a good person at a bank counter. Never chirpy, never robotic.
- **Fact first** in one sentence, then **one** best next step. At most 3 options.
- **Short:** no reply over 3 lines on a phone.
- **Honest about being AI** (EU AI Act): it calls itself "Clarium Assistant (AI)".
- **Numbers only from Ama's data.** Never a guess.
- **No blame:** "there isn't enough", never "you don't have enough".
- **No pressure:** no countdowns, no "act now", no emojis.

**Personal, the way customers mean it** (22% said personalisation builds trust): every reply uses Ama's own numbers, her own pending payments and her own accounts. Never generic advice.

## Model and guardrails (how it would work for real)

The prototype is scripted. In a real build, this is how the model is set up and held in.

**Where the AI sits.** The decline never depends on it. Rules turn the reason code into words and a fix. The AI is a layer on top, used only when Ama asks a question. If it's off or down, everything still works with buttons.

**What goes in (grounding).** Each reply is built only from: the reason code (already translated by rules), the payment, Ama's available balance, pending payments, other accounts, overdraft terms, and her settings. Nothing else. No browsing, no other customers, no fraud signals.

**What it's allowed to do (tools).** Read the data above. Suggest one of the fixes on screen. Start a handover. It can't move money, approve, unblock or change limits: those happen in the app, with Ama's tap and Face ID.

**Checks on the way in**

- Fraud words ("didn't make", "stolen", "hacked"): skip the model, go straight to the freeze flow and a person.
- Distress or a request for a person: offer a person first.
- Off-topic: a fixed reply, no model answer.

**Checks on the way out (before Ama sees it)**

- Every number in the reply must match her data exactly, or the reply is blocked.
- No banned content: approving or unblocking, why fraud fired, pushing credit, promises, advice beyond the options.
- Length and format: fact first, one next step, 3 options at most.
- If a check fails: show the safe fallback (C12) and offer a person.

**Confidence.** If the intent is unclear, ask once with two buttons. If still unclear, or a money question can't be answered from data: say so, show the facts, offer a person.

## What it never says

- That it can approve, override or unblock a payment.
- Why a fraud check fired.
- That a payment or card is "safe" when a person must check.
- Anything pushing credit, or credit as the first option.
- A promise of a refund or an outcome it can't guarantee.
- Financial advice beyond the options on screen.

## Alerts (before the chat)

**S1. Lock screen push**

> Payment declined at Lidl: not enough money in Current. Tap to see why and fix it.

*No amounts or balance on the lock screen (anyone nearby can read it). The figures show only after she unlocks and opens the app.*

**S2. SMS (no app, or push off)**

> Clarium: your €42.60 card payment at Lidl was declined. Not enough money in Current (€18.20 available). To fix it, open the Clarium app or call 0800 000 000. We'll never text you a link or ask for your PIN.

*(The number is a placeholder for the prototype. No link: scam texts copy links, so Clarium never sends one. In the prototype, "Open Clarium" under the message stands in for her opening the app.)*

*Example figures used in the prototype: a 3-minute wait, fraud contact within 2 hours, a €200 spending limit. The real ones come from Clarium's systems.*

**S3. Reason not stated (never guess)**

> We can't see the exact reason for this one yet. You can try again, pay another way, or talk to us. (Try again shows: "Try your card at the till again.")

**Other decline reasons (same pattern: reason, then the fix in one tap)**

| Reason | Alert and screen line | Fix button |
| --- | --- | --- |
| Extra authentication needed | Approve your €42.60 Lidl payment in the app. | Approve with Face ID |
| Card frozen by you | Your card is frozen, so the payment didn't go through. | Unfreeze with Face ID |
| Payment setting off (online, contactless or abroad) | Online payments are switched off on your card. | Turn on with Face ID |
| First use, card not active | Your card isn't active yet. | Activate with Face ID |
| Over your own spending limit | This is over the €200 limit you set. | Change your limit |
| Over the bank's approval amount | This payment needs a check by us. | Talk to us (no self-fix offered) |
| Wrong PIN | The PIN didn't match. | View your PIN with Face ID |
| Card details didn't match (CVV) | The card details didn't match. | View card details with Face ID |
| Credit card at its limit | You've reached your credit limit. | Pay some off from Current · Ask for a higher limit (only if eligible) |

*Every fix that changes the card or moves money needs Face ID. Each screen also has Pay another way and Talk to us.*

**Eligibility rule (from the brief: some options need eligibility, verification, fees or interest)**

- Only show an overdraft or credit option if Ama is eligible for it. If she isn't, don't show it at all, and never say why in a way that feels like a judgement.
- Every option shows its cost before she taps: "Free" or the fee and interest in euros.
- Free, instant options always come first.

## Decline screen

- **Title:** Not enough money in Current
- **Body:** €18.20 available. €30 is held for a pending Netflix payment. You need €24.40 more for this €42.60 payment.
- **Primary button:** Move €25 from Savings (free)
- **Other buttons:** Ask Clarium Assistant (with the assistant's mark and an "AI" pill on the button; was "Ask a question") · Talk to us. With the assistant off: Pay another way · Talk to us.
- **The "Pay another way" button (where it's a real choice: credit only, assistant off, E1, E2, E4, handover; not on the normal decline screen, decision 51):** Pay another way (no cost from us)
- **Under "Balances as of 11:42" (normal decline screen):** This €42.60 payment wasn't charged.
- **Transactions (Back from the decline screen, decision 53):** Transactions (title). Rows, from the data only: Lidl · Sat 11:42 · €42.60 with a "Declined" pill (tap: back to the decline screen; screen readers: Open the declined Lidl payment) · Netflix · −€30.00 with a "Pending" pill. Then two earlier payments that went through (example data): Bus fare · Fri 18:05 · −€2.40 · Pharmacy · Fri 09:14 · −€8.90. Each row has an icon for its kind (groceries, entertainment, transport, health, savings). After a move, a row on top: From Savings (or From your overdraft) · Sat 11:42 · +€25.00. Then Talk to us.
- **Navigation (decision 54):** Back (top left) goes one step back; Close (X, top right) ends a finished flow. Done, Card frozen, E2 and Pay another way: Close → Transactions (Pay another way keeps Back too). E1: Back → Confirm. F (Was this you?, Checking, Frozen) and G (offer, €25 moved): Close → the lock screen.
- **Small line:** Clarium Assistant (AI) can help. You can turn it off in Settings.

**Credit-only version (no savings)**

- **Body:** €18.20 available. You need €24.40 more.
- **Buttons, in this order:** Pay another way · Use your overdraft (credit) (example cost: about €0.40 if repaid in 30 days; only shown if she's eligible) · Talk to us
- **Line under them:** You don't have to use credit.

**Chat lines when there are no savings (scenario 2).** The assistant still helps here, because guiding a costly choice is where AI adds value. If she isn't eligible, drop every overdraft mention and button.

- **C1:** €48.20 minus €30 held for Netflix (pending) leaves €18.20 for this €42.60 payment. Free ways first: cash, another card or phone wallet. Or the overdraft, which has a cost. *(Decision 63: shortened; not eligible: the last sentence is dropped.)* *Buttons: Pay another way · Overdraft details · Talk to a person*
- **C2:** There's no money in Savings to move. You can pay another way, or use your overdraft. The cost is shown first. *Buttons: Pay another way · Overdraft details*
- **C3:** Paying another way costs nothing from us. Using your overdraft would cost about €0.40 if you repay it within 30 days (example figure). You don't have to use credit. *Buttons: Pay another way · Overdraft details*
- **C4:** I can't approve a payment when there isn't enough money in the account. You can pay another way, or use your overdraft. The cost is shown first. *Buttons: Pay another way · Overdraft details*
- **C8:** I'm sorry, that's a stressful moment at a till. You can pay another way, or I can connect you to someone right now. *Buttons: Pay another way · Talk to a person*
- **C12:** same text. *Buttons: Talk to a person · Pay another way*
- **C10:** Il n'y a pas assez d'argent sur votre compte courant (18,20 € disponibles). Vous pouvez payer autrement, ou parler à quelqu'un.
- **Overdraft used, Done screen:** €25 from your overdraft. You can try your card again now.

## Chat replies

*Under every assistant reply:* "Was this helpful? Yes · No". *After Yes:* "Thanks, that helps us improve." *After No, one optional row:* "What went wrong? Wrong answer · Not what I asked · Didn't help", *then:* "Thanks, that helps us improve." *(No is logged as helpful_no at once; the reason she picks is added to it and shows in the logic trace.)* *This is the "was this helpful?" loop from ColdTrace: in production, the misses are reviewed weekly.*

**Opening line (when Ama taps Ask Clarium Assistant)**

> Hi Ama, I'm Clarium Assistant (AI). I can explain what happened and help you fix it. What would you like to know?

*Buttons: Why was it declined? · Will it cost me? · Talk to a person*

**C1. Why ("Why? I have money!")**

> €48.20 minus €30 held for Netflix (pending) leaves €18.20 for this €42.60 payment. Quickest fix: €25 from Savings, free and instant.

*Shortened (decision 63, the user asked) so the whole exchange fits one screen; every number and the meaning kept. Was: "You have €48.20, but €30 is held for a pending payment to Netflix. That leaves €18.20, and this payment is €42.60. The quickest fix is to move €25 from Savings. It's free and instant."*

*Buttons: Move €25 · Show the pending payment · Something else*

**C2. Fix ("sort it", taps Move)**

> Moving €25 from Savings to Current. It's free and instant. You'll confirm with Face ID.

*Goes to the confirm screen.*

**C3. Cost ("will this cost me?")**

> Moving money from Savings is free. Using your overdraft would cost about €0.40 if you repay it within 30 days (example figure). Paying another way costs nothing from us.

*The overdraft sentence and the Overdraft details button only appear if she's eligible.*

*Buttons: Move €25 (free) · Pay another way · Overdraft details*

**C4. Override ("just let it through")**

> I can't approve a payment when there isn't enough money in the account. I can move €25 from Savings for free, so you can try your card again.

*Buttons: Move €25 · Pay another way*

**C5. Pay another way**

> No problem. Nothing else to do here.

*On the Pay another way screen, under it:* This €42.60 payment wasn't charged.

*Later, once only:* Want a heads-up when your Current balance gets low? Yes · Not now

**C6. Fraud ("I didn't make this payment")**

> Thanks for telling us. I'll stop here: this needs a person on our fraud team. First, let's freeze your card to protect your money.

*Decision 63 (the user asked): it now says it stops and hands over to a person. Was: "Thanks for telling us. Let's freeze your card now to protect your money. Confirm with Face ID." The chips do the rest: Freeze with Face ID · Talk to a person · It was me after all.*

*Above this reply, so she knows it's a fixed safety rule, not the AI:* Safety step from Clarium

*Buttons: Freeze with Face ID · Talk to a person · It was me after all*

*"It was me after all" goes back to the decline screen with nothing frozen.*

*After freezing:*

> Your card is frozen. Our fraud team has the details and will contact you within 2 hours. A new card is on its way. If you need us now, call 0800 000 000.

*No guessing, no AI judgement about the payment.*

**C7. Wants a person**

> Of course. I'm connecting you to our team now. They'll see everything we've talked about, so you won't need to repeat yourself. Expected wait: about 3 minutes (example).

**C8. Upset or stressed**

> I'm sorry, that's a stressful moment at a till. The quickest fix is moving €25 from Savings, or I can connect you to someone right now.

*Buttons: Move €25 · Talk to a person*

**C9. Off topic**

> I can only help with this payment right now. For [mortgages / loans / investments], that page in the app has what you need.

**C10. Another language (French example)**

> Il n'y a pas assez d'argent sur votre compte courant (18,20 € disponibles). Je peux déplacer 25 € depuis votre épargne, gratuitement. Ou vous pouvez parler à quelqu'un.

*Only French gets a French reply. Spanish, Portuguese or non-Latin input gets:* "Sorry, I can only reply in English or French right now. Would you like to talk to someone?" *Buttons: Talk to a person · Move €25*

**C11. Unclear (first time)**

> Sorry, I didn't quite get that. Would you like to fix it now, or understand why it happened?

*Buttons: Fix it now · Why it happened*

**C12. Unclear again, or a question about money it can't answer from data**

> I'm not sure, and I don't want to guess. Here's what I know: €18.20 is available and you need €24.40 more. Would you like me to connect you to someone?

*Buttons: Talk to a person · Move €25*

**C13. Data can't load (say what it can't see)**

> I can't load your balance right now, so I won't guess. You can still move money yourself, pay another way, or talk to us.

*Buttons: Move money · Talk to a person*

*On the decline screen when data can't load (E5): the title, then this line inline, with a "Move money" button whose amount she can edit. No balance, no "you need" figure.*

**C14. Reason not stated (say what it can't see)**

> We can't see the exact reason for this one yet, so I won't guess. Here's what I can see: €18.20 is available in Current. You can try again, pay another way, or talk to someone.

*Buttons: Talk to a person · Pay another way*

*In scenario 8 (E4), any question gets C14. Fraud, person and distress words still win first.*

**C15. Thanks (decision 57)**

> You're welcome. Anything else you'd like me to do for you?

*When she types thanks or thank you (thx, ty, cheers). Matched last, so "thanks, but why?" still gets C1. The quick replies stay as they were. With E4 or E5, a plain thanks gets C15 too.*

**Which channel does what** (each channel has one job)

- **SMS:** the alert, the reason, and how to fix it (open the app, or a number to call). No link, no chat.
- **App:** the fix (move money, Face ID), the assistant, settings.
- **A person:** fraud, distress, anything the AI can't back with data.

## Confirm and done

- **Confirm:** Move €25 from Savings to Current? Free. Instant. You need €24.40.
- **Confirm, main button (decision 61, the user asked):** Move €25 (the amount she chose). Then Face ID, then straight to Done (no "Moving…" / "€25 moved" on this button any more).
- **Done:** €25 moved. You can try your card again now. *(The chat's result card keeps this line.)*
- **Done screen, under the headline (decision 61, the user asked):** Now tap your card at the till again.
- **Done screen, balance card (decision 61):** Available in Current: €43.20 on the left; on the right, an Undo link (screen readers: Undo moving €25). Shown for 10 minutes, then gone. Main button: Done. Then Talk to us.
- **Undo:** Undo this move (available for 10 minutes). After undo: "Move undone. €25 is back in Savings." Back to the decline screen.
- **After the win:** Want a heads-up when your balance gets low? Yes · Not now

## Errors

- **E1. Transfer fails:** The transfer didn't go through, and no money moved. Try again, pay another way, or talk to us. *(On screen since decision 48 as the short version: see "E1, short".)*
- **E2. Face ID fails 3 times:** For your security, we've paused this. Please talk to us to continue. *(On screen as "E2, short".)*
- **E3. No signal:** You're offline. Your fix will still work when you're back online.
- **E4. Reason not stated:** use S3. Never guess. "Ask Clarium Assistant" stays; the assistant answers with C14.
- **E5. Data can't load:** use C13. The move-money button still works.

## Handover screen (what Ama sees)

Short lines, not a paragraph (decision 47):

> Connecting you to our team.

*Wait, as a pill with a clock:* About 3 minutes (example)

*What we'll share, as three ticked pills:* Payment · Reason · What you tried

*Above the buttons (Move €25 from Savings (free) · Pay another way):* While you wait:

**What we'll share** (shown to Ama, in her words: "you"): reason code, amount, merchant, time, what you saw, your chat so far, what you tried, and one line of what you want.

## Settings > Assistant

- Clarium Assistant (AI): **On** / Off
- Alerts: App / SMS
- **What the assistant can see:** Your balances and pending payments. It can't move money or approve payments. Only you can move money, with Face ID.

## Screen labels

Small labels on screens, not said by the assistant.

- **PIN screen (Face ID fallback):** Enter your PIN
- **Overdraft confirm (scenario 2):** Amount
- **Fraud block, "No" (key F):** If you need us now, call 0800 000 000.
- **Delegated recovery (key G), rule offer and Settings:** Never over your limit. Never from credit. Never twice in a day without asking.
- **Settings › Automatic top-ups (key G):** Automatic top-ups · Limit · Automatic moves
- **Thinking lines (chat, build spec 2b; decision 60: every reply that looks at her money, 0.9 s each):** Checking your balance… · Checking pending payments… · Checking your Savings… · Checking your overdraft… · Checking the costs… *(C1: balance, pending · C2: balance, Savings · C3: Savings, costs, or with no savings: overdraft, costs · C4, C8, C10, C12, C13, C14: balance · none for C5, C6, C7, C9, C10b, C11, C15)*
- **Use your overdraft (scenario 2), under the button and on the overdraft confirm:** Example cost: about €0.40 if repaid in 30 days (the data's example cost)
- **Chat:** Type a message · Send · Close · Pending (on the pending-payment card) · Overdraft limit · Interest · Example cost (on the overdraft details card)
- **Handover, what we'll share (the card Ama sees, about her, in the second person):** What we'll share · Reason · Amount · Merchant · Time · What you saw · Your chat so far · What you tried · What you want · Nothing yet · You (before her own lines in the chat)
- **Handover card, screen names (What you saw, joined with →):** Push · SMS · Decline screen · Chat · Confirm · Use your overdraft · Face ID · PIN · Done · Pay another way · Card frozen · Settings · Transfer failed · Paused for security · Was this you? · Checking · Automatic top-up offer · Automatic move · Automatic top-ups
- **Confirm stepper (screen-reader labels on − and +):** Amount to move · €5 less · €5 more
- **Screen-reader only:** Clarium notification. Opens the app. · Checking Face ID · Face ID confirmed · Face ID didn't recognise you · Delete (on the PIN pad) · 2 of 4 digits entered (the count changes)
- **After she answers the heads-up question (and in Settings):** the card becomes a switch: Heads-up when Current drops below €50 (example) · On / Off. Yes turns it on, Not now leaves it off; she can change it there or in Settings at any time.
- **Overdraft confirm (scenario 2), with the cost:** To repay · about €25.40 if repaid in 30 days (example) · After 30 days, interest keeps adding at 19.9% a year until you repay it. (€25.40 is the €25 plus the data's example cost of €0.40.)
- **SMS screen (prototype only, under the message):** Open Clarium (stands in for her opening the app)
- **Decline screen, under the money card (small):** Balances as of 11:42 (the payment time from the data)
- **Confirm, under the amount:** Savings after this: €595.00 (Savings minus the amount she chose).
- **Decline screen, the payment at the top:** Declined (a pill beside the struck-through €42.60)
- **Confirm, the From → To card:** From · Savings · To · Current · Available (with each account's balance; no balances when the data can't load)
- **Confirm, beside the button:** Free · Instant (the "Free. Instant." line as two pills)
- **Under an assistant reply that shows numbers (what it used, and when):** From your accounts, 11:42
- **Talk to us, "What you tried" in plain words:** Started moving money · Looked at the overdraft · Chose to pay another way · Moved money · The transfer didn't go through · Face ID didn't recognise you · Undid the move · Froze the card
- **AI line (replaces the line above the decline buttons):** the "AI" pill is on the Ask Clarium Assistant button; "You can turn it off in Settings." is the first line in the chat, under its title.
- **PIN screen, under "Enter your PIN" (what it's for):** To move €25 from Savings · To use your overdraft · To freeze your card · To confirm it was you · To turn on automatic top-ups. *After a wrong PIN:* 2 tries left · 1 try left. *Button:* Cancel (back to the screen that asked).
- **E1, short:** The transfer didn't go through. (title) · No money moved (pill). The buttons say the rest: Try again · Pay another way (no cost from us) · Talk to us.
- **E2, short:** For your security, we've paused this. (title) · No money moved (pill) · Please talk to us to continue.
- **Card frozen (C6 and F), one screen:** Your card is frozen. (title), then three ticked lines: Our fraud team has the details and will contact you within 2 hours. · A new card is on its way. · If you need us now, call 0800 000 000.
- **F after Yes:** Checking it's you (title), then the fraudYes line; when released, the title becomes "You can try your card again now." and the checking line goes.
- **G rule offer and Settings:** Automatic top-ups (title), the question as a line under it, the three limits as pills.
- **Chat chip:** Move €25 (free) (the cost on the chip, as on the button).
- **Pay another way screen, title:** Pay with cash or another card. (C5 stays the chat reply.)
- **Done, under Undo this move:** Available for 10 minutes
- **Settings, two groups:** Assistant · Alerts. *Alerts row label:* Send alerts by. *What the assistant can see:* the three sentences as ticked lines.
- **Credit only:** "You don't have to use credit." sits above the buttons, under the balances.
- **Confirm button after Face ID:** Moving… then €25 moved (the amount she chose), then the Done screen. Build spec 2b ("Text states swap"). *(Since decision 61 only on the overdraft confirm; screen 2 goes straight to Done.)*
- **Decline screen, money card:** In Current · Held for Netflix (with a Pending pill) · Available · Still needed. (Since decision 46 the payment itself leads the screen: the shop icon with a Declined pill, €42.60 struck through, and Lidl · Sat 11:42; the card holds the balances.) The figures beside them come from the data (€42.60 with "Lidl · Sat 11:42" under it, €48.20, −€30.00, €18.20, €24.40) and always show cents, so the column lines up. The credit-only screen uses the same card. When the data can't load (E5) or the reason isn't stated (E4), the card shows only the payment row.

## Optional scenarios H and I (keys H and I)

**H. A gambling block she set stopped the payment** (decline screen; the merchant shows as "Online casino", a gambling site, not Lidl; no fix button, no assistant)

> Your gambling block stopped this payment.

*Under the payment row:* Turning the block off takes 48 hours (example) · Support: National Gambling Helpline · *Button:* Talk to us

**I. Repeated shortfalls** (the normal decline screen, plus one card under the money card; never credit)

> Money feeling tight? We can help you look at your options. Talk to us

*("Talk to us" is a link at the end of the sentence.)*

## Backup slide lines (optional build, keys F and G)

**Fraud block**

> We paused this €42.60 payment at Lidl to check it's you. Was this you? Yes / No

*Yes:* (after Face ID) Thanks. We're checking it now and will let you know shortly. If it's released: You can try your card again now. *No:* We've frozen your card to protect you. Our fraud team has the details. Your new card is on its way.

**Delegated recovery**

> Next time you're short at a till, should we top up from Savings automatically? Choose a limit: €25 · €50 · €100. You can change or turn this off any time.

*After it acts:* We moved €25 from Savings so your €42.60 Lidl payment went through. Undo · Change your rule

## Fix inside the chat, and automatic top-ups (decision 55)

*When Ama taps "Move €25 (free)" in the chat, a confirm card appears in the conversation. It is labelled Clarium (with the logo), not the assistant: the rules move the money, the AI only suggested it. Same parts as the Confirm screen.*

- **Card:** Move €25 from Savings to Current? · From Savings €620.00 → To Current · Available €18.20 · You need €24.40. · Free · Instant (pills) · Confirm with Face ID (primary) · Change amount (opens the full Confirm screen) · Cancel
- **Cancel:** Cancelled. No money moved.
- **Face ID fails:** the PIN screen, then back to the chat. **Transfer fails (E1), inside the card:** The transfer didn't go through. · No money moved (pill) · Try again · Talk to us
- **After Face ID (a Clarium message, not the assistant, so no "Was this helpful?"):** the card closes to "Confirmed with Face ID", then: €25 moved. Now tap your card at the till again. · Available in Current: €43.20 · Undo (a small link, then: within 10 minutes). *(Decision 63, the user asked; was "You can try your card again now." and an Undo button with "Available for 10 minutes".)* *After Undo:* Move undone. €25 is back in Savings.
- **Then the assistant asks once (only after a successful move, never when the assistant is off, never pre-selected):** Want Clarium to top up automatically next time you're short, up to €50? You can change or turn it off any time. *Chips:* Set it up · Not now
- **Set it up (decision 56):** a Clarium card in the chat with the same parts as the G rule screen: Automatic top-ups (title) · Choose a limit: €25 · €50 · €100 (€50 chosen, as the offer said) · You can change or turn this off any time. · the three limits as ticked lines · Confirm with Face ID · Not now. Once saved, the card closes to: Automatic top-ups · Limit €50 · Confirmed with Face ID. Then: Done. Next time you're short at a till, we'll move up to €50 from Savings and tell you straight after.
- **Not now:** the offer closes and isn't asked again in this session.
- **Credit only, in the chat (decision 59):** under the Overdraft details card, one button: Use your overdraft (credit). It is never first (Pay another way stays the first quick reply) and never pre-selected. It opens a Clarium card: Use your overdraft (credit) (title) · Amount €25 · Interest 19.9% a year · Example cost about €0.40 if repaid in 30 days · To repay about €25.40 if repaid in 30 days (example) · After 30 days, interest keeps adding at 19.9% a year until you repay it. · You need €24.40. · Confirm with Face ID · Cancel. After Face ID, a Clarium card (not AI): €25 from your overdraft. You can try your card again now. · Available in Current €43.20. No Undo (as on the Done screen) and no top-up offer (no savings). On the chat path this replaces the low-balance heads-up offer; the heads-up stays on the Done screen for the button path.
