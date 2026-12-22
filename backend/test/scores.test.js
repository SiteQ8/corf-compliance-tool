// The averages and the tier, on entities that do not exist. Run in the backend folder: npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { BASELINES, summarise, tierOf } = require('../data/scores');

const result = (subdomain_id, maturity_level, compliance_pct, status = 'applicable') => ({ subdomain_id, maturity_level, compliance_pct, status });
const left = (ref_id) => ({ ref_id, applicable: 0 });

test('three entities, one in each tier', () => {
  const seagull = { total_assets: 6200, market_share: 18, customers: 1250, services_breadth: 'full_service', cloud_adoption: 'medium', ai_ml_usage: 'moderate', third_party_deps: 'high', cyber_history: 'minor_findings' };
  const paperBoat = { total_assets: 1400, market_share: 4, customers: 60, services_breadth: 'retail_corporate', cloud_adoption: 'high', ai_ml_usage: 'none', third_party_deps: 'high', cyber_history: 'clean' };
  const umbrella = { total_assets: 40, market_share: 1, customers: 90, services_breadth: 'retail', cloud_adoption: 'low', ai_ml_usage: 'none', third_party_deps: 'medium', cyber_history: 'minor_findings' };
  assert.deepEqual([seagull, paperBoat, umbrella].map(tierOf), [1, 2, 3]);
});

test('a tier starts at its own number of points', () => {
  const six = { total_assets: 1400, market_share: 4, cloud_adoption: 'high', third_party_deps: 'medium' };
  assert.equal(tierOf(six), 2);
  assert.equal(tierOf({ ...six, third_party_deps: 'low' }), 3);
  assert.equal(tierOf({ ...six, is_fmi: 1, cyber_history: 'incidents' }), 1);
  assert.equal(tierOf({ ...six, is_fmi: 1, cyber_history: 'material_findings' }), 2);
});

test('a subdomain counts once it has a level', () => {
  const { overall } = summarise([result('CR1.1', 3, 100), result('CR1.2', 2, 50), result('CR1.3', 0, 90)], []);
  assert.equal(overall.total, 93);
  assert.equal(overall.assessed, 2);
  assert.equal(overall.avgMaturity, 2.5);
  assert.equal(overall.avgCompliance, 75);
});

test('what is left out never counts, whether alone or with its domain', () => {
  const rows = [result('CR5.4', 1, 10), result('CR5.5', 1, 10, 'na'), result('TP13.1', 1, 10), result('CR1.1', 3, 100)];
  const { overall, byDomain } = summarise(rows, [left('CR5.4'), left('TP13')]);
  assert.equal(overall.excluded, 6);              // two subdomains, and the four of the domain
  assert.equal(overall.assessed, 1);
  assert.equal(overall.avgMaturity, 3);
  assert.equal(byDomain.find((d) => d.id === 'TP13').total, 0);
});

test('two operational domains point to another baseline and hold nothing of their own', () => {
  const { byDomain } = summarise([], []);
  assert.deepEqual(byDomain.filter((d) => d.linked).map((d) => d.id), ['OR5', 'OR7']);
  assert.equal(BASELINES.flatMap((b) => b.domains).length, 27);
});
