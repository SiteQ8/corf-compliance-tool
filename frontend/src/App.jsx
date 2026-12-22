import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import './styles/global.css';
import * as api from './api/client';
import { ENTITY_TYPES, ENGAGEMENT_STATUS, today } from './corf';
import { Loading, Field, Modal } from './components/Parts';
import Dashboard from './components/Dashboard';
import TierCalculator from './components/TierCalculator';
import SoABuilder from './components/SoABuilder';
import Assessment from './components/Assessment';
import RemediationTracker from './components/RemediationTracker';

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toasts" role="status">
        {toasts.map(t => <p key={t.id} className={t.type === 'error' ? 'bad' : ''}>{t.msg}</p>)}
      </div>
    </ToastCtx.Provider>
  );
}

function Notice() {
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem('corf-notice'); } catch { return true; } });
  if (!open) return null;
  const close = () => { try { localStorage.setItem('corf-notice', '1'); } catch { /* shown again next time */ } setOpen(false); };
  return (
    <Modal title="Before you start" submit="I understand" onSubmit={close} onClose={close} only>
      <div className="wide">
        <p>This tool is independent work by Ali AlEnezi. It does not represent the Central Bank of Kuwait, and its scores and the tier it estimates are not an official result.</p>
        <p>What you write is saved in a database file on this machine. The tool has no sign-in, so do not put it on a network other people can reach.</p>
      </div>
    </Modal>
  );
}

