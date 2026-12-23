const express = require('express');
const router = express.Router({ mergeParams: true });
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const db = require('../db/database');
const { MATURITY_LEVELS } = require('../data/corf-domains');
const { BASELINES, summarise } = require('../data/scores');

const COVER = '#14271d';
const MAIN = '#1b6847';
const INK = '#12231a';
const SOFT = '#41524a';
const LINE = '#c7d3cb';
const PAPER = '#e9eeea';

const LEVEL = MATURITY_LEVELS.map(l => l.label);
const SHORT = { cyber: 'Cyber', or: 'Operational', tprm: 'Third party' };
const PRIORITY = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
const STATUS = { open: 'Open', in_progress: 'In progress', completed: 'Completed', accepted_risk: 'Accepted risk' };
const ENTITY = {
  bank_kuwaiti: 'Kuwaiti bank', bank_foreign: 'Branch of a foreign bank', exchange: 'Exchange company',
  finance: 'Finance company', epayment: 'Electronic payment company', credit_info: 'Credit information company',
  open_banking: 'Open banking service provider', bank: 'Bank',
};
const SERVICES = { retail: 'Retail', retail_corporate: 'Retail and corporate', retail_corporate_investment: 'Retail, corporate and investment', full_service: 'Full service, digital and cross-border' };
const USE = { none: 'None', low: 'Low', limited: 'Limited', medium: 'Medium', moderate: 'Moderate', high: 'High', extensive: 'Extensive' };
const HISTORY = { clean: 'No material findings', minor_findings: 'Minor findings, closed', material_findings: 'Material findings, still open', incidents: 'Incidents or significant weaknesses' };

const today = () => new Date().toISOString().slice(0, 10);
const isOpen = r => r.status === 'open' || r.status === 'in_progress';
const isLate = r => isOpen(r) && r.target_date && r.target_date < today();

// An average between two levels has reached the lower one only, so it is not named after the nearest.
const between = n => (n % 1 ? `between ${LEVEL[Math.floor(n)]} and ${LEVEL[Math.ceil(n)]}` : LEVEL[n]);
const levelText = s => {
  if (!s.total) return 'Left out';
  if (!s.assessed) return 'Not assessed';
  return s.avgMaturity % 1 ? s.avgMaturity.toFixed(1) : `${s.avgMaturity.toFixed(1)} ${LEVEL[s.avgMaturity]}`;
};

function load(engagementId) {
  const engagement = db.prepare('SELECT * FROM engagements WHERE id = ?').get(engagementId);
  if (!engagement) return null;
  const assessments = db.prepare('SELECT * FROM assessments WHERE engagement_id = ?').all(engagementId);
  const soaItems = db.prepare('SELECT * FROM soa WHERE engagement_id = ?').all(engagementId);
  const gaps = db.prepare(`SELECT * FROM remediation WHERE engagement_id = ?
    ORDER BY CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, target_date IS NULL, target_date`).all(engagementId);
  const profile = db.prepare('SELECT * FROM risk_profiles WHERE engagement_id = ?').get(engagementId);
  const scores = summarise(assessments, soaItems);
  const sections = Object.fromEntries(scores.rows.map(r => [r.sub.id, `${SHORT[r.baseline]} ${r.sub.section}`]));
  return { engagement, gaps, profile, ...scores, sections };
}

// The name of the entity can be in Arabic, and a header takes Latin letters only.
function sendAs(res, type, entity, ext) {
  const name = `CORF report ${entity}.${ext}`;
  const plain = name.replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '').replace(/\s+/g, '-');
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Disposition', `attachment; filename="${plain}"; filename*=UTF-8''${encodeURIComponent(name.replace(/\s+/g, '-'))}`);
}

// PDF

// The fonts that come with every PDF reader hold Latin letters only.
const latin = v => {
  const text = String(v ?? '');
  return /[^\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u20ac]/.test(text) ? 'Written in another script, see the Excel file' : text;
};

const LEFT = 50;
const RIGHT = 545;
const BOTTOM = 780;

