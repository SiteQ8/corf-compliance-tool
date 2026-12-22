// Names, levels and small rules shared by the screens.

export const LEVELS = ['Not assessed', 'Initial', 'Ad hoc', 'Baseline', 'Advanced', 'Innovative'];

export const BASELINES = [
  { key: 'cyber', name: 'Cyber Resilience', short: 'Cyber' },
  { key: 'or', name: 'Operational Resilience', short: 'Operational' },
  { key: 'tprm', name: 'Third-Party Risk Management', short: 'Third party' },
];

export const ENTITY_TYPES = {
  bank_kuwaiti: 'Kuwaiti bank',
  bank_foreign: 'Branch of a foreign bank',
  exchange: 'Exchange company',
  finance: 'Finance company',
  epayment: 'Electronic payment company',
  credit_info: 'Credit information company',
  open_banking: 'Open banking service provider',
};

export const ENGAGEMENT_STATUS = { in_progress: 'In progress', completed: 'Completed' };

export const PRIORITIES = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };

export const STATUSES = { open: 'Open', in_progress: 'In progress', completed: 'Completed', accepted_risk: 'Accepted risk' };

export const byBaseline = data => ({ cyber: data.CYBER_DOMAINS, or: data.OR_DOMAINS, tprm: data.TPRM_DOMAINS });

// The section numbers of the document start again in each baseline, so a number
// shown on its own carries the name of its baseline.
export function sectionNames(data) {
  const names = {};
  for (const b of BASELINES) {
    for (const domain of byBaseline(data)[b.key]) {
      names[domain.id] = `${b.short} ${domain.section}`;
      for (const sub of domain.subdomains) names[sub.id] = `${b.short} ${sub.section || domain.section}`;
    }
  }
  return names;
}

// The same rule as backend/data/scores.js: a sub domain counts once a level is set
// for it, and never while it is left out.
export function average(rows) {
  const inScope = rows.filter(r => !r.out);
  const rated = inScope.filter(r => r.result?.maturity_level > 0);
  const mean = pick => (rated.length ? rated.reduce((sum, r) => sum + pick(r.result), 0) / rated.length : 0);
  return {
    total: inScope.length,
    assessed: rated.length,
    excluded: rows.length - inScope.length,
    avgMaturity: mean(r => r.maturity_level),
    avgCompliance: mean(r => r.compliance_pct),
  };
}

// An average between two levels has reached the lower one only.
export const levelName = n =>
  !n ? LEVELS[0] : Number.isInteger(n) ? LEVELS[n] : `Between ${LEVELS[Math.floor(n)]} and ${LEVELS[Math.ceil(n)]}`;

export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const isOpen = gap => gap.status === 'open' || gap.status === 'in_progress';

export const isLate = gap => isOpen(gap) && Boolean(gap.target_date) && gap.target_date < today();
