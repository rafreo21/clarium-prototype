# Clarium prototype: design critique (27 Nov, for the Wed 2 Dec dry run)

**Verdict:** strong, honest, well-reasoned. The happy path is clear and calm, and nothing pushes credit. The biggest risks are small inconsistencies an interviewer will spot: stale deck frames, one AI-trust line that contradicts the core promise, a hidden escape option in chat, and an overdraft that doesn't quite add up. Almost all are copy or layout fixes.

How I checked: I read the brief, the spec, the script, BUILD-NOTES and the cheatsheet. I drove the live app at localhost:5173 (scenarios 1 to 9, F, G, E1, E2) and ran a quick audit of font sizes, tap targets and overflow. Skill tags: **[Clarity]** interface-clarity-and-attention, **[Trust]** trust-data-and-ai-communication, **[Review]** design-decision-review, **[Pricing]** pricing-conversion-and-ethics, **[Cases]** product-case-study-library, **[Onboard]** onboarding-and-activation, **[Retain]** retention-habits-and-offboarding, **[Framing]** product-framing-and-research, **[Challenge]** design-challenge-playbook, **[Story]** storytelling, **[Motion]** transitions-polish.

## Top 10, ranked by impact on the interview and on Ama

| # | Issue | Screen | Skill | Fix | Effort |
|---|---|---|---|---|---|
| 1 | The deck frames are out of date. `frames/png` and the SVGs still have the green accent, no logo and the plain lock screen, but the live demo is blue, with the logo and the dog wallpaper. Slides and demo won't match. | All 14 frames | Story, Challenge | Run `npm run frames` again and check `frames/index.html` against the live app. | S |
| 2 | Settings says "It can't move money **without your Face ID**". That suggests it *can* with Face ID, which breaks the core promise. The line also starts lower-case and only lists some of what it reads (the grounding list also has other accounts, overdraft terms and settings). | Settings › Assistant | Trust | "It reads your balances, pending payments, accounts and overdraft terms. It can't move money or approve payments. Only you can, with Face ID." Change the script too. | S |
| 3 | The quick-reply row overflows (506px in a 390px phone), so the third chip is cut off. In fraud (C6) the hidden chip is **"It was me after all"**, your "never a dead end" exit. Chips are also 15px, under your 17px rule. | Chat sheet | Clarity | Let the chips wrap to two rows, or stack them full width at 17px. | S |
| 4 | The overdraft logic has a hole. The data has `limit: 500` and `eligible: true`. If she already had an arranged overdraft, the card wouldn't have been declined. So "Use your overdraft" is really *taking on new credit in one tap*. EU consumer credit rules want the APR (not "19.9% a year"), the total cost, the repayment terms and an affordability check. | Credit only, Overdraft confirm | Pricing, Review | Rename it "Add a €25 overdraft (credit)". Show APR, total to repay and what happens after 30 days. Say "needs a quick check". Rehearse a one-line answer to this. | S copy / M flow |
| 5 | The SMS has a link ("Fix it securely: clarium.example/fix"). Links in bank texts are what smishing copies. A Visa panel will notice this. | SMS (scenario 9) | Trust | Drop the link: "Open the Clarium app, or call the number on the back of your card. We'll never text you a link." | S |
| 6 | The decline screen never shows Savings. Ama is asked to "Move €25 from Savings" without seeing that she has €620, or what will be left. | Decline, Confirm | Clarity (feedforward, juxtaposition) | Add a line under the money card or under the button: "Savings: €620 → €595 after the move". Show the same on Confirm. | S |
| 7 | Handover is customer-facing but talks about her in the third person: "What Ama was shown", "What she wants". The 3-minute wait isn't marked as an example (the overdraft cost is). | Talk to us | Trust, Clarity | "What we'll share with our team", "What you've seen", "What you asked for". Add "(example)" to the wait. | S |
| 8 | "Pay another way" leads to "No problem. Nothing else to do here." and then the heads-up offer, at her lowest point. It doesn't say the €42.60 wasn't charged. | Pay another way | Retain (ask at the peak), Trust | Title: "Nothing was charged for this €42.60 payment. Pay with cash or another card." Keep the heads-up offer for the Done screen only. | S |
| 9 | Fraud replies come from inside the "Clarium Assistant (AI)" sheet, while the trace says "AI skipped". Ama can't tell a fixed safety rule from a generated answer. | Chat, C6 | Trust (escalation) | Mark it as a fixed step: a small "Safety step from Clarium, not the assistant" label above C6, or open the freeze as its own screen. | S |
| 10 | Lock-screen wallpaper. A Labrador in sunglasses reads as a meme. It pulls the eye from the push in the frame that opens your story, and it clashes with "a stressful moment at a till". | Lock screen, F | Clarity (selective attention), Story | Use a calm, low-detail photo (or blur and dim this one a lot). If you keep it, own it as "Ama's phone, a real person", but it's a risk at Visa. | S |

