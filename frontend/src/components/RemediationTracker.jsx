import { useState, useEffect } from 'react';
import * as api from '../api/client';
import { useToast } from '../App';
import { BASELINES, LEVELS, PRIORITIES, STATUSES, byBaseline, isLate, isOpen, sectionNames } from '../corf';
import { Loading, Field, Modal } from './Parts';

function GapModal({ engagement, domains, results, existing, onClose, onSave, onDelete }) {
  const toast = useToast();
  const [form, setForm] = useState({
    baseline: 'cyber', domain_id: '', domain_name: '', subdomain_id: '', subdomain_name: '',
    gap_description: '', priority: 'medium', owner: '', target_date: '', status: 'open',
    current_maturity: 0, target_maturity: 3, current_compliance: 0, target_compliance: 100, notes: '',
    ...Object.fromEntries(Object.entries(existing || {}).filter(([, v]) => v !== null)),
  });
  const [saving, setSaving] = useState(false);
  const put = values => setForm(p => ({ ...p, ...values }));
  const set = key => e => put({ [key]: e.target.value });
  const count = key => e => put({ [key]: Math.min(100, Math.max(0, Number(e.target.value))) });

  const list = domains[form.baseline].filter(d => d.subdomains.some(s => !s.linked));
  const subs = list.find(d => d.id === form.domain_id)?.subdomains || [];

  const pickSub = e => {
    const sub = subs.find(s => s.id === e.target.value);
    const now = results[e.target.value]; // what the assessment found is filled in
    put({ subdomain_id: e.target.value, subdomain_name: sub?.name || '',
      ...(now ? { current_maturity: now.maturity_level, current_compliance: now.compliance_pct } : {}) });
  };

  const save = async () => {
    if (!form.subdomain_id || !form.gap_description.trim()) { toast('Choose the sub domain and describe the gap', 'error'); return; }
    setSaving(true);
    try {
      onSave(existing ? await api.updateRemediation(engagement.id, existing.id, form) : await api.createRemediation(engagement.id, form));
      onClose();
    } catch { toast('The gap was not saved', 'error'); setSaving(false); }
  };

  const level = (key, from) => (
    <select value={form[key]} onChange={e => put({ [key]: Number(e.target.value) })}>
      {LEVELS.map((name, n) => n >= from && <option key={n} value={n}>{n ? `${n} ${name}` : name}</option>)}
    </select>
  );

  return (
    <Modal title={existing ? 'Edit the gap' : 'New gap'} submit={existing ? 'Save' : 'Add to the plan'} busy={saving} wide onSubmit={save} onClose={onClose} onDelete={existing && onDelete}>
      <Field label="Baseline" half>
        <select value={form.baseline} onChange={e => put({ baseline: e.target.value, domain_id: '', domain_name: '', subdomain_id: '', subdomain_name: '' })}>
          {BASELINES.map(b => <option key={b.key} value={b.key}>{b.name}</option>)}
        </select>
      </Field>
      <Field label="Domain" half>
        <select value={form.domain_id} onChange={e => put({ domain_id: e.target.value, domain_name: list.find(d => d.id === e.target.value)?.name || '', subdomain_id: '', subdomain_name: '' })}>
          <option value="">Choose a domain</option>
          {list.map(d => <option key={d.id} value={d.id}>{d.section} {d.name}</option>)}
        </select>
      </Field>
      <Field label="Sub domain" wide>
        <select value={form.subdomain_id} onChange={pickSub} disabled={!form.domain_id}>
          <option value="">Choose a sub domain</option>
          {subs.map(s => <option key={s.id} value={s.id}>{s.section} {s.name}</option>)}
        </select>
      </Field>
      <Field label="What is missing" wide><textarea rows={3} value={form.gap_description} onChange={set('gap_description')} placeholder="One gap, in words its owner will understand" dir="auto" /></Field>
      <Field label="Priority">
        <select value={form.priority} onChange={set('priority')}>{Object.entries(PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </Field>
      <Field label="Status">
        <select value={form.status} onChange={set('status')}>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </Field>
      <Field label="Owner"><input value={form.owner} onChange={set('owner')} placeholder="A name or a team" dir="auto" /></Field>
      <Field label="Due"><input type="date" value={form.target_date} onChange={set('target_date')} /></Field>
      <Field label="Level now">{level('current_maturity', 0)}</Field>
      <Field label="Level wanted">{level('target_maturity', 1)}</Field>
      <Field label="Compliance now, %"><input type="number" min="0" max="100" value={form.current_compliance} onChange={count('current_compliance')} /></Field>
      <Field label="Compliance wanted, %"><input type="number" min="0" max="100" value={form.target_compliance} onChange={count('target_compliance')} /></Field>
      <Field label="How it will be closed" wide><textarea rows={2} value={form.notes} onChange={set('notes')} placeholder="The steps, and how the result will be checked" dir="auto" /></Field>
    </Modal>
  );
}

export default function RemediationTracker({ engagement }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState({ status: '', priority: '', baseline: '' });
  const [modal, setModal] = useState(null); // 'new', or the gap being edited

  const load = () => api.getRemediation(engagement.id).then(setItems);

  useEffect(() => {
    Promise.all([api.getCorfData(), api.getAssessments(engagement.id), load()])
      .then(([corf, results]) => setData({ domains: byBaseline(corf), names: sectionNames(corf), results: Object.fromEntries(results.map(r => [r.subdomain_id, r])) }))
      .catch(() => toast('The plan could not be loaded', 'error'));
  }, [engagement.id, toast]);

  if (!data) return <Loading />;

  const remove = async g => {
    if (!confirm('Take this gap out of the plan? This cannot be undone.')) return;
    try { await api.deleteRemediation(engagement.id, g.id); setItems(p => p.filter(i => i.id !== g.id)); setModal(null); }
    catch { toast('The gap was not deleted', 'error'); }
  };

  const setStatus = async (g, status) => {
    try { const row = await api.updateRemediation(engagement.id, g.id, { status }); setItems(p => p.map(i => (i.id === g.id ? row : i))); }
    catch { toast('The status was not saved', 'error'); }
  };

  const shown = items.filter(g => Object.entries(filter).every(([k, v]) => !v || g[k] === v));
  const open = items.filter(isOpen);
  const filters = [
    ['priority', 'Every priority', Object.entries(PRIORITIES)],
    ['status', 'Every status', Object.entries(STATUSES)],
    ['baseline', 'Every baseline', BASELINES.map(b => [b.key, b.name])],
  ];

  return (
    <>
      {modal && <GapModal engagement={engagement} {...data} existing={modal === 'new' ? null : modal} onClose={() => setModal(null)} onDelete={() => remove(modal)}
        onSave={() => load().catch(() => toast('The plan could not be loaded', 'error'))} />}

      <div className="row">
        <div>
          <h1>Remediation plan</h1>
          <p className="intro">The gaps the assessment found, each with an owner, a date and the level it should reach.</p>
        </div>
        <button className="btn main" onClick={() => setModal('new')}>New gap</button>
      </div>

      {items.length > 0 && (
        <div className="controls">
          <p className="sum">{open.length} open, {open.filter(isLate).length} past the date, {items.filter(g => g.status === 'completed').length} closed</p>
          {filters.map(([key, every, options]) => (
            <select key={key} aria-label={every} value={filter[key]} onChange={e => setFilter(p => ({ ...p, [key]: e.target.value }))}>
              <option value="">{every}</option>
              {options.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          ))}
        </div>
      )}

      {!items.length ? (
        <div className="empty">
          <h2>No gaps yet</h2>
          <p>When a sub domain is below the level it should reach, add what is missing here, with an owner and a date.</p>
        </div>
      ) : !shown.length ? <p className="wait">No gap matches these choices.</p> : (
        <div className="scroll">
          <table className="gaps plan">
            <thead><tr><th>Section</th><th>Gap</th><th>Priority</th><th>Owner</th><th>Due</th><th>Level</th><th>Status</th><th><span className="only-read">Edit</span></th></tr></thead>
            <tbody>
              {shown.map(g => (
                <tr key={g.id} className={isOpen(g) ? '' : 'out'}>
                  <td className="ref">{data.names[g.subdomain_id] || g.subdomain_id}</td>
                  <td><p dir="auto">{g.gap_description}</p>{g.notes && <p className="note" dir="auto">{g.notes}</p>}</td>
                  <td className={`priority ${g.priority}`}>{PRIORITIES[g.priority]}</td>
                  <td dir="auto">{g.owner || 'No owner'}</td>
                  <td className={isLate(g) ? 'date bad' : 'date'}>{g.target_date || 'No date'}{isLate(g) && ', late'}</td>
                  <td>{g.current_maturity} to {g.target_maturity}</td>
                  <td>
                    <select value={g.status} aria-label="Status" onChange={e => setStatus(g, e.target.value)}>
                      {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </td>
                  <td className="edit"><button className="btn small" onClick={() => setModal(g)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
