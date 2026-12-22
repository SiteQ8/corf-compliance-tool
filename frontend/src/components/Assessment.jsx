import { useState, useEffect, useRef, useCallback } from 'react';
import * as api from '../api/client';
import { useToast } from '../App';
import { BASELINES, LEVELS, average, byBaseline } from '../corf';
import { Loading, Field, Steps } from './Parts';

const BLANK = { maturity_level: 0, compliance_pct: 0, status: 'applicable', evidence: '', notes: '' };

function SubDomain({ sub, result, out, reason, onSave, onApply, onReason }) {
  const [form, setForm] = useState({ ...BLANK, ...result });
  const [why, setWhy] = useState(reason || '');
  const [more, setMore] = useState(false);
  const [state, setState] = useState('');
  const timer = useRef(null);
  const waiting = useRef(null);

  // What was typed last is saved even when the screen is left before the pause ends.
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const job = waiting.current;
    if (!job) return;
    waiting.current = null;
    setState('Saving');
    setState(await job() ? 'Saved' : 'Not saved');
  }, []);
  useEffect(() => () => { flush(); }, [flush]);

  const later = job => { waiting.current = job; clearTimeout(timer.current); timer.current = setTimeout(flush, 500); };
  const change = (key, value) => { const next = { ...form, [key]: value }; setForm(next); later(() => onSave(next)); };

  const applies = !out;
  const level = form.maturity_level || 0;

  return (
    <li className={applies ? 'sub' : 'sub out'}>
      <div className="line">
        <div className="what">
          <b>{sub.name}</b>
          <span>Section {sub.section}, {sub.controls} {sub.controls === 1 ? 'control' : 'controls'} from page {sub.page}{state && <em role="status">{state}</em>}</span>
          {applies && level > 2 && form.compliance_pct < 100 && <span className="bad">{LEVELS[level]} needs every control met first</span>}
        </div>

        {applies ? (
          <>
            <div className="levels" role="group" aria-label={`Maturity of ${sub.name}`}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} className={n <= level ? 'full' : ''} aria-pressed={n === level} title={LEVELS[n]}
                  onClick={() => change('maturity_level', n === level ? 0 : n)}>{n}</button>
              ))}
              <span>{level ? LEVELS[level] : 'Choose a level'}</span>
            </div>
            <label className="percent">
              <input type="range" min="0" max="100" step="5" value={form.compliance_pct} aria-label={`Compliance of ${sub.name}, in percent`}
                onChange={e => change('compliance_pct', Number(e.target.value))} />
              <span>{form.compliance_pct}%</span>
            </label>
          </>
        ) : (
          <p className="left">{out === 'domain' ? 'Left out with its domain in the Statement of Applicability' : why || 'Left out, and no reason is written yet'}</p>
        )}

        <div className="tools">
          {out !== 'domain' && <button className="btn small" onClick={() => { setMore(applies); onApply(!applies, why); }}>{applies ? 'Does not apply' : 'Applies'}</button>}
          {out !== 'domain' && <button className="btn small" aria-expanded={more} onClick={() => setMore(p => !p)}>{applies ? 'Evidence' : 'Reason'}</button>}
        </div>
      </div>

      {more && out !== 'domain' && (
        <div className="fields">
          {applies ? (
            <>
              <Field label="Evidence"><input value={form.evidence || ''} onChange={e => change('evidence', e.target.value)} placeholder="A document, a ticket number or a picture" dir="auto" /></Field>
              <Field label="Notes"><input value={form.notes || ''} onChange={e => change('notes', e.target.value)} placeholder="What was seen, and what is missing" dir="auto" /></Field>
            </>
          ) : (
            <Field label="Why it does not apply" wide><input value={why} onChange={e => { setWhy(e.target.value); later(() => onReason(e.target.value)); }} placeholder="For example, the entity does not offer the service" dir="auto" /></Field>
          )}
        </div>
      )}
    </li>
  );
}

