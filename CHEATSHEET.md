# Clarium demo: cheat sheet

**Before the call (5 min).** On the Mac, in Terminal: `cd ~/Documents/clarium-prototype`, then `git pull`, then `npm run dev`. Open **http://localhost:5173** in Chrome, at 100% zoom, with the window at about 1440 × 900. Share that window, not the screen. For a backup that needs no server, run `npm run build:artifact` once, then keep `artifact/clarium.html` open in a second tab (it works with Wi-Fi off).

**Keys** (the demo panel must be open for everything except D; keys do nothing while you type or on the PIN screen)

| Key | Does |
| --- | --- |
| **D** | Show / hide the demo panel (logic trace on the left, scenarios on the right) |
| **1** | Happy path: push → decline (Move €25 · Ask Clarium Assistant · Talk to us) → Move €25 → Face ID → "€25 moved." |
| **2** | Credit only (no savings): Pay another way first, overdraft with its cost. In chat, "I have money" says: pay with cash, another card or your phone wallet (nothing from us), or the overdraft (has a cost). Overdraft details → Use your overdraft (credit) → a Clarium card with the cost → Face ID → "€25 from your overdraft." |
| **3** | "Why? I have money!": thinking states, then the facts (C1). Tap **Move €25 (free)**: a Clarium confirm card in the chat → Face ID → "€25 moved." → the assistant offers automatic top-ups (Set it up opens a rule card in the chat / Not now) |
| **4** | "I didn't make this": freeze the card (C6) → "Your card is frozen." with three ticked lines |
| **5** | AI unsure: two unclear messages ("hmm", "what does that mean") → offers a person (C12) |
| **6** | Transfer fails once (E1): "The transfer didn't go through." with a "No money moved" pill; Try again works |
| **7** | Face ID fails → PIN ("To move €25 from Savings", tries left, Cancel) → 3 wrong PINs → "paused for security" with "No money moved" (E2) |
| **8** | Reason not stated (E4): Try again, Pay another way, Ask Clarium Assistant (C14) · **9** SMS only (tap "Open Clarium" under the text) · **0** Reset |
| **F** / **G** | Backup: fraud block ("Was this you?") / delegated recovery (top-up rule). After the in-chat move on key 3, "Set it up" opens the same rule as a card in the chat |
| **H** / **I** | Optional: gambling block she set (no fix, helpline) / repeated shortfalls ("Money feeling tight?", never credit) |

**Back** on the decline screen opens Transactions; tap the Lidl row to return. **Close (X)** on Done, Card frozen and E2 goes to Transactions. **Demo PIN: 1234** (shown in the panel). The Errors tab switches on E3 (offline banner) and E5 (data can't load). The Events tab shows time to fix.

**Slide 8 (not the happy path).** Open the panel, then:
1. **2**: tap the push. Point out that Pay another way comes first, the overdraft shows its cost, and "You don't have to use credit."
2. **3**: the chat opens by itself. Point at the thinking lines, then the trace on the left: intent, context, checks. Tap Move €25 (free): the card is labelled Clarium, not the assistant, and the trace says "The AI did not act." After Face ID, the offer bridges to G: the agent only acts later, inside a rule she sets.
3. **4**: "I didn't make this payment" → Freeze with Face ID → card frozen. Mention "It was me after all" (never a dead end).
4. If there's time, **5**: two unclear messages → offers a person.
5. If there's time, **6**: Move → Face ID → "The transfer didn't go through." (No money moved) → Try again → Done.

**If the demo fails**
- Something looks stuck: press **0** (reset), or reload the page (⌘R). Every scenario starts fresh.
- The keys don't work: click an empty part of the page first, and check the panel is open (D).
- The page won't load: the dev server stopped. In Terminal, press Ctrl+C, run `npm run dev`, then reload.
- Still broken: switch to the `artifact/clarium.html` tab (no server needed), or the live link.
- Nothing works: carry on with the deck. Every slide has the animated frame of the same moment. Don't debug live; say "I'll walk you through it on the slides."
