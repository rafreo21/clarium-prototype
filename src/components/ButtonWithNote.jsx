import { useId } from 'react';

// A one-line button with a small caption right under it (a cost, or how long
// an undo lasts). The caption is part of the button's description, so a
// screen reader reads it with the button.
export default function ButtonWithNote({ className, onClick, label, note }) {
  const id = useId();
  return (
    <div className="btn-group">
      <button type="button" className={`btn ${className}`} onClick={onClick} aria-describedby={id}>
        {label}
      </button>
      <p id={id} className="btn-note">
        {note}
      </p>
    </div>
  );
}
