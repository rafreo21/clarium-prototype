import { useMemo, useState } from 'react';
import PhoneFrame from './components/PhoneFrame.jsx';
import { freshData, checkNumbers } from './data.js';

const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

// "Sat 11:42" -> { day: "Saturday", time: "11:42" }
function splitTime(stamp) {
  const [day, time] = stamp.split(' ');
  return { day: DAYS[day] || day, time };
}

export default function App() {
  const [data] = useState(freshData);
  const { day, time } = useMemo(() => splitTime(data.payment.time), [data]);

  const problems = checkNumbers(data);
  if (problems.length) console.warn('Clarium data does not add up:', problems);

  return (
    <main className="stage">
      <PhoneFrame time={time} darkStatus>
        <section className="lock" aria-label="Lock screen">
          <div className="lock-date">{day}</div>
          <div className="lock-time">{time}</div>
        </section>
      </PhoneFrame>
    </main>
  );
}
