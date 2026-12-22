import { useState, useEffect } from 'react';
import * as api from '../api/client';
import { useToast } from '../App';
import { Loading, Field } from './Parts';

const TIERS = {
  1: {
    name: 'High impact', every: 'An assessment every year',
    who: 'Entities the whole system depends on: the largest domestic banks, large branches of foreign banks, and market infrastructures that run national payment, clearing or settlement systems. Oversight is frequent and detailed.',
  },
  2: {
    name: 'Medium impact', every: 'An assessment every 18 months',
    who: 'Mid sized entities of moderate weight in the system, with a substantial presence in the market and complex operations: mid sized banks, some branches of foreign banks, larger exchange companies. More supervisory contact and thematic reviews when needed.',
  },
  3: {
    name: 'Low impact', every: 'An assessment every 2 years',
    who: 'Entities with a limited market share, few customers and a narrow range of services: small exchange companies, specialised finance companies, smaller service providers. A major incident, an emerging risk or a supervisory finding can bring the assessment forward.',
  },
};

const CHOICES = {
  services_breadth: ['Services', [['retail', 'Retail only'], ['retail_corporate', 'Retail and corporate'], ['retail_corporate_investment', 'Retail, corporate and investment'], ['full_service', 'Full service, digital and cross border']]],
  cloud_adoption: ['Use of cloud', [['none', 'None, everything on premises'], ['low', 'Low'], ['medium', 'Medium, a mix of both'], ['high', 'High, cloud comes first']]],
  ai_ml_usage: ['Use of artificial intelligence', [['none', 'None'], ['limited', 'Limited, experiments only'], ['moderate', 'Moderate, some in production'], ['extensive', 'Extensive, in core operations']]],
  third_party_deps: ['Reliance on third parties', [['low', 'Low, mostly in house'], ['medium', 'Medium, some critical services'], ['high', 'High']]],
  cyber_history: ['Findings and incidents', [['clean', 'No material findings'], ['minor_findings', 'Minor findings, closed'], ['material_findings', 'Material findings, still open'], ['incidents', 'Incidents or significant weaknesses']]],
};

// The same table as tierOf in backend/data/scores.js. The weights are this tool's own.
function estimate(p) {
  let score = 0;
  if (p.total_assets > 5000) score += 3; else if (p.total_assets > 1000) score += 2; else if (p.total_assets > 0) score += 1;
  if (p.market_share > 15) score += 3; else if (p.market_share > 5) score += 2; else if (p.market_share > 0) score += 1;
  if (p.customers > 1000) score += 2; else if (p.customers > 100) score += 1;
  if (p.services_breadth === 'full_service') score += 2; else if (p.services_breadth === 'retail_corporate_investment') score += 1;
  if (p.is_fmi) score += 3;
  if (p.cloud_adoption === 'high') score += 2; else if (p.cloud_adoption === 'medium') score += 1;
  if (p.ai_ml_usage === 'extensive') score += 2; else if (p.ai_ml_usage === 'moderate') score += 1;
  if (p.third_party_deps === 'high') score += 2; else if (p.third_party_deps === 'medium') score += 1;
  if (p.cyber_history === 'incidents') score += 3; else if (p.cyber_history === 'material_findings') score += 2; else if (p.cyber_history === 'minor_findings') score += 1;
  return { score, tier: score >= 12 ? 1 : score >= 6 ? 2 : 3 };
}

const BLANK = {
  total_assets: '', market_share: '', branches: '', customers: '', services_breadth: 'retail', is_fmi: false,
  cloud_adoption: 'low', ai_ml_usage: 'none', third_party_deps: 'low', cyber_history: 'clean', cyber_workforce: '', notes: '',
};

export default function TierCalculator({ engagement }) {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.getRiskProfile(engagement.id)
      .then(row => { setSaved(Boolean(row.id)); setForm({ ...BLANK, ...Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null)) }); })
      .catch(() => { toast('The risk profile could not be loaded', 'error'); setForm(BLANK); });
  }, [engagement.id, toast]);

  if (!form) return <Loading />;

  const set = (key, value) => { setSaved(false); setForm(p => ({ ...p, [key]: value })); };
  const number = (key, label, hint) => (
    <Field label={label}>
      <input type="number" min="0" step="any" value={form[key]} placeholder={hint} onChange={e => set(key, e.target.value === '' ? '' : Number(e.target.value))} />
    </Field>
  );
  const choice = key => (
    <Field label={CHOICES[key][0]}>
      <select value={form[key]} onChange={e => set(key, e.target.value)}>
        {CHOICES[key][1].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </Field>
  );

  const save = async e => {
    e.preventDefault();
    try { await api.saveRiskProfile(engagement.id, { ...form, is_fmi: form.is_fmi ? 1 : 0 }); setSaved(true); toast('Risk profile saved'); }
    catch { toast('The risk profile was not saved', 'error'); }
  };

  const { score, tier } = estimate(form);

  return (
    <>
      <h1>Risk profile and tier</h1>
      <p className="intro">Eleven questions about the entity’s inherent risk, and the supervisory tier they point to.</p>

      <div className="profile">
        <form onSubmit={save}>
          <div className="fields">
            {number('total_assets', 'Total assets, in millions of dinars', '2500')}
            {number('market_share', 'Market share, in percent', '7')}
            {number('customers', 'Customers, in thousands', '250')}
            {choice('services_breadth')}
            {choice('cloud_adoption')}
            {choice('ai_ml_usage')}
            {choice('third_party_deps')}
            {choice('cyber_history')}
            <label className="tick wide">
              <input type="checkbox" checked={Boolean(form.is_fmi)} onChange={e => set('is_fmi', e.target.checked)} />
              <span>The central bank has designated it a financial market infrastructure, for payments, clearing or settlement</span>
            </label>
            {number('branches', 'Branches and channels, not counted', '40')}
            {number('cyber_workforce', 'Full time cybersecurity staff, not counted', '20')}
            <Field label="Notes" wide><textarea rows={3} value={form.notes || ''} onChange={e => set('notes', e.target.value)} placeholder="Anything the figures do not show" dir="auto" /></Field>
          </div>
          <div className="actions"><button className="btn main">Save the profile</button>{saved && <span className="note">Saved</span>}</div>
        </form>

        <div className="tier" aria-live="polite">
          <h2>Tier {tier}</h2>
          <p><b>{TIERS[tier].name}</b><br />{TIERS[tier].every}</p>
          <div className="scale" style={{ '--at': `${(score / 22) * 100}%` }} aria-hidden="true">
            <i>{score}</i>
            <span>Tier 3</span><span>Tier 2</span><span>Tier 1</span>
          </div>
          <p className="note">{score} of 22 points. Tier 2 starts at 6 and tier 1 at 12.</p>
          <p>{TIERS[tier].who}</p>
        </div>
      </div>

      <div className="aside">
        <p>This is an estimate, and its weights are this tool’s own. The Central Bank of Kuwait sets the tier from its inherent risk profiling template of 68 criteria, with inputs of its own from supervision, and reviews it when the entity changes. Send the completed template to the bank for the official tier.</p>
      </div>
    </>
  );
}
