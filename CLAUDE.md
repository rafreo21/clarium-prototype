# Clarium prototype: rules for Claude Code

This project is a clickable phone prototype for a Visa design interview. Before writing any code, read all three files in `docs/`:

1. `docs/00-project-brief.md`: why it exists and the thinking behind every decision.
2. `docs/01-build-spec.md`: what to build (screens, data, chat rules, scenarios, errors, motion, done checklist).
3. `docs/02-conversation-script.md`: every word the app and the assistant say. Use this copy word for word.

If the docs disagree, the build spec wins for behaviour and the conversation script wins for wording. Section 9d of the build spec lists decisions already agreed. If something is missing, choose the calmest, simplest option and note it in `BUILD-NOTES.md`. Don't invent numbers.

## Hard rules

- React + Vite, one page, no backend, no network calls. All data in one JSON object (build spec section 3).
- Phone frame 390 x 844. Demo panel hidden by default, toggled with the D key. With the panel open, each assistant reply shows its logic trace (build spec section 7).
- The simulated assistant picks replies only by the rules in build spec section 6. Every number comes from the data object.
- The assistant never approves, overrides or unblocks a payment, and never moves money. Money moves only after Face ID.
- Every assistant reply has "Was this helpful? Yes · No". The demo panel has an Events tab that logs every tracked event (build spec 7b).
- Free fix first. Credit never first, never pre-selected, and hidden when `overdraft.eligible` is false. Every option shows its cost.
- "Talk to us" reachable from every screen. With the assistant switched off, everything still works with buttons.
- Motion: transitions.dev skill, free transitions only, placed as in build spec section 2b. Nothing over about 300ms. No confetti, no shake on the decline. Respect `prefers-reduced-motion`.
- Accessible: real buttons, labels, 4.5:1 contrast, 48px touch targets, 17px body text, keyboard works.
- No real bank branding. Clarium's own logo (`src/assets/clarium-logo.png`) and the word mark "Clarium" only (decision 35).

## How to work

- Build in this order, and run the app and check it after each step:
  1. data and phone frame
  2. the 6 happy-path screens
  3. chat sheet and chat rules
  4. demo panel with scenarios 1 to 9 and 0
  5. errors E1 to E5
  6. motion
  7. optional extras: F and G backup moments, then H to K.
- Keep copy in one file (for example `src/copy.js`) so wording is easy to change.
- Keep scenario setup in one file (for example `src/scenarios.js`).
- After each step, tick the matching items in the build spec's done checklist (section 9) in `BUILD-NOTES.md`.
- `npm run dev` must start it. It must also work offline from localhost.
