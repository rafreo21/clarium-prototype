import AppScreen from '../components/AppScreen.jsx';
import { CardIcon, LockIcon } from '../components/Icons.jsx';
import { CardToLock } from '../components/Motion.jsx';
import { chat, decline, ui } from '../copy.js';

// Screen 10: card frozen, after "I didn't make this" (C6) and Face ID.
// The C6 after-freeze line, word for word: its first sentence is the heading.
export default function FrozenScreen({ onTalk }) {
  const [first, ...rest] = chat.C6frozen.split(/(?<=\.)\s+/);
  return (
    <AppScreen
      title={first}
      titleId="frozen-title"
      variant="status"
      hero={<CardToLock label={ui.cardFrozen} card={<CardIcon />} lock={<LockIcon />} />}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <p className="body-text">{rest.join(' ')}</p>
    </AppScreen>
  );
}
