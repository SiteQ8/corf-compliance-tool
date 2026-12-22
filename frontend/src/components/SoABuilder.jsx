import { useState, useEffect, useRef } from 'react';
import * as api from '../api/client';
import { useToast } from '../App';
import { BASELINES, byBaseline } from '../corf';
import { Loading } from './Parts';

export default function SoABuilder({ engagement }) {
  const toast = useToast();
  const [domains, setDomains] = useState(null);
  const [rows, setRows] = useState({});
  const [marked, setMarked] = useState({}); // set as not applicable in the assessment itself
  const [onlyOut, setOnlyOut] = useState(false);
  const timers = useRef({});
  const waiting = useRef({});

  useEffect(() => {
    Promise.all([api.getCorfData(), api.getSoa(engagement.id), api.getAssessments(engagement.id)])
      .then(([corf, soa, results]) => {
        setRows(Object.fromEntries(soa.map(r => [r.ref_id, { applicable: r.applicable !== 0, justification: r.justification || '' }])));
        setMarked(Object.fromEntries(results.filter(r => r.status === 'na').map(r => [r.subdomain_id, r])));
        setDomains(byBaseline(corf));
      })
      .catch(() => toast('The statement could not be loaded', 'error'));
  }, [engagement.id, toast]);

  // A reason still waiting to be saved goes out when the screen is left.
  useEffect(() => () => Object.values(waiting.current).forEach(send => send()), []);

  if (!domains) return <Loading />;

  const applies = id => rows[id]?.applicable !== false && !marked[id];
  const reason = id => rows[id]?.justification || '';

  const save = async (id, level, baseline, row) => {
    try { await api.upsertSoa(engagement.id, id, { ref_level: level, baseline, ...row, justification: row.justification || null }); }
    catch { toast('The last change to the statement was not saved', 'error'); }
  };

  const toggle = (id, level, baseline) => {
    const row = { applicable: !applies(id), justification: reason(id) };
    setRows(p => ({ ...p, [id]: row }));
    save(id, level, baseline, row);
    if (marked[id] && row.applicable) {
      api.upsertAssessment(engagement.id, id, { ...marked[id], status: 'applicable' }).catch(() => toast('The assessment was not updated', 'error'));
      setMarked(({ [id]: _, ...rest }) => rest);
    }
  };

  const write = (id, level, baseline, justification) => {
    const row = { applicable: false, justification };
    setRows(p => ({ ...p, [id]: row }));
    clearTimeout(timers.current[id]);
    waiting.current[id] = () => { delete waiting.current[id]; clearTimeout(timers.current[id]); save(id, level, baseline, row); };
    timers.current[id] = setTimeout(waiting.current[id], 500);
  };

  const all = BASELINES.flatMap(b => domains[b.key].flatMap(d => d.subdomains.filter(s => !s.linked).map(s => ({ d, s }))));
  const out = all.filter(({ d, s }) => !applies(d.id) || !applies(s.id));
  const bare = out.filter(({ d, s }) => !(applies(d.id) ? reason(s.id) : reason(d.id)));

  const line = (item, level, b, parentOut) => {
    const yes = applies(item.id);
    return (
      <tr key={item.id} className={[level === 'domain' && 'whole', !(yes && !parentOut) && 'out'].filter(Boolean).join(' ') || undefined}>
        <td className="ref">{item.section}</td>
        <td>{item.name}</td>
        <td>
          {parentOut ? 'Left out with its domain' : (
            <div className="switch" role="group" aria-label={item.name}>
              <button aria-pressed={yes} onClick={() => !yes && toggle(item.id, level, b)}>Applies</button>
              <button aria-pressed={!yes} onClick={() => yes && toggle(item.id, level, b)}>Does not</button>
            </div>
          )}
        </td>
        <td>
          {!yes && !parentOut && <input className={reason(item.id) ? '' : 'needed'} value={reason(item.id)} onChange={e => write(item.id, level, b, e.target.value)}
            placeholder="Write the reason" aria-label={`Why ${item.name} does not apply`} dir="auto" />}
        </td>
      </tr>
    );
  };

  return (
    <>
      <h1>Statement of Applicability</h1>
      <p className="intro">Say what applies to the entity and give a reason for each thing left out. The statement goes to the Central Bank of Kuwait before the assessment.</p>
      <div className="aside">
        <p>Accepted grounds for leaving something out: the entity does not offer the service, the group runs the function centrally, or the law prevents doing it locally. The Central Bank of Kuwait can refuse an exclusion that is not well supported.</p>
      </div>

      <div className="controls">
        <p className="sum">{out.length ? `${out.length} of ${all.length} subdomains left out${bare.length ? `, ${bare.length} still without a reason` : out.length === 1 ? ', with its reason' : ', each with its reason'}` : `All ${all.length} subdomains apply`}</p>
        {(out.length > 0 || onlyOut) && <button className="btn small" aria-pressed={onlyOut} onClick={() => setOnlyOut(p => !p)}>{onlyOut ? 'Show everything' : 'Show what is left out'}</button>}
      </div>

      {BASELINES.map(b => {
        const list = domains[b.key]
          .map(d => ({ d, subs: d.subdomains.filter(s => !s.linked) }))
          .filter(({ d, subs }) => subs.length && (!onlyOut || !applies(d.id) || subs.some(s => !applies(s.id))));
        if (!list.length) return null;
        return (
          <section key={b.key}>
            <h2>{b.name}</h2>
            <div className="scroll">
              <table className="statement">
                <thead><tr><th>Section</th><th>Domain or subdomain</th><th>Applies</th><th>Reason</th></tr></thead>
                <tbody>
                  {list.flatMap(({ d, subs }) => [
                    line(d, 'domain', b.key, false),
                    ...subs.filter(s => !onlyOut || !applies(d.id) || !applies(s.id)).map(s => line(s, 'subdomain', b.key, !applies(d.id))),
                  ])}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}
