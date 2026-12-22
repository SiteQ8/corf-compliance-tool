import { useState, useEffect } from 'react';
import * as api from '../api/client';
import { useToast } from '../App';
import { BASELINES, PRIORITIES, isOpen, isLate, levelName, sectionNames } from '../corf';
import { Loading, Steps, Meter } from './Parts';

const percent = s => (s.assessed ? `${s.avgCompliance.toFixed(0)}%` : '');

export default function Dashboard({ engagement, onGo }) {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([api.getEngagementSummary(engagement.id), api.getRemediation(engagement.id), api.getRiskProfile(engagement.id), api.getCorfData()])
      .then(([summary, gaps, profile, corf]) => setData({ summary, gaps, profile, names: sectionNames(corf) }))
      .catch(() => toast('The dashboard could not be loaded', 'error'));
  }, [engagement.id, toast]);

  if (!data) return <Loading />;

  const { summary: s, gaps, profile, names } = data;
  const open = gaps.filter(isOpen);
  const late = open.filter(isLate).length;

  return (
    <>
      <h1>Dashboard</h1>

      <dl className="figures">
        <div>
          <dt>Maturity</dt>
          <dd>{s.assessed ? s.avgMaturity.toFixed(2) : '0'}<small> of 5</small></dd>
          <dd className="note">{levelName(s.avgMaturity)}</dd>
        </div>
        <div>
          <dt>Compliance</dt>
          <dd>{s.avgCompliance.toFixed(1)}<small>%</small></dd>
          <dd className="note">Average of the sub domains assessed</dd>
        </div>
        <div>
          <dt>Sub domains assessed</dt>
          <dd>{s.assessed}<small> of {s.totalAssessments}</small></dd>
          <dd className="note">{s.excluded ? `${s.excluded} left out by the statement` : 'None left out'}</dd>
        </div>
        <div>
          <dt>Open gaps</dt>
          <dd>{s.gaps}</dd>
          <dd className={late ? 'note bad' : 'note'}>{late ? `${late} past the date` : `${s.resolvedGaps} closed`}</dd>
        </div>
        <div>
          <dt>Supervisory tier</dt>
          <dd>{profile.calculated_tier || '?'}</dd>
          <dd className="note">{profile.calculated_tier ? 'An estimate' : <button className="link" onClick={() => onGo('tier')}>Fill in the risk profile</button>}</dd>
        </div>
      </dl>

      {open.length > 0 && (
        <section>
          <div className="row">
            <h2>Gaps to close first</h2>
            <button className="link" onClick={() => onGo('remediation')}>The whole plan</button>
          </div>
          <div className="scroll">
            <table className="gaps">
              <thead><tr><th>Section</th><th>Gap</th><th>Priority</th><th>Owner</th><th>Due</th></tr></thead>
              <tbody>
                {open.slice(0, 5).map(g => (
                  <tr key={g.id}>
                    <td className="ref">{names[g.subdomain_id]}</td>
                    <td dir="auto">{g.gap_description}</td>
                    <td className={`priority ${g.priority}`}>{PRIORITIES[g.priority]}</td>
                    <td dir="auto">{g.owner || 'No owner'}</td>
                    <td className={isLate(g) ? 'date bad' : 'date'}>{g.target_date || 'No date'}{isLate(g) && ', late'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2>Domains</h2>
        <div className="scroll">
          <table className="domains">
            <thead><tr><th>Section</th><th>Domain</th><th className="count">Assessed</th><th>Maturity</th><th>Compliance</th></tr></thead>
            {BASELINES.map(b => {
              const total = s.byBaseline[b.key];
              return (
                <tbody key={b.key}>
                  <tr className="group">
                    <th colSpan={2} scope="rowgroup">{b.name}</th>
                    <td className="count">{total.assessed} of {total.total}</td>
                    <td>{total.assessed ? total.avgMaturity.toFixed(1) : ''}</td>
                    <td>{percent(total)}</td>
                  </tr>
                  {s.byDomain.filter(d => d.baseline === b.key && !d.linked).map(d => (
                    <tr key={d.id} className={d.total ? '' : 'out'}>
                      <td className="ref">{d.section}</td>
                      <td>{d.name}</td>
                      {d.total ? (
                        <>
                          <td className="count">{d.assessed} of {d.total}</td>
                          <td>{d.assessed ? <span className="score"><Steps value={d.avgMaturity} />{d.avgMaturity.toFixed(1)}</span> : 'Not assessed'}</td>
                          <td>{d.assessed > 0 && <span className="score"><Meter value={d.avgCompliance} />{percent(d)}</span>}</td>
                        </>
                      ) : <><td className="count" /><td colSpan={2}>Left out</td></>}
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
      </section>

      {engagement.notes && (
        <section>
          <h2>Notes</h2>
          <p className="words" dir="auto">{engagement.notes}</p>
        </section>
      )}
    </>
  );
}
