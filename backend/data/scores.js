const { CYBER_DOMAINS, OR_DOMAINS, TPRM_DOMAINS } = require('./corf-domains');

const BASELINES = [
  { key: 'cyber', name: 'Cyber Resilience', domains: CYBER_DOMAINS },
  { key: 'or', name: 'Operational Resilience', domains: OR_DOMAINS },
  { key: 'tprm', name: 'Third-Party Risk Management', domains: TPRM_DOMAINS },
];

const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

// A sub domain is left out when the statement of applicability excludes it or its
// whole domain, or when the assessment marks it as not applicable.
const leftOut = (domain, sub, results, statement) =>
  statement[domain.id]?.applicable === 0 ||
  statement[sub.id]?.applicable === 0 ||
  results[sub.id]?.status === 'na';

// The same rule for every average in the tool: a sub domain counts once a level is
// set for it, and never while it is left out.
function average(rows) {
  const inScope = rows.filter(r => !r.out);
  const rated = inScope.filter(r => r.result?.maturity_level > 0);
  return {
    total: inScope.length,
    assessed: rated.length,
    excluded: rows.length - inScope.length,
    avgMaturity: mean(rated.map(r => r.result.maturity_level)),
    avgCompliance: mean(rated.map(r => r.result.compliance_pct)),
  };
}

function summarise(assessments, soaItems) {
  const results = Object.fromEntries(assessments.map(a => [a.subdomain_id, a]));
  const statement = Object.fromEntries(soaItems.map(s => [s.ref_id, s]));
  const all = [];
  const byBaseline = {};
  const byDomain = [];

  for (const b of BASELINES) {
    const ofBaseline = [];
    for (const domain of b.domains) {
      const rows = domain.subdomains
        .filter(sub => !sub.linked)
        .map(sub => ({ sub, domain, result: results[sub.id], out: leftOut(domain, sub, results, statement) }));
      byDomain.push({ id: domain.id, baseline: b.key, section: domain.section, name: domain.name,
        linked: !rows.length, ...average(rows) });
      ofBaseline.push(...rows);
    }
    byBaseline[b.key] = average(ofBaseline);
    all.push(...ofBaseline.map(r => ({ ...r, baseline: b.key })));
  }

  return { overall: average(all), byBaseline, byDomain, rows: all, statement };
}

// An estimate with weights chosen for this tool. frontend/src/components/TierCalculator.jsx
// holds the same table and shows the estimate while the form is filled in.
function tierOf(p) {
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
  return score >= 12 ? 1 : score >= 6 ? 2 : 3;
}

module.exports = { BASELINES, summarise, tierOf };