function heading(doc, text, room = 90) {
  if (doc.y > 60) doc.y += 22;
  if (doc.y + room > BOTTOM) { doc.addPage(); doc.y = 50; }
  doc.font('Helvetica-Bold').fontSize(14).fillColor(MAIN).text(text, LEFT, doc.y);
  doc.y += 6;
}

function table(doc, columns, rows) {
  const draw = (cells, { bold, color, fill }) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
    const h = Math.max(...columns.map((c, i) => doc.heightOfString(cells[i] || ' ', { width: c.width - 12 }))) + 9;
    if (doc.y + h > BOTTOM) { doc.addPage(); doc.y = 50; head(); doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9); }
    const y = doc.y;
    if (fill) doc.rect(LEFT, y, RIGHT - LEFT, h).fill(fill);
    let x = LEFT;
    columns.forEach((c, i) => {
      doc.fillColor(color || INK).text(cells[i] || '', x + 6, y + 5, { width: c.width - 12, align: c.align || 'left' });
      x += c.width;
    });
    doc.moveTo(LEFT, y + h).lineTo(RIGHT, y + h).lineWidth(0.5).strokeColor(LINE).stroke();
    doc.y = y + h;
  };
  const head = () => { if (columns.some(c => c.title)) draw(columns.map(c => c.title || ''), { bold: true, color: SOFT }); };
  head();
  for (const r of rows) {
    if (r.group) {
      if (doc.y + 44 > BOTTOM) { doc.addPage(); doc.y = 50; head(); }
      const y = doc.y;
      doc.rect(LEFT, y, RIGHT - LEFT, 20).fill(PAPER);
      doc.font('Helvetica-Bold').fontSize(9).fillColor(MAIN).text(r.group, LEFT + 6, y + 6);
      doc.y = y + 20;
    } else draw(r.map(latin), {});
  }
}

