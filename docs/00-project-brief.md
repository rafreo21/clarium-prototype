# Project brief: why this prototype exists

Read this first. It explains the thinking, so every build decision points the same way.

## The job

Visa's interview challenge: Clarium Bank (made up) has more and more declined card payments. Customers don't know why, what to do, or whether they can fix it themselves. Raf presents a recommendation to Visa in 15 minutes and shows **one key moment** as a working prototype. The brief says a simulated AI is fine, and that they care about thinking more than polish.

The brief also asks to see **how the customer and the AI interact**, including how the experience responds to **different inputs and situations, not just a scripted happy path**. That is why the prototype has a demo panel with scenarios.

## The moment we build

Ama, Saturday, at the Lidl till. €42.60 of shopping, a queue behind her. Her card is declined. She has €48.20 in Current, but €30 is held for a pending Netflix payment, so only €18.20 is available. She has €620 in Savings. Nobody tells her that. The prototype fixes this in under 30 seconds: move €25 from Savings, free, with Face ID, then "try your card again now".

Why this moment: "not enough money" is 54.7% of all declines, it's the most stressful (a queue, embarrassment), and it shows every AI rule.

## Problem and job

- **Problem statement:** Ama needs to know why her card failed and fix it at the till, because there's a queue and she has money in savings, yet nothing connects the decline to the fix.
- **Job to be done:** When my card is declined, I want to know why and fix it in seconds, so I can finish paying without embarrassment.

## The recommendation, in one line

**Rules for facts. AI for judgement. Start with trust, then earn the right to act.**

- **Rules** give the decline reason and the fix. The reason is a fact in the bank's systems, so it's never guessed by AI.
- **The AI** only steps in when Ama asks something ("Why? I have money!", "Will this cost me?"). It answers from her real data only.
- **The AI never moves money, approves or unblocks a payment.** Ama acts, with her tap and Face ID.
- **A person** takes over for fraud, distress, or anything the AI can't back with data.
- If the AI is switched off, everything still works with buttons.

## The evidence behind it (from Visa's brief)

- 40M declines a year. 47% don't understand why. 26% say there's no quick fix. 18% contact support. 15% give up.
- 75% would use AI that recommends a clear next step. But only 23% (Visa Trust Index, US) trust AI to pay for them. So the AI recommends, and Ama acts.
- What builds trust, and where it shows in the prototype:
  - A clear reason (35%): the reason is the screen's title.
  - A security check before action (28%): Face ID before money moves.
  - Personalisation (22%): her own numbers, her own pending Netflix payment.
  - A person (15%): "Talk to us" on every screen.
- Channels: app 45%, website 24%, SMS 13%, phone 10%. So the app is the main build, with an SMS version for people without the app.

## The conversation model (from Raf's ColdTrace AI work)

Every assistant reply follows: **Intent → Context → Guidance → Action → Escalation**.

- **Intent:** what is Ama trying to do? The decline already tells us.
- **Context:** her balance, pending payments and the reason. Never a guess.
- **Guidance:** the fact first, in one sentence.
- **Action:** one best next step, with her tap and Face ID.
- **Escalation:** fraud, distress, or when it isn't sure: a person, with the context passed on.

## How the ideas were prioritised

Each idea scored on reach (share of declines), impact on recovery, effort and risk to trust.
- **Now (built in this prototype):** reason + one-tap fix, the "I have money" explainer, cost first with credit only if eligible, SMS with the reason, handover with context, logic trace + "was this helpful?".
- **Next:** delegated top-up rules, website version, finding the 15.4%.
- **Later:** prevention alerts, other decline reasons, more languages.
- **Not now:** AI-led chat for every decline (the reason is a fact, and chat is slower at a till).

## Metrics the prototype must make visible

- **Main:** declined purchases that succeed within 10 minutes (per purchase).
- **Inputs:** knew why · opened the push · fix done · time to fix (under 30 seconds).
- **Bank:** support contacts, purchases given up. **Visa:** card still used in the next 30 days.
- **AI quality:** helpful rate, wrong numbers (zero), handovers.
- **Guardrails:** overdraft use, complaints, fraud, results by group.

Early signal in week one: push opened within 60 seconds, and fix completed. The demo panel's Events tab logs the events behind these (build spec 7b).

## Feel

- A bank app at a stressful moment: calm, plain, no blame, no pressure.
- Free fix first. Credit is never first and never pre-selected, and only shown if she's eligible.
- Accessible: big buttons, 17px text, 4.5:1 contrast, screen-reader labels.
- Motion from transitions.dev, calm and fast (see build spec section 2b).

## Optional visual direction

Not required, but it matches the presentation deck so the demo feels part of it:

- Font: Inter if available, else the system font.
- Ink #1C1C1E, background #FAFAF8, soft surface #F0EFEB, lines #DEDCD6, body text #5B5B61.
- Clarium's own logo (a white "C" on a blue gradient, `src/assets/clarium-logo.png`) next to the word mark in the app header, as the app icon on notifications and the SMS, and as the favicon.
- One accent, the logo blue #3349FF (white text on it 5.9:1; on the background 5.7:1). Used for the one primary button per screen, the Face ID and Done success tick, toggles when on, selected chips (€50, App/SMS), coloured links and focus rings. Light tint for selected or success backgrounds: #EEF0FF. On dark surfaces (the Face ID card): #8C9AFF (6.6:1 on #1C1C1E). (Was green #15803D until 27 Nov.)
- Lock screen wallpaper: a photo of a Labrador in sunglasses on a pool float (`src/assets/wallpaper.jpg`), with a soft dark scrim at the top so the white clock stays readable.
- Don't imitate any real bank. The logo is Clarium's own.

## What is not real

No real AI, no real banking APIs, no logins, no network. All data is one local JSON object. Example figures (overdraft cost, wait times, a €200 limit) are labelled as examples.