function EngagementModal({ existing, onClose, onSave }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: existing?.name || '',
    entity_name: existing?.entity_name || '',
    entity_type: existing?.entity_type || 'bank_kuwaiti',
    assessor: existing?.assessor || '',
    start_date: existing?.start_date || today(),
    status: existing?.status || 'in_progress',
    notes: existing?.notes || '',
  });
  const [saving, setSaving] = useState(false);
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    if (!form.name.trim() || !form.entity_name.trim()) {
      toast('Write the name of the entity and a name for the engagement', 'error');
      return;
    }
    setSaving(true);
    try {
      onSave(existing ? await api.updateEngagement(existing.id, form) : await api.createEngagement(form));
      onClose();
    } catch {
      toast('The engagement was not saved', 'error');
      setSaving(false);
    }
  };

  return (
    <Modal title={existing ? 'Details of the engagement' : 'New engagement'} submit={existing ? 'Save' : 'Create'} busy={saving} onSubmit={save} onClose={onClose}>
      <Field label="Entity"><input value={form.entity_name} onChange={set('entity_name')} placeholder="Demo Bank" dir="auto" autoFocus /></Field>
      <Field label="Kind of entity">
        <select value={form.entity_type} onChange={set('entity_type')}>
          {Object.entries(ENTITY_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label="Name of the engagement"><input value={form.name} onChange={set('name')} placeholder="2026 assessment" dir="auto" /></Field>
      <Field label="Assessor"><input value={form.assessor} onChange={set('assessor')} placeholder="A name or a team" dir="auto" /></Field>
      <Field label="Start date"><input type="date" value={form.start_date} onChange={set('start_date')} /></Field>
      {existing && (
        <Field label="Status">
          <select value={form.status} onChange={set('status')}>
            {Object.entries(ENGAGEMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
      )}
      <Field label="Notes" wide><textarea rows={3} value={form.notes} onChange={set('notes')} placeholder="The scope, and where the evidence is kept" dir="auto" /></Field>
    </Modal>
  );
}

// In the order of the work.
const SCREENS = [
  { id: 'dashboard', label: 'Dashboard', view: Dashboard },
  { id: 'tier', label: 'Risk profile and tier', view: TierCalculator },
  { id: 'soa', label: 'Statement of Applicability', view: SoABuilder },
  { id: 'assessment', label: 'Assessment', view: Assessment },
  { id: 'remediation', label: 'Remediation plan', view: RemediationTracker },
];

function Home({ engagements, onOpen, onNew, onEdit, onDelete }) {
  return (
    <main className="home">
      <header>
        <img src="/mark.svg" width="64" height="64" alt="" />
        <h1>CORF Compliance Tool</h1>
        <p>Assess a bank or a finance company against the Cyber and Operational Resilience Framework of the Central Bank of Kuwait, version 1.0. Everything is saved in a database on this machine.</p>
      </header>

      <section>
        <div className="row">
          <h2>Engagements</h2>
          <button className="btn main" onClick={onNew}>New engagement</button>
        </div>

        {engagements.length ? (
          <ul className="engagements">
            {engagements.map(e => (
              <li key={e.id}>
                <button className="open" onClick={() => onOpen(e)}>
                  <b dir="auto">{e.entity_name}</b>
                  <span dir="auto">{e.name}</span>
                </button>
                <dl>
                  <div><dt>Kind</dt><dd>{ENTITY_TYPES[e.entity_type] || 'Bank'}</dd></div>
                  <div><dt>Status</dt><dd>{ENGAGEMENT_STATUS[e.status] || e.status}</dd></div>
                  <div><dt>Assessed</dt><dd>{e.assessed_count || 0}</dd></div>
                  <div><dt>Open gaps</dt><dd>{e.gap_count || 0}</dd></div>
                </dl>
                <div className="tools">
                  <button className="btn small" onClick={() => onEdit(e)}>Details</button>
                  <button className="btn small bad" onClick={() => onDelete(e)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <h3>No engagements yet</h3>
            <p>An engagement is one assessment of one entity. The work goes in this order.</p>
            <ol>
              <li>The risk profile, eleven questions that estimate the supervisory tier</li>
              <li>The Statement of Applicability, with a reason for whatever does not apply</li>
              <li>The assessment, a level and a compliance figure for each subdomain</li>
              <li>The remediation plan, where each gap has an owner and a date</li>
              <li>The report, as a PDF or an Excel file</li>
            </ol>
          </div>
        )}
      </section>

      <footer>
        <p>Independent work by Ali AlEnezi, which does not represent the Central Bank of Kuwait. The official assessment is made by an assessor the bank has approved.</p>
      </footer>
    </main>
  );
}

function AppInner() {
  const toast = useToast();
  const [engagements, setEngagements] = useState([]);
  const [active, setActive] = useState(null);
  const [page, setPage] = useState('home');
  const [modal, setModal] = useState(null); // 'new', or the engagement being edited
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => api.getEngagements().then(setEngagements), []);

  useEffect(() => {
    refresh()
      .catch(() => toast('The server does not answer. Start it in the backend folder, then reload this page.', 'error'))
      .finally(() => setLoading(false));
  }, [refresh, toast]);

  // a screen opens at its top, wherever the one before it was left
  useEffect(() => { window.scrollTo(0, 0); }, [page, active?.id]);

  const open = e => { setActive(e); setPage('dashboard'); };
  const home = () => { refresh().catch(() => {}); setPage('home'); };

  const saved = e => {
    const edited = modal !== 'new';
    refresh().catch(() => {});
    if (!edited) open(e);
    else if (active?.id === e.id) setActive(e);
  };

  const remove = async e => {
    if (!confirm(`Delete “${e.name}” of ${e.entity_name}? Its results, statement, profile and plan go with it, and this cannot be undone.`)) return;
    try {
      await api.deleteEngagement(e.id);
      setEngagements(p => p.filter(x => x.id !== e.id));
      if (active?.id === e.id) setActive(null);
      toast('Engagement deleted');
    } catch { toast('The engagement was not deleted', 'error'); }
  };

  if (loading) return <Loading>Connecting to the server</Loading>;

  const View = SCREENS.find(s => s.id === page)?.view;

  return (
    <>
      <Notice />
      {modal && <EngagementModal existing={modal === 'new' ? null : modal} onClose={() => setModal(null)} onSave={saved} />}

      {!active || page === 'home' ? (
        <Home engagements={engagements} onOpen={open} onNew={() => setModal('new')} onEdit={setModal} onDelete={remove} />
      ) : (
        <div className="shell">
          <aside><div>
            <button className="brand" onClick={home}>
              <img src="/mark.svg" width="36" height="36" alt="" />
              <span>CORF Compliance Tool</span>
            </button>
            <nav aria-label="Screens">
              {SCREENS.map(s => (
                <button key={s.id} aria-current={page === s.id ? 'page' : undefined} onClick={() => setPage(s.id)}>{s.label}</button>
              ))}
            </nav>
            <button className="back" onClick={home}>All engagements</button>
          </div></aside>

          <main>
            <header className="bar">
              <p><b dir="auto">{active.entity_name}</b><span dir="auto">{active.name}</span></p>
              <div className="tools">
                <button className="btn small" onClick={() => setModal(active)}>Details</button>
                <button className="btn small" onClick={() => api.downloadExcel(active.id)}>Excel report</button>
                <button className="btn small main" onClick={() => api.downloadPDF(active.id)}>PDF report</button>
              </div>
            </header>
            <div className="page">
              <View key={active.id + page} engagement={active} onGo={setPage} />
            </div>
          </main>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}
