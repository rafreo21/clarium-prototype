import { TickList } from './Icons.jsx';
import { backup, EXAMPLES, fix48 } from '../copy.js';

// Card frozen (C6 and F, decision 48): what's already done, as ticked lines.
// The phone number never breaks across lines.
export default function FrozenBody() {
  const [before] = backup.callLine.split(EXAMPLES.phone);
  return (
    <TickList
      items={[
        fix48.frozenTeam,
        fix48.frozenCard,
        <>
          {before}
          <span className="nowrap">{EXAMPLES.phone}</span>.
        </>,
      ]}
    />
  );
}
