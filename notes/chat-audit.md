# Chat sheet audit: live chat and direction C (28 Nov)

**Verdict:** apply direction C, with the fixes below. The dock, the round send and the sender labels help Ama. Two parts hurt her: "Talk to us" shrinks into a subtitle, and the taller sheet gains almost no room.

How I checked: the docs, the critique, the chat code, the three mockups, and the live app driven with Playwright (scenarios 1 to 5, 8, E5, typed distress, French, off topic, assistant off, reopen, keyboard only).

Skill tags: **[Clarity]** interface-clarity-and-attention, **[Trust]** trust-data-and-ai-communication, **[Review]** design-decision-review, **[Cases]** product-case-study-library, **[Retain]** retention-habits-and-offboarding, **[Onboard]** onboarding-and-activation, **[Pricing]** pricing-conversion-and-ethics, **[Framing]** product-framing-and-research, **[Challenge]** design-challenge-playbook, **[Story]** storytelling, **[Motion]** transitions-polish, **[Writing]** mobbin:plain-writing.

## Top 10, ranked by impact on Ama and on the interview

| # | Issue | Where | Skill | Fix | Effort |
|---|---|---|---|---|---|
| 1 | Tapping "Show the pending payment" or "Overdraft details" adds a card that opens **below the fold**, under the footer. Ama sees only her own bubble, so it looks like nothing happened. The "What went wrong?" row has the same bug: "Didn't help" is hidden. Auto-scroll runs on `messages.length` before the card unfolds, and the reason row adds no message. | Live chat, scenarios 2 and 3 | Clarity (feedback loop) | Scroll to the bottom whenever the list's content grows (a ResizeObserver on `.chat-list`), not only when a message is added. | S |
| 2 | In C, "Talk to us" becomes a grey 15px line under the name, about 24px tall. It reads as status text ("Online"), not a button, and misses the 48px rule. A person is a hard rule and a trust driver (15%). | C header | Clarity (signifiers, Fitts), Trust (escalation) | Keep logo and name on the left. Put "Talk to us" as a real 48px button on the right, beside the X, as it is today. | S |
| 3 | Keyboard focus drops to the page body after a chip is pressed. The chips are disabled while the reply loads, so the focused chip vanishes. A screen-reader or keyboard user loses their place mid-conversation. | Live chat, every chip | Clarity (accessibility) | Use `aria-disabled` and ignore taps while busy instead of `disabled`, or move focus to the first new chip when the reply lands. | S |
| 4 | In C every AI reply gets the logo and "Clarium Assistant (AI)". If "Safety step from Clarium" keeps the same small grey style, the one label that matters blends in. | C, fraud reply C6 | Trust (fixed rule vs AI) | Give the safety label its own icon (a lock, not the AI logo) and a different tint on that bubble. | S |
| 5 | The round send in C: the arrow looks the same enabled and disabled (grey on grey), the circle is about 44px, and the icon needs a name. | C message field | Clarity (signifiers), accessibility | `aria-label="Send"`. Accent fill with a white arrow when there is text, grey when empty. 48px hit area, even if the drawn circle is 40px. | S |
| 6 | Chip text is still 15px (the critique flagged it). Body text is 17px. While a reply loads, chips turn dashed, which reads as broken for about a second. | Live chat and C dock | Clarity (contrast, readability) | Chips at 17px; they still wrap to two rows. While busy, keep them solid and dim the text slightly instead of dashing them. | S |
| 7 | The taller sheet starts at about 104px, against 118px live: about 14px more room. It hides the Clarium header and settings gear behind the sheet. Not worth the change. | C sheet | Review (cut, don't add), Clarity | Keep today's 86% height. Spend the effort on the dock and header instead. | S |
| 8 | Fraud gives three equal chips. "Freeze with Face ID" is the safe action but has the same weight as "It was me after all". | C6 chips | Review (one primary), Trust | Make "Freeze with Face ID" the one filled chip in the accent; leave the other two as they are. | S |
| 9 | Two replies name an action with no button. C13 says "pay another way" but offers Move money and Talk to a person. C14 says "try again" with no Try again. | E5 and scenario 8 | Clarity (feedforward), Trust | Add a "Pay another way" chip to C13 (still 3 options). For C14, keep the words and say Try again lives on the decline screen. Update the script first, since copy is word for word. | S |
| 10 | Sender labels on every reply cost about 30px each, and the header already says the same name. | C thread | Clarity (cognitive load), Trust (AI disclosure) | Keep them, compact: one line, 15px, 16px icon. They carry the AI vs safety story (#4), which is worth 30px. | S |

## Fix when applying C (small, do now)

- Items 1 to 6, 8 and 10. About an hour together; all CSS or a few lines in `ChatSheet.jsx` and `useChat.js`.
- Keep the `<h2>` sheet title as the focus target on open; make the header logo `alt=""` so it isn't read twice. [Clarity]
- Motion: the dock should not animate when chips change. Panel open 300ms and close 250ms already follow open/close asymmetry; leave them. [Motion]

## Say it in the room (trade-offs to defend)

- **Chips docked, not in the thread.** A and B scroll the options away; the spec says chat buttons are always visible. At a till, the next step must never need a scroll. [Review, Challenge]
- **"Safety step from Clarium" is the visible line between rules and AI.** Fraud words skip the model. Show the trace beside it: "Escalation: fraud → person, AI skipped". This is the moment to say "rules for facts, AI for judgement". [Trust, Story]
- **"Was this helpful?" sits under the safety step too.** Defend it as rating the step, not the AI, or drop it there. An interviewer may ask. [Trust]
- **Why a chat at all?** It only answers what she asks; the fix never depends on it. Turn the assistant off live: "Ask a question" goes, the fix stays. [Framing, Onboard]
- **Chip vs typed.** Most people will tap. Measure the typed share and the C11/C12 rate; a high unclear rate means the chips are missing a question. [Framing]
- **Costs in chat.** C3 in credit-only leads with "costs nothing from us" and "You don't have to use credit". It passes the regret test. [Pricing]
- **Speed.** About 1s of thinking lines, then words at 25ms each: honest labour, not a fake wait (Wise, Cases #01). [Trust, Cases]

## Later

- Overdraft details card in chat still says "19.9% a year", not an APR with the total to repay. Same gap the critique raised for the confirm screen. [Pricing]
- Ama doesn't see what each reply was based on. A small "Based on your Current balance and pending payments" under replies would move Context out of the trace into her view. [Trust]
- Closing and reopening keeps the history and scroll position. Good; when she comes back after Done, the chat could end with one line of what changed ("€25 moved. Try your card again."). [Retain: end on a high]

## What already works (defend it)

- Chips wrap to two rows, so "It was me after all" is always visible (critique #2 fixed).
- "Safety step from Clarium" sits above C6 (critique #6 fixed).
- The "No" reason row (Wrong answer · Not what I asked · Didn't help) is the ColdTrace loop, with every target at 48px.
- C12 and C13 refuse to guess and still give facts and a person. E5 shows no number anywhere.
- Thinking lines say what it reads; the thread is one polite live region.
- Focus lands on the sheet title on open; Escape closes; history survives close and reopen.
- Assistant off: same fixes, buttons only.

## What a Visa interviewer will probe

1. How do you stop the AI showing a wrong number? (Output check against the data, else C12. Show it in the trace.)
2. What happens when the AI is unsure twice? (C12, a person, context passed on.)
3. How does Ama know the fraud step isn't the AI? (The label, item 4.)
4. What does the person on the other end see? (The handover card, in "you" words.)
5. How would you measure the assistant? (Helpful rate, wrong numbers at zero, handovers, typed vs chip.)
6. Is it accessible? (48px, 17px, focus order. Fix item 3 before Thursday so the answer is yes.)
