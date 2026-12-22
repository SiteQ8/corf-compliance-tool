import { useEffect, useRef } from 'react';

export const Loading = ({ children = 'Loading' }) => <p className="wait" role="status">{children}</p>;

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

// Five steps, filled up to the level.
export function Steps({ value }) {
  const fill = n => `${Math.min(1, Math.max(0, value - n + 1)) * 100}%`;
  return (
    <span className="steps" aria-hidden="true">
      {[1, 2, 3, 4, 5].map(n => <i key={n} style={{ '--fill': fill(n) }} />)}
    </span>
  );
}

export function Meter({ value }) {
  return <span className="meter" aria-hidden="true"><i style={{ width: `${value}%` }} /></span>;
}

export function Field({ label, wide, half, children }) {
  return (
    <label className={wide ? 'field wide' : half ? 'field half' : 'field'}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Modal({ title, onClose, onSubmit, submit, busy, wide, only, onDelete, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className={wide ? 'modal wide' : 'modal'} aria-labelledby="modal-title"
      onCancel={e => { e.preventDefault(); onClose(); }}>
      <form onSubmit={e => { e.preventDefault(); onSubmit(); }} noValidate>
        <h2 id="modal-title">{title}</h2>
        <div className="fields">{children}</div>
        <div className="actions">
          <button className="btn main" disabled={busy}>{busy ? 'Saving' : submit}</button>
          {!only && <button type="button" className="btn" onClick={onClose}>Cancel</button>}
          {onDelete && <button type="button" className="btn bad last" onClick={onDelete}>Delete</button>}
        </div>
      </form>
    </dialog>
  );
}
