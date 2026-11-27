# Clarium prototype: design critique (27 Nov, for the Wed 2 Dec dry run)

**Verdict:** strong, honest and well reasoned. The happy path is clear and calm, and nothing pushes credit. The risks are small inconsistencies an interviewer will spot: one AI line that contradicts the core promise, a hidden escape option in chat, an overdraft that doesn't quite add up, and a link in the SMS. Almost all are copy or layout fixes.

How I checked: I read the docs, BUILD-NOTES and the cheatsheet. I drove the live app (scenarios 1 to 9, F, G, E1, E2) and audited font sizes, tap targets and overflow. Skill tags: **[Clarity]** interface-clarity-and-attention, **[Trust]** trust-data-and-ai-communication, **[Review]** design-decision-review, **[Pricing]** pricing-conversion-and-ethics, **[Cases]** product-case-study-library, **[Onboard]** onboarding-and-activation, **[Retain]** retention-habits-and-offboarding, **[Framing]** product-framing-and-research, **[Challenge]** design-challenge-playbook, **[Story]** storytelling, **[Motion]** transitions-polish.

## Top 10, ranked by impact on the interview and on Ama

| # | Issue | Screen | Skill | Fix | Effort |
|---|---|---|---|---|---|
| 1 | "It can't move money **without your Face ID**" suggests the AI *can* move money with Face ID, which breaks the core promise. The line also starts lower-case and leaves out part of what it reads (other accounts, overdraft terms). | Settings › Assistant | Trust | "It reads your balances, pending payments, accounts and overdraft terms. It can't move money or approve payments. Only you can, with Face ID." Change the script too. | S |
| 2 | The quick-reply row overflows (506px in a 390px phone), so the third chip is cut off. In fraud (C6) the hidden chip is **"It was me after all"**, your "never a dead end" exit. Chips are 15px, under your 17px rule. | Chat sheet | Clarity | Wrap the chips to two rows, or stack them full width at 17px. | S |
| 3 | The overdraft logic has a hole. The data says `limit 500, eligible`. If she already had that overdraft, the card wouldn't have been declined. So "Use your overdraft" is really *new credit in one tap*, and EU credit rules want the APR (not "19.9% a year"), the total to repay, the terms and an affordability check. | Credit only, overdraft confirm | Pricing, Review | "Add a €25 overdraft (credit)". Show APR, total to repay and what happens after 30 days. Rehearse one line on it. | S copy / M flow |
| 4 | The SMS has a link ("Fix it securely: clarium.example/fix"). Links in bank texts are what scam texts copy. A Visa panel will notice. | SMS (scenario 9) | Trust | "Open the Clarium app, or call the number on the back of your card. We'll never text you a link." | S |
| 5 | Savings never appears. She is asked to "Move €25 from Savings" without seeing her €620, or what's left after. | Decline, Confirm | Clarity (feedforward, juxtaposition) | A line under the money card, or on Confirm: "Savings €620 → €595 after the move". | S |
| 6 | Fraud is answered inside the "Clarium Assistant (AI)" sheet, while the trace says "AI skipped". Ama can't tell a fixed safety rule from a generated reply. | Chat, C6 | Trust (escalation) | Add a label above C6: "Safety step from Clarium". Or open the freeze as its own screen. | S |
| 7 | Handover is a screen Ama sees, but it talks about her in the third person ("What Ama was shown", "What she wants"). The 3-minute wait isn't marked "example" (the overdraft cost is). | Talk to us | Trust, Clarity | "What we'll share with our team", "What you've seen", "What you asked for". Add "(example)". | S |
| 8 | "Pay another way" leads to "No problem. Nothing else to do here." and then the heads-up offer, at her lowest point. It doesn't say the €42.60 wasn't charged. | Pay another way | Retain (ask at the peak), Trust | "Nothing was charged for this €42.60. Pay with cash or another card." Keep the heads-up offer on Done only. | S |
| 9 | Lock-screen wallpaper: a Labrador in sunglasses reads as a meme. It pulls the eye from the push in the frame that opens your story. | Lock screen, F | Clarity (selective attention), Story | Use a calm, low-detail photo, or blur and dim this one a lot. If you keep it, frame it as "this is Ama's phone". | S |
| 10 | The heads-up has no number: "when your balance gets **low**". | Done, Settings | Trust (every number has a label) | "When Current drops below €50 (example)", editable in Settings. | S |

