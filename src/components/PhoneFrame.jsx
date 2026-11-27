import { useEffect, useState } from 'react';

const PHONE_H = 844;
const PHONE_W = 390;
const MARGIN = 48; // breathing room around the phone, in px

// Scale the phone down (never up) so the whole 390 x 844 frame fits the window,
// leaving `reserveWidth` px for the demo panel and trace column when they show.
function useFit(reserveWidth = 0) {
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const update = () => {
      const h = (window.innerHeight - MARGIN) / PHONE_H;
      const w = (window.innerWidth - MARGIN - reserveWidth) / PHONE_W;
      setFit(Math.min(1, h, w));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [reserveWidth]);
  return fit;
}

export default function PhoneFrame({ time, darkStatus = false, reserveWidth = 0, banner = null, children }) {
  const fit = useFit(reserveWidth);
  return (
    <div className="phone-fit" style={{ '--fit': fit }}>
      <div className="phone" role="application" aria-label="Clarium app prototype">
        <div className={`status-bar${darkStatus ? ' status-bar--light' : ''}`}>
          <span aria-label={`Time ${time}`}>{time}</span>
          <span className="notch" aria-hidden="true" />
          <span className="icons" aria-hidden="true">
            <SignalIcon />
            <BatteryIcon />
          </span>
        </div>
        <div className={`screen${banner ? ' has-banner' : ''}`}>
          {banner}
          {children}
        </div>
        <span className={`home-indicator${darkStatus ? ' is-light' : ''}`} aria-hidden="true" />
      </div>
    </div>
  );
}

function SignalIcon() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
      <rect x="0" y="8" width="3" height="4" rx="1" />
      <rect x="5" y="5" width="3" height="7" rx="1" />
      <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
      <rect x="15" y="0" width="3" height="12" rx="1" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg width="26" height="12" viewBox="0 0 26 12" fill="none">
      <rect x="0.5" y="0.5" width="22" height="11" rx="3" stroke="currentColor" opacity="0.5" />
      <rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor" />
      <rect x="24" y="4" width="2" height="4" rx="1" fill="currentColor" opacity="0.5" />
    </svg>
  );
}