router.get('/pdf', (req, res) => {
  try {
    const d = load(req.params.engagementId);
    if (!d) return res.status(404).json({ error: 'Engagement not found' });
    const { engagement: e, overall, byBaseline, byDomain, rows, statement, gaps, profile, sections } = d;

    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true,
      info: { Title: `CORF assessment, ${latin(e.entity_name)}`, Author: latin(e.assessor || '') } });
    sendAs(res, 'application/pdf', e.entity_name, 'pdf');
    doc.pipe(res);

    doc.rect(0, 0, doc.page.width, 150).fill(COVER);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(24).text(latin(e.entity_name), LEFT, 44, { width: 495 });
    doc.fillColor('#b9cbc0').font('Helvetica').fontSize(12).text(latin(e.name), LEFT, doc.y + 4, { width: 495 });
    doc.fillColor('#ffffff').fontSize(10).text(
      [ENTITY[e.entity_type] || e.entity_type, e.assessor && `assessed by ${latin(e.assessor)}`, `report of ${today()}`].filter(Boolean).join(', '), LEFT, 116, { width: 495 });
    doc.y = 172;
    doc.fillColor(SOFT).fontSize(10).text('An assessment against the Cyber and Operational Resilience Framework of the Central Bank of Kuwait, version 1.0, December 2025.', LEFT, doc.y, { width: 495 });

    const open = gaps.filter(isOpen);
    const count = p => open.filter(g => g.priority === p).length;
    heading(doc, 'Summary');
    table(doc, [{ width: 190 }, { width: 305 }], [
      ['Maturity', overall.assessed ? `${overall.avgMaturity.toFixed(2)} of 5, ${between(overall.avgMaturity)}` : 'Not assessed'],
      ['Compliance', overall.assessed ? `${overall.avgCompliance.toFixed(1)}%` : 'Not assessed'],
      ['Subdomains assessed', `${overall.assessed} of ${overall.total}${overall.excluded ? `, and ${overall.excluded} left out` : ''}`],
      ['Supervisory tier', profile?.calculated_tier ? `Tier ${profile.calculated_tier}, an estimate` : 'No profile yet'],
      ['Gaps still open', open.length ? `${open.length}, with ${count('critical')} critical and ${count('high')} high` : 'None'],
      ['Gaps past their date', String(gaps.filter(isLate).length)],
    ]);

    heading(doc, 'Baselines');
    const wide = [{ title: 'Baseline', width: 175 }, { title: 'Assessed', width: 75 }, { title: 'Maturity', width: 110 }, { title: 'Compliance', width: 75 }, { title: 'Left out', width: 60 }];
    const figures = s => [s.total ? `${s.assessed} of ${s.total}` : '', levelText(s), s.assessed ? `${s.avgCompliance.toFixed(1)}%` : '', s.excluded ? String(s.excluded) : ''];
    table(doc, wide, BASELINES.map(b => [b.name, ...figures(byBaseline[b.key])]));

    heading(doc, 'Domains');
    table(doc, [{ title: 'Section', width: 50 }, { title: 'Domain', width: 175 }, { title: 'Assessed', width: 60 }, { title: 'Maturity', width: 90 }, { title: 'Compliance', width: 70 }, { title: 'Left out', width: 50 }],
      BASELINES.flatMap(b => [{ group: b.name }, ...byDomain.filter(x => x.baseline === b.key && !x.linked).map(x => [x.section, x.name, ...figures(x)])]));

    const out = rows.filter(r => r.out);
    if (out.length) {
      heading(doc, 'Left out of the assessment');
      table(doc, [{ title: 'Section', width: 95 }, { title: 'Subdomain', width: 175 }, { title: 'Reason', width: 225 }],
        out.map(r => [sections[r.sub.id], r.sub.name, statement[r.sub.id]?.justification || statement[r.domain.id]?.justification || 'No reason written']));
    }

    if (gaps.length) {
      heading(doc, 'Plan');
      table(doc, [{ title: 'Section', width: 75 }, { title: 'Gap', width: 165 }, { title: 'Priority', width: 50 }, { title: 'Owner', width: 73 }, { title: 'Due', width: 64 }, { title: 'Status', width: 68 }],
        gaps.map(g => [sections[g.subdomain_id] || g.subdomain_id, latin(g.gap_description) + (g.notes ? `\n${latin(g.notes)}` : ''),
          PRIORITY[g.priority] || g.priority, g.owner || '', (g.target_date || '') + (isLate(g) ? '\nlate' : ''), STATUS[g.status] || g.status]));
    }

    heading(doc, 'How the figures are worked out', 70);
    doc.font('Helvetica').fontSize(9).fillColor(INK).text(
      'A subdomain counts once a level is set for it, and maturity and compliance are the averages of the subdomains that count. ' +
      'What the Statement of Applicability leaves out does not count. The tier is an estimate with weights chosen for this tool. ' +
      'The Central Bank of Kuwait sets the tier and accepts or refuses what is left out.', LEFT, doc.y, { width: 495, lineGap: 2 });

    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc.font('Helvetica').fontSize(8).fillColor(SOFT)
        .text('Made with the CORF Compliance Tool, which does not represent the Central Bank of Kuwait.', LEFT, 804, { width: 420, lineBreak: false })
        .text(`Page ${i + 1} of ${pages.count}`, 445, 804, { width: 100, align: 'right', lineBreak: false });
    }
    doc.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Excel

const argb = hex => ({ argb: 'FF' + hex.slice(1).toUpperCase() });
const fill = hex => ({ type: 'pattern', pattern: 'solid', fgColor: argb(hex) });
const BAD = '#a8241b';
const WARN = '#80580d';