## Fix before Wednesday (small, high impact)

- Items 1 to 10: all copy or CSS, roughly an hour together.
- **Deck frames:** the committed frames had the old green accent, no logo and no wallpaper. They were being regenerated in the working tree at 09:28 (uncommitted). Check all 14 in `frames/index.html` against the live app, then commit. [Story]
- **Reason not stated (scenario 8):** there's a stray divider under "This payment". [Clarity]
- **Face ID overlay:** two "Talk to us" links show at once (one in the overlay, one dimmed behind it). Keep one. [Clarity]
- **PIN (scenario 7):** no context and no way back. Add "Enter your PIN to move €25", a Cancel, and the tries left after a miss. [Trust]
- **Send button:** the dashed border reads as broken. Use a muted solid fill. [Clarity: signifiers]

## Say it in the room (trade-offs to defend)

- **Face ID on a move between her own accounts.** PSD2 strong authentication doesn't require it between her own accounts at the same bank. You chose it as good friction (28% trust "a security check"). Say so before they ask. [Review]
- **Three success signals** (Face ID tick, "€25 moved" on the button, Done tick) add about a second. Defend it as honest labour perception: Wise shows the money moving (Cases #01). Or offer to trim it.
- **Undo after paying.** If she pays at the till and then taps Undo, Current goes overdrawn. Answer: Undo goes away once a card payment uses the money. [Review: undo]
- **"Pay another way" as primary in credit-only** is your best ethics moment: the no-cost option first, plus "You don't have to use credit". [Pricing]
- **Merchant side.** The bank can't re-run the payment; the cashier does. Visa sees the retry authorisation (same card, same merchant, within 10 minutes), which is how the main metric gets measured for real. Splitting the bill (€18.20 card, the rest cash) is a "next" idea. [Challenge: senior bar, Framing]
- **Scale and latency.** About 22M "not enough money" declines a year (54.7% of 40M). The push must land within seconds of the decline, or she has given up. The AI runs only when she asks, which keeps cost and risk low. [Review]
- **Languages.** Only French has an example (C10), and number formats change too (42,60 €). It's in "Later". [Clarity: edge cases]

## What works (defend it)

- **The money card is the best thing in the build.** Payment, then In Current, then held for Netflix, then Available, then Still needed. It answers "Why? I have money" before she asks, with cause next to effect [Clarity]. The title is the reason (the 35% trust driver).
- **One primary per screen.** The cost is in the button label ("free") [Pricing: feedforward]. Actions sit in thumb reach at 52px.
- **Credit is honest.** It's never first or pre-selected, it's hidden when she isn't eligible, and the cost shows before the tap. It passes the regret test [Pricing].
- **The AI says it's AI** (header label and an off switch). C12, "I'm not sure, and I don't want to guess", then the facts and a person, is Intent → Context → Guidance → Action → Escalation done right [Trust].
- **The heads-up becomes a switch once she answers.** Her choice stays visible, it's asked once, and only after the win [Retain; Cases #29 LinkedIn, #49 Hopper].
- **Errors say what's still true.** E1: "no money moved". E4 refuses to guess [Trust].
- **Motion is calm.** Every duration is tuned to 300ms or less in `motion.css`. There's no shake on the decline, and reduced motion is respected [Motion].
- **Accessibility:** no target under 48px, 17px body text, grey text about 6.5:1 contrast.

## The demo panel as a story device [Story, Challenge]

- Open with the panel closed and play Ama's moment as she lives it. Then press D: "Here's what was happening underneath." That's your turn. The trace makes "rules for facts, AI for judgement" visible.
- The trace is on the left and the panel on the right, so eyes split. Point with the cursor while you explain each reply.
- The Events tab is your metrics slide, live. End scenario 1 on the "Time to fix" and "Fixed: yes" tiles and say the main metric out loud.

## Later

- Show Ama, not just the presenter, what each reply was based on ("Based on your Current balance and pending payments") [Trust: Context].
- A responsive web version (24% of customers) and decline reasons H to K.
- A diary study: does the heads-up prevent a repeat decline, or just add noise? [Framing]