export default function Assessment({ engagement }) {
  const toast = useToast();
  const [baseline, setBaseline] = useState('cyber');
  const [domains, setDomains] = useState(null);
  const [results, setResults] = useState({});
  const [statement, setStatement] = useState({});
  const [opened, setOpened] = useState({});
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([api.getCorfData(), api.getAssessments(engagement.id), api.getSoa(engagement.id)])
      .then(([corf, rows, soa]) => {
        const lists = byBaseline(corf);
        setResults(Object.fromEntries(rows.map(r => [r.subdomain_id, r])));
        setStatement(Object.fromEntries(soa.map(r => [r.ref_id, r])));
        setOpened({ [lists.cyber[0].id]: true });
        setDomains(lists);
      })
      .catch(() => toast('The assessment could not be loaded', 'error'));
  }, [engagement.id, toast]);

  if (!domains) return <Loading />;

  const leftOut = (domain, sub) =>
    statement[domain.id]?.applicable === 0 ? 'domain'
      : statement[sub.id]?.applicable === 0 || results[sub.id]?.status === 'na' ? 'sub' : '';

  const save = async (domain, sub, form) => {
    try {
      const row = await api.upsertAssessment(engagement.id, sub.id, { ...form, assessed_by: engagement.assessor || null, baseline, domain_id: domain.id });
      setResults(p => ({ ...p, [sub.id]: row }));
      return true;
    } catch { toast(`Section ${sub.section} was not saved`, 'error'); return false; }
  };

  const apply = async (sub, domain, applies, why) => {
    const before = statement[sub.id];
    setStatement(p => ({ ...p, [sub.id]: { ...before, applicable: applies ? 1 : 0, justification: why } }));
    try {
      await api.upsertSoa(engagement.id, sub.id, { ref_level: 'subdomain', baseline, applicable: applies, justification: why || null });
      if (applies && results[sub.id]?.status === 'na') await save(domain, sub, { ...results[sub.id], status: 'applicable' });
      return true;
    } catch {
      setStatement(p => ({ ...p, [sub.id]: before }));
      toast(`Section ${sub.section} was not saved`, 'error');
      return false;
    }
  };

  const rowsOf = domain => domain.subdomains.filter(s => !s.linked).map(sub => ({ sub, result: results[sub.id], out: leftOut(domain, sub) }));
  const total = average(domains[baseline].flatMap(rowsOf));
  const wanted = search.trim().toLowerCase();
  const match = s => !wanted || s.name.toLowerCase().includes(wanted) || s.section === wanted;
  const shown = domains[baseline]
    .map(d => ({ ...d, subdomains: d.subdomains.filter(s => (s.linked ? !wanted : match(s))) }))
    .filter(d => d.subdomains.length);
  const all = shown.every(d => opened[d.id]);

  return (
    <>
      <h1>Assessment</h1>
      <p className="intro">Set a level and a compliance figure for each sub domain, and keep the evidence beside them. Every change is saved.</p>

      <div className="controls">
        <div className="switch" role="group" aria-label="Baseline">
          {BASELINES.map(b => <button key={b.key} aria-pressed={baseline === b.key} onClick={() => setBaseline(b.key)}>{b.name}</button>)}
        </div>
        <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a sub domain" aria-label="Find a sub domain" />
        <button className="btn small" onClick={() => setOpened(all ? {} : Object.fromEntries(shown.map(d => [d.id, true])))}>{all ? 'Close all' : 'Open all'}</button>
      </div>

      <p className="sum">{total.assessed} of {total.total} assessed{total.assessed > 0 && `, maturity ${total.avgMaturity.toFixed(2)} and compliance ${total.avgCompliance.toFixed(1)}%`}</p>

      {shown.map(domain => {
        const sum = average(rowsOf(domains[baseline].find(d => d.id === domain.id)));
        const isOpened = wanted ? true : Boolean(opened[domain.id]);
        const link = domain.subdomains.find(s => s.linked);
        if (link) return <p key={domain.id} className="linked"><b>{domain.section}</b> {domain.name}: assessed in {link.linkRef}</p>;
        return (
          <section key={domain.id} className="domain">
            <h2>
              <button aria-expanded={isOpened} onClick={() => setOpened(p => ({ ...p, [domain.id]: !p[domain.id] }))}>
                <span className="ref">{domain.section}</span>
                <span className="name">{domain.name}</span>
                <span className="done">{sum.total ? `${sum.assessed} of ${sum.total}` : 'Left out'}</span>
                {sum.assessed > 0 && <span className="score"><Steps value={sum.avgMaturity} />{sum.avgMaturity.toFixed(1)}</span>}
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
              </button>
            </h2>
            {isOpened && (
              <ul>
                {domain.subdomains.map(sub => {
                  const out = leftOut(domain, sub);
                  return (
                    <SubDomain key={sub.id} sub={sub} result={results[sub.id]} out={out} reason={statement[sub.id]?.justification}
                      onSave={form => save(domain, sub, form)}
                      onApply={(applies, why) => apply(sub, domain, applies, why)}
                      onReason={why => apply(sub, domain, false, why)} />
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}

      {!shown.length && <p className="wait">No sub domain has “{search}” in its name.</p>}
    </>
  );
}
