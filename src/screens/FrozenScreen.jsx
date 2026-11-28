import AppScreen from '../components/AppScreen.jsx';
import FrozenBody from '../components/FrozenBody.jsx';
import { CardIcon, LockIcon } from '../components/Icons.jsx';
import { CardToLock } from '../components/Motion.jsx';
import { decline, fix48, ui } from '../copy.js';

// Screen 10: card frozen, after "I didn't make this" (C6) and Face ID.
// Same screen as F's "No" (decision 48).
export default function FrozenScreen({ onTalk, onClose }) {
  return (
    <AppScreen
      onClose={onClose}
      title={fix48.frozenTitle}
      titleId="frozen-title"
      variant="status"
      hero={<CardToLock label={ui.cardFrozen} card={<CardIcon />} lock={<LockIcon />} />}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <FrozenBody />
    </AppScreen>
  );
}