function sheet(wb, name, columns) {
  const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = columns.map(([header, key, width]) => ({ header, key, width }));
  const head = ws.getRow(1);
  head.height = 22;
  for (let c = 1; c <= columns.length; c++) {
    const cell = head.getCell(c);
    cell.fill = fill(MAIN);
    cell.font = { bold: true, color: argb('#ffffff') };
    cell.alignment = { vertical: 'middle' };
  }
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

const settle = ws => ws.eachRow((row, i) => { if (i > 1) row.eachCell(c => { c.alignment = { vertical: 'top', wrapText: true }; }); });

router.get('/excel', async (req, res) => {
  try {
    const d = load(req.params.engagementId);
    if (!d) return res.status(404).json({ error: 'Engagement not found' });
    const { engagement: e, overall, byBaseline, rows, statement, gaps, profile, sections } = d;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'CORF Compliance Tool';
    wb.created = new Date();

    const first = wb.addWorksheet('Summary');
    first.columns = [{ width: 34 }, { width: 46 }, { width: 14 }, { width: 14 }, { width: 14 }];
    const title = first.addRow([e.entity_name]);
    title.height = 28;
    title.getCell(1).font = { bold: true, size: 16, color: argb(MAIN) };
    first.addRow([e.name]).getCell(1).font = { color: argb(SOFT) };
    first.addRow([]);
    const open = gaps.filter(isOpen);
    for (const [label, value] of [
      ['Framework', 'CORF version 1.0, Central Bank of Kuwait, December 2025'],
      ['Entity', ENTITY[e.entity_type] || e.entity_type],
      ['Assessor', e.assessor || ''],
      ['Report date', today()],
      ['Maturity, of 5', overall.assessed ? Number(overall.avgMaturity.toFixed(2)) : 'Not assessed'],
      ['Compliance, in percent', overall.assessed ? Number(overall.avgCompliance.toFixed(1)) : 'Not assessed'],
      ['Subdomains assessed', `${overall.assessed} of ${overall.total}`],
      ['Subdomains left out', overall.excluded],
      ['Supervisory tier, an estimate', profile?.calculated_tier ? `Tier ${profile.calculated_tier}` : 'No profile yet'],
      ['Gaps still open', open.length],
      ['Critical gaps still open', open.filter(g => g.priority === 'critical').length],
      ['Gaps past their date', gaps.filter(isLate).length],
    ]) {
      const row = first.addRow([label, value]);
      row.getCell(1).font = { bold: true };
      row.getCell(2).alignment = { horizontal: 'left' };
    }
    first.addRow([]);
    const head = first.addRow(['Baseline', 'Assessed', 'Maturity', 'Compliance %', 'Left out']);
    head.eachCell(c => { c.fill = fill(MAIN); c.font = { bold: true, color: argb('#ffffff') }; });
    for (const b of BASELINES) {
      const s = byBaseline[b.key];
      first.addRow([b.name, `${s.assessed} of ${s.total}`, s.assessed ? Number(s.avgMaturity.toFixed(2)) : '', s.assessed ? Number(s.avgCompliance.toFixed(1)) : '', s.excluded]);
    }
    first.addRow([]);
    first.addRow(['Made with the CORF Compliance Tool, which does not represent the Central Bank of Kuwait.']).getCell(1).font = { color: argb(SOFT) };

    const results = sheet(wb, 'Assessment', [
      ['Baseline', 'baseline', 24], ['Section', 'section', 10], ['Domain', 'domain', 34], ['Subdomain', 'sub', 44],
      ['Controls', 'controls', 10], ['PDF page', 'page', 10], ['Applies', 'applies', 10], ['Level', 'level', 8], ['Level name', 'label', 14],
      ['Compliance %', 'pct', 14], ['Evidence', 'evidence', 36], ['Notes', 'notes', 36], ['Assessed by', 'by', 18], ['Assessed on', 'on', 14],
    ]);
    for (const r of rows) {
      const a = r.result || {};
      const rated = !r.out && a.maturity_level > 0;
      const row = results.addRow({
        baseline: BASELINES.find(b => b.key === r.baseline).name, section: r.sub.section, domain: r.domain.name, sub: r.sub.name,
        controls: r.sub.controls, page: r.sub.page, applies: r.out ? 'No' : 'Yes',
        level: rated ? a.maturity_level : '', label: r.out ? 'Left out' : LEVEL[a.maturity_level || 0], pct: rated ? a.compliance_pct : '',
        evidence: a.evidence || '', notes: a.notes || '', by: a.assessed_by || '', on: (a.assessed_at || '').slice(0, 10),
      });
      if (r.out) row.eachCell(c => { c.font = { color: argb(SOFT) }; });
      else if (rated && a.maturity_level < 3) row.getCell('level').font = row.getCell('label').font = { bold: true, color: argb(WARN) };
    }
    settle(results);

    const soa = sheet(wb, 'Statement of Applicability', [
      ['Baseline', 'baseline', 24], ['Section', 'section', 10], ['Kind', 'kind', 12], ['Name', 'name', 52],
      ['Applies', 'applies', 10], ['Reason if it does not', 'why', 56], ['Approved by', 'by', 20],
    ]);
    for (const b of BASELINES) {
      for (const domain of b.domains) {
        const own = rows.filter(r => r.domain.id === domain.id);
        if (!own.length) continue;
        const ds = statement[domain.id];
        const row = soa.addRow({ baseline: b.name, section: domain.section, kind: 'Domain', name: domain.name,
          applies: ds?.applicable === 0 ? 'No' : 'Yes', why: ds?.justification || '', by: ds?.approved_by || '' });
        row.eachCell(c => { c.fill = fill(PAPER); c.font = { bold: true }; });
        for (const r of own) {
          const s = statement[r.sub.id];
          const line = soa.addRow({ baseline: b.name, section: r.sub.section, kind: 'Subdomain', name: r.sub.name,
            applies: r.out ? 'No' : 'Yes', why: s?.justification || (ds?.applicable === 0 ? 'With its domain' : ''), by: s?.approved_by || '' });
          if (r.out && !s?.justification && ds?.applicable !== 0) line.getCell('why').border = { left: { style: 'thick', color: argb(WARN) } };
        }
      }
    }
    settle(soa);

    const plan = sheet(wb, 'Plan', [
      ['Section', 'section', 18], ['Subdomain', 'sub', 40], ['Gap', 'gap', 54], ['Priority', 'priority', 11], ['Status', 'status', 15],
      ['Owner', 'owner', 22], ['Due', 'due', 12], ['Late', 'late', 8], ['Level now', 'now', 11], ['Level wanted', 'want', 13],
      ['Compliance now %', 'pnow', 18], ['Compliance wanted %', 'pwant', 20], ['Actions and notes', 'notes', 50],
    ]);
    for (const g of gaps) {
      let actions = [];
      try { actions = JSON.parse(g.actions || '[]') || []; } catch { /* kept as empty */ }
      const row = plan.addRow({
        section: sections[g.subdomain_id] || g.subdomain_id, sub: g.subdomain_name, gap: g.gap_description,
        priority: PRIORITY[g.priority] || g.priority, status: STATUS[g.status] || g.status, owner: g.owner || '', due: g.target_date || '', late: isLate(g) ? 'Late' : '',
        now: g.current_maturity, want: g.target_maturity, pnow: g.current_compliance, pwant: g.target_compliance, notes: [...actions, g.notes].filter(Boolean).join('\n'),
      });
      if (isOpen(g) && ['critical', 'high'].includes(g.priority)) row.getCell('priority').font = { bold: true, color: argb(g.priority === 'critical' ? BAD : WARN) };
    }
    settle(plan);

    const risk = sheet(wb, 'Risk profile', [['Question', 'q', 44], ['Answer', 'a', 44], ['Counted in the estimate', 'c', 24]]);
    for (const [q, a, c = 'Yes'] of [
      ['Total assets, in millions of dinars', profile?.total_assets],
      ['Market share, in percent', profile?.market_share],
      ['Branches and channels', profile?.branches, 'No'],
      ['Customers, in thousands', profile?.customers],
      ['Services', SERVICES[profile?.services_breadth]],
      ['Designated financial market infrastructure', profile && (profile.is_fmi ? 'Yes' : 'No')],
      ['Use of cloud', USE[profile?.cloud_adoption]],
      ['Use of artificial intelligence', USE[profile?.ai_ml_usage]],
      ['Reliance on third parties', USE[profile?.third_party_deps]],
      ['Findings and incidents', HISTORY[profile?.cyber_history]],
      ['Full-time cybersecurity staff', profile?.cyber_workforce, 'No'],
      ['Notes', profile?.notes, 'No'],
    ]) risk.addRow({ q, a: a ?? '', c });
    const tier = risk.addRow({ q: 'Supervisory tier, an estimate', a: profile?.calculated_tier ? `Tier ${profile.calculated_tier}` : 'No profile yet', c: '' });
    tier.eachCell(c => { c.font = { bold: true, color: argb(MAIN) }; });
    settle(risk);

    sendAs(res, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', e.entity_name, 'xlsx');
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

module.exports = router;
