# Prompts for Claude Code

Paste these one at a time. Wait for each step to finish and check it in the browser before pasting the next one.

---

## Before you start (once, in Terminal)

```
mkdir clarium-prototype
cd clarium-prototype
```

Copy `CLAUDE.md` and the `docs` folder from this kit into `clarium-prototype`. Then start Claude Code there:

```
claude
```

---

## Prompt 1: set up and read everything

```
This folder is a prototype for a Visa design interview. Read CLAUDE.md, then read all three files in docs/ in full: 00-project-brief.md, 01-build-spec.md and 02-conversation-script.md. Don't write code yet.

Then:
1. Run: npx skills add Jakubantalik/transitions.dev
   and confirm the transitions.dev skill is installed.
2. Tell me back, in 10 short bullet points, what you're building, the hard rules, and the build order.
3. List anything in the docs that's unclear or that disagrees with itself. Don't guess; ask me.
```

## Prompt 2: data, phone frame and happy path

```
Step 1 and 2 of the build order.

Scaffold React + Vite. Put the data object from build spec section 3 in src/data.js, and all copy from the conversation script in src/copy.js.

Build the 390 x 844 phone frame centred on a grey page, and the 6 happy-path screens from build spec section 4: lock screen push (S1), decline screen, confirm (with the amount stepper and "You need €24.40"), simulated Face ID (about 1 second), done ("€25 moved. You can try your card again now." plus Undo), and the after-the-win alert offer.

Use the copy word for word. Check the numbers add up: 48.20 minus 30 = 18.20, 42.60 minus 18.20 = 24.40.

Run it, click through the whole happy path, and confirm it takes under 30 seconds. Write what's done in BUILD-NOTES.md.
```

## Prompt 3: chat sheet and the assistant's rules

```
Step 3. Build the chat as a bottom sheet over the decline screen (screen 8), opened by "Ask a question".

Start with the opening line and its three buttons. Quick-reply buttons are always visible; typing is optional.

Implement the 12 intents from build spec section 6 exactly, in that order, first match wins, on lower-cased input. Each intent shows its reply (C1 to C12 from the conversation script) and does its "Then" action. C12 fires on the second unclear message in a row. Under every assistant reply add "Was this helpful? Yes · No" (text buttons).

Build the handover screen (9), the card frozen screen (10) and Settings > Assistant (11).

Test every intent by typing a trigger word, and list the results in BUILD-NOTES.md. Confirm the assistant never shows a number that isn't in data.js.
```

## Prompt 4: demo panel and scenarios

```
Step 4. Build the demo panel on the right, hidden by default and toggled with the D key.

It switches scenarios 1 to 9 and 0 (reset), exactly as in build spec section 7, with keyboard shortcuts 1 to 9 and 0 when the panel is open. Add the "Assistant on/off" toggle. When off: no "Ask a question", no chat, but every fix still works with buttons.

Scenario 2 (credit only): savings = 0. Pay another way comes first, the overdraft shows its cost and is never pre-selected, with "You don't have to use credit." If overdraft.eligible is false, the overdraft option disappears completely. Add a small "eligible" switch in the panel so I can show both.

Scenario 9 starts on the SMS screen (7) with copy S2.

Also build the logic trace from build spec section 7: when the panel is open, each assistant reply shows a card beside the phone with Intent, Context, Guidance, Action, Escalation and Checks, read straight from the chat rules and data. For fraud it says "Escalation: fraud → person, AI skipped". Hidden when the panel is closed.

Also add an Events tab to the panel that logs every event in build spec section 7b live, with seconds since the decline, and shows time to fix at the top.

Test all 10 scenarios, the trace and the events log, and write the results in BUILD-NOTES.md.
```

## Prompt 5: errors

```
Step 5. Build errors E1 to E5 from build spec section 8, with copy from the conversation script:
- E1: transfer fails. "No money moved", with Try again, Pay another way and Talk to us. Triggered by scenario 6.
- E2: Face ID fails, falls back to PIN, and after 3 tries locks and offers a person. Triggered by scenario 7.
- E3: an offline banner. Add a switch for it in the demo panel.
- E4: reason not stated. S3 copy. Triggered by scenario 8.
- E5: data can't load. C13 copy, and the move-money button still works. Add a switch for it in the demo panel.

Confirm "Talk to us" can be reached from every screen, including every error.
```

## Prompt 6: motion with transitions.dev

```
Step 6. Use the transitions.dev skill (free transitions only) to add motion exactly as mapped in build spec section 2b.

The main ones:
- Toast for the push.
- Page side-by-side between screens.
- Texts reveal on the decline reason.
- Skeleton loader while the reason loads.
- Text states swap on the Move button.
- Number subtle change when the balance updates to €43.20.
- Success check on Face ID and Done.
- Panel reveal for the chat.
- Thinking states ("Checking your balance…", "Checking pending payments…") before each assistant reply.
- Streaming text for replies.
- Accordion for overdraft details.
- Icon swap when the card freezes.
- Toggle in Settings.
- Tabs sliding in the demo panel.

Rules:
- Calm, not celebratory.
- Nothing over about 300ms.
- No shake on the decline. The only shake is on a wrong PIN.
- One thing moves at a time.
- With prefers-reduced-motion on, every transition becomes a simple fade.

The happy path must still finish in under 30 seconds. Tell me which transition you used where, and anything you swapped and why.
```

## Prompt 7 (optional): backup moments

```
Optional extras from build spec section 9b.

Key F: the suspected fraud block, 3 screens ("Was this you?", then Yes with Face ID and "We're checking it now", or No with "card frozen, new card on its way").

Key G: delegated recovery, 3 screens (set the rule once with a €25 / €50 / €100 limit, the "We moved €25" notification with Undo, and Settings › Automatic top-ups).

Copy is in the conversation script under "Backup slide lines".
```

## Prompt 8 (optional, only if time): other decline reasons

```
Optional, from build spec section 9c.

Add four demo scenarios using the "Other decline reasons" table in the conversation script, each with the same pattern (reason as the title, one fix with Face ID, plus Pay another way and Talk to us):
- H: extra authentication
- I: frozen card (unfreeze)
- J: online payments switched off
- K: credit card at its limit
```

## Prompt 9: final check before the dry run

```
Go through the done checklist in build spec section 9, item by item. For each one, test it in the running app and mark it pass or fail in BUILD-NOTES.md with one line of proof. Fix anything that fails.

Then check:
- every number on every screen against data.js
- every line of copy against the conversation script (word for word)
- contrast at 4.5:1
- keyboard-only use
- that it reads well screen-shared over Teams at 100% zoom.

Finally, give me a short list of how to run it and which keys do what, so I can keep it next to me while I present.
```

---

## Tips

- If Claude Code goes off track, say: "Re-read CLAUDE.md and the build spec section for this step, then fix it."
- If a transitions.dev transition looks wrong, ask for "the nearest free transition in the library" rather than a custom one.
- For your SVG frames for the deck: once it works, take screenshots of each screen at 390 x 844, or ask Claude Code to export each screen as an SVG.