## Fix before Wednesday (small, high impact)

- Items 1 to 3 and 5 to 8 above: all copy or CSS, under an hour together.
- **Reason not stated (scenario 8):** there's a stray divider line under "This payment". Remove it. [Clarity]
- **Heads-up switch:** "when your balance gets **low**" has no number. Say "when Current drops below €50 (example)", editable. [Trust: every number has a label]
- **Face ID overlay:** two "Talk to us" links show at once, one in the overlay and one dimmed behind it. Keep one. [Clarity]
- **PIN screen (scenario 7):** no context and no way back. Add "Enter your PIN to move €25" and a Cancel. Show tries left after the first miss. [Trust]
- **Send button:** the dashed border reads as broken, not disabled. Use a solid, muted fill. [Clarity: signifiers]

## Say it in the room (trade-offs to defend)

- **Face ID on an own-account move.** PSD2 SCA doesn't require it between her own accounts at the same bank. You chose it as good friction (28% trust "a security check"). Say so before they ask. [Review]
- **Three success signals** (Face ID tick, "€25 moved" on the button, the Done tick) add about a second. Defend it as honest labour perception: Wise shows the money moving (Cases #01). Or offer to trim it.
- **Undo after she has paid.** If she retries at the till and then taps Undo, Current goes overdrawn. Have an answer ready: Undo disappears once a card payment uses the money. [Review: undo and reversal]
- **"Pay another way" as primary in credit-only.** It's the honest, no-cost option, not a dark pattern. Pair it with "You don't have to use credit". This is your best ethics moment. [Pricing]
- **Split payment:** ask yourself "why not pay €18.20 by card and the rest in cash?" That's a merchant-side idea worth naming as next. [Framing]
- **The merchant side.** The bank can't re-run the payment, so "Try your card again now" depends on the cashier. Visa can see the retry authorisation (same card, same merchant, within 10 minutes). That's how the main metric is measured for real. Say this; it's Visa's world. [Challenge: senior bar]
- **Scale and latency.** About 22M declines a year are "not enough money" (54.7% of 40M). The push has to land within a few seconds of the authorisation response, or she has already given up. The AI only runs when she asks, which keeps cost and risk low. [Review]
- **Languages.** C10 has a French example only. Number formats change too (42,60 € in France). Say it's in "Later". [Clarity: edge cases]

## What works (defend it)

- **The money card is the best thing in the build.** Payment, then In Current, then held for Netflix, then Available, then Still needed. It answers "why? I have money" before she asks: cause next to effect [Clarity: juxtaposition]. The title is the reason (the 35% trust driver).
- **One primary per screen**, and the €25 cost ("free") is in the button label [Pricing: feedforward]. The actions sit low, in thumb reach, at 52px.
- **Credit is honest.** Not first, not pre-selected, hidden when not eligible, cost shown before the tap. It passes the regret test [Pricing].
- **The AI is disclosed** ("Clarium Assistant (AI)" in the header, an off switch). "I'm not sure, and I don't want to guess" plus the facts plus a person (C12) is Intent → Context → Guidance → Action → Escalation done right [Trust].
- **The heads-up offer turns into a switch once she answers.** Her choice stays visible (recognition over recall), it's asked once, and only after the win [Retain, Cases #29 LinkedIn, #49 Hopper].
- **Errors say what happened and what's still true.** E1 says "no money moved". E4 refuses to guess [Trust].
- **Motion is calm.** Everything is tuned to 300ms or less (the transitions.dev 400 and 500ms defaults are overridden in `motion.css`), there's no shake on the decline, and reduced motion is respected [Motion].
- **Accessibility.** No interactive target under 48px. Body text is 17px. The grey text is about 6.5:1.

## The demo panel as a storytelling device [Story, Challenge]

- Open with the panel **closed**: play Ama's 20 seconds as she lives them. Then press D. That's your turn: "Here's what was happening underneath." The trace makes "rules for facts, AI for judgement" visible.
- The trace is on the left and the panel on the right, so the panel's eyes have to jump. While you're explaining a reply, consider hiding the scenarios side, or point with the cursor.
- The Events tab is your metrics slide made live. Finish scenario 1 on the "Time to fix" and "Fixed: yes" tiles and say the main metric out loud.

## Later

- Show Ama what each reply was based on, not just the presenter: "Based on your Current balance and pending payments" in small text under a reply [Trust: Context].
- A responsive web version (24% of customers) and the four extra decline reasons (H to K).
- A diary study on whether the low-balance heads-up prevents a repeat decline, or just adds noise [Framing].
