<!-- logo -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="about/logo-dark.svg">
    <img src="about/logo.svg" height="84" alt="CORF Compliance Tool">
  </picture>
</p>
<!-- /logo -->

# CORF Compliance Tool

A tool for assessing banks and finance companies against the Cyber and Operational Resilience Framework of the Central Bank of Kuwait (CORF), version 1.0 of December 2025. It runs on your own machine, keeps each assessment in a small database, and prints the result as a PDF or an Excel file.

![One domain in the assessment, with a level, a compliance figure and the evidence for each sub domain](docs/assessment.webp)

It is made for whoever follows more than one entity, and it works sub domain by sub domain. For a single bank, the [CORF Workbook](https://github.com/SiteQ8/CORF) is the lighter choice: it holds the text of every control and needs nothing but a browser. The section numbers, the pages and the number of controls come from [Sadu](https://sadu.3li.info/), where the register of the framework is kept up to date.

## How the work goes

1. **Engagement.** One assessment of one entity, with its assessor, its dates and its notes. Keep as many as you need.
2. **Risk profile and tier.** Eleven questions about inherent risk, and an estimate of the supervisory tier.
3. **Statement of Applicability.** Mark what does not apply to the entity, as a whole domain or a single sub domain, and write the reason. What is left out does not count in any score, and what has no reason yet is shown.
4. **Assessment.** A maturity level and a compliance figure for each sub domain, with the evidence and your notes. Every change is saved.
5. **Remediation plan.** The gaps, each with a priority, an owner, a date and the level it should reach. A gap past its date is marked late.
6. **Dashboard and reports.** Every domain with its two figures and the gaps to close first, then the PDF report or the Excel file with a sheet for each step.

![The dashboard, with the overall figures, the gaps to close first and the domains](docs/dashboard.webp)

The entity in both pictures is made up. The tool starts empty and shows only what you enter.

## Run it

You need Node.js 18 or later. If there is no ready build of the database package for your version, npm compiles it, and that takes Python and a C++ compiler.

```bash
git clone https://github.com/SiteQ8/corf-compliance-tool.git
cd corf-compliance-tool/backend
npm install
npm run dev        # the server, on port 3001
```

In a second terminal:

```bash
cd corf-compliance-tool/frontend
npm install
npm run dev        # the screens, on http://localhost:5173
```

To run it as one process, build the screens once and let the server give them out:

```bash
cd frontend && npm install && npm run build
cd ../backend && npm install && NODE_ENV=production npm start        # http://localhost:3001
```

With Docker:

```bash
docker compose up --build        # http://localhost
```

| Setting | Default | What it does |
|---|---|---|
| `PORT` | `3001` | Port of the server |
| `HOST` | `127.0.0.1` | Address it listens on. `0.0.0.0` opens it to your network |
| `DB_DIR` | `backend/data` | Folder of the database file, `corf.db` |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Address of the screens when they run on their own |

## What it holds

| Baseline | Domains | Sub domains | Controls |
|---|---|---|---|
| Cyber Resilience | 6 | 33 | 516 |
| Operational Resilience | 8 | 17 | 148 |
| Third-Party Risk Management | 13 | 43 | 211 |
| Total | 27 | 93 | 875 |

For each sub domain it holds the name, the section, the page in the official PDF and the number of controls. It does not hold the text of the controls. The controls here are counted from the text of the baselines, while the summary in the framework gives 519, 146 and 211, which makes 876. Two of the operational domains refer to another baseline and are assessed there.

## How the figures are worked out

A sub domain counts once a level is set for it. Maturity and compliance are the averages of the sub domains that count, for a domain, a baseline and the whole. The levels are 1 Initial, 2 Ad hoc, 3 Baseline, 4 Advanced and 5 Innovative. The framework asks for every control to be met before Baseline, so the tool points out a level of three or more with compliance under 100% and leaves the decision to you.

The tier is an estimate, and these weights are the tool's own:

| Question | Points |
|---|---|
| Total assets, in millions of dinars | 1 up to 1000, 2 up to 5000, 3 above |
| Market share | 1 up to 5%, 2 up to 15%, 3 above |
| Customers | 1 above 100 thousand, 2 above a million |
| Services | 1 with investment, 2 for full service |
| Designated financial market infrastructure | 3 |
| Use of cloud | 1 medium, 2 high |
| Use of artificial intelligence | 1 moderate, 2 extensive |
| Reliance on third parties | 1 medium, 2 high |
| Findings and incidents | 1 minor findings, 2 material findings, 3 incidents |

Twelve points or more give tier 1, six to eleven give tier 2, and fewer give tier 3. The number of branches and of cybersecurity staff is kept for the report and not counted.

The framework itself rates inherent risk in 68 criteria over eleven dimensions: total assets, market share, branches and channels, customers, services, role in the infrastructure, complexity of technology, outsourcing and third parties, exposure to threats, regulatory history, and the cyber workforce. The questions here follow those dimensions except in two places. Technology is asked about as two questions, on cloud and on artificial intelligence, and exposure to threats is not asked about.

## API

Everything the screens do goes through these addresses, so results can be read or loaded by a script.

| Address | Methods | What it holds |
|---|---|---|
| `/api/health` | GET | Whether the server answers |
| `/api/corf-data` | GET | Baselines, domains and sub domains |
| `/api/engagements` | GET, POST | The engagements |
| `/api/engagements/:id` | GET, PATCH, DELETE | One engagement. Deleting it takes everything under it |
| `/api/engagements/:id/summary` | GET | The figures of the dashboard |
| `/api/engagements/:id/assessments` | GET | Results of the sub domains |
| `/api/engagements/:id/assessments/:subdomainId` | PUT | One result |
| `/api/engagements/:id/assessments/bulk` | POST | Several results at once, in `items` |
| `/api/engagements/:id/soa` | GET | The Statement of Applicability |
| `/api/engagements/:id/soa/:refId` | PUT | One line of it |
| `/api/engagements/:id/soa/bulk` | POST | Several lines at once, in `items` |
| `/api/engagements/:id/risk-profile` | GET, PUT | The eleven answers and the tier |
| `/api/engagements/:id/remediation` | GET, POST | The gaps, by `status`, `priority` or `baseline` if you ask |
| `/api/engagements/:id/remediation/:remId` | PATCH, DELETE | One gap |
| `/api/engagements/:id/reports/pdf` | GET | The PDF report |
| `/api/engagements/:id/reports/excel` | GET | The Excel file |

## Limits

- There is no sign in and nothing is encrypted. Whoever reaches the server reads and changes everything, so keep it on your own machine.
- Evidence is a reference you type, such as the name of a document. Files are not stored.
- The PDF uses the fonts every reader has, which hold Latin letters only. A name written in Arabic appears on the screens and in the Excel file, and the PDF says so in its place.
- The tool supports the preparation. It does not replace the official assessment, an independent assessor, or the tier the central bank sets. For what the framework requires, rely on the text issued by the [Central Bank of Kuwait](https://www.cbk.gov.kw/en/images/corf-170113_v10_tcm10-170113.pdf).

<!-- about -->
## The author and the book

<a href="https://cyberingulf.3li.info/"><img src="about/books-en.webp" width="360" align="right" alt="The two books standing side by side, the English textbook in front and the Arabic reference behind it"></a>

CORF Compliance Tool is by [Ali AlEnezi](https://3li.info), a senior security architect in Kuwait who leads security architecture at one of the largest financial institutions in the country and chairs cybersecurity risk committees in the financial sector in Kuwait and the Arabian Gulf.

Its information is used to update his textbook, [Cybersecurity in the Gulf](https://cyberingulf.3li.info/). When the central bank changes how it places entities in tiers, the questions are changed here first and tried on a made up bank, and the chapter on risk takes its example from the result. It adds:

- Eleven questions on the inherent risk of a bank, and the supervisory tier they point to (chapter 5, Principles of Security Engineering and Risk)
- A statement of applicability that shows every exclusion still without a reason (chapter 17, Financial Services Security)
- A plan for closing gaps, where each has an owner, a date and a level to reach (chapter 20, Offensive Security and Assurance)

<br clear="both">

<div dir="rtl">

## عن الأداة والكتاب

<a href="https://gulfcyber.3li.info/"><img src="about/books-ar.webp" width="360" align="left" alt="الكتابان واقفان جنبا إلى جنب، المرجع العربي في الأمام والكتاب الإنجليزي خلفه"></a>

أداة لمن يتولى تقييم أكثر من بنك أو شركة مالية وفق إطار المرونة السيبرانية والتشغيلية الصادر عن بنك الكويت المركزي، تحفظ كل تقييم على حدة من ملف المخاطر إلى خطة الفجوات ثم تطبع تقريره.

أعدها [علي العنزي](https://3li.info)، وهو مهندس وقيادي في أمن المعلومات يقود هندسة الأمن في إحدى كبرى المؤسسات المالية في الكويت، ويرأس لجانا لمخاطر الأمن السيبراني في القطاع المالي في الكويت والخليج العربي.

تستخدم معلومات الأداة في تحديث كتابه [«المرجع الخليجي الشامل في الأمن السيبراني»](https://gulfcyber.3li.info/).

حين يغير البنك المركزي طريقة تصنيف الجهات تعدل الأسئلة هنا أولا وتجرب على بنك خيالي، ومن نتيجتها يؤخذ مثال فصل إدارة المخاطر.

- أحد عشر سؤالا عن المخاطر الكامنة في البنك، ومنها تقدر فئته الرقابية (الفصل 3، إدارة المخاطر)
- بيان قابلية التطبيق، ويظهر فيه كل استثناء لم يكتب سببه (الفصل 4، الحوكمة والسياسات والأطر والامتثال)
- خطة لسد الفجوات، لكل فجوة فيها مالك وموعد ومستوى مطلوب (الفصل 4، الحوكمة والسياسات والأطر والامتثال)

<br clear="both">

</div>
<!-- /about -->

## Licence

MIT, see [LICENSE](LICENSE). The framework belongs to the Central Bank of Kuwait, which this tool does not represent.
