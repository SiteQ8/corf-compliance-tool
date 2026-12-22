# Changelog

## December 2026

- The screens open. One of them was imported under a name it did not export, so neither the development server nor the build worked.
- The remediation plan loads. Its query was refused by the database.
- The containers no longer ask for a lock file that was never in the repository, and the database has a folder of its own, apart from the code.
- New look for every screen, on a phone as well as a desk, with a notice on the first visit. The order of the screens follows the order of the work.
- On a window between 860 and 1120 pixels wide the buttons no longer cover the compliance figure, and the dates of the gaps are not cut.
- A screen opens at its top. The list of engagements used to open where the last screen had been left.
- `npm test` in the backend folder checks the averages and the tiers.
- Sections, pages and the number of controls for each subdomain come from the register of the framework. The numbers shown before did not match the document.
- The first subdomain of each baseline points to the page of its heading: 227, 304 and 349.
- Tiers 2 and 3 are described as the framework describes them. The examples of entities given for them were not in it.
- What the Statement of Applicability leaves out no longer counts in any figure, and the averages follow one rule on every screen and in both reports.
- The tier that is saved is the tier on the screen. The two were worked out differently.
- Open gaps are those open or in progress. A gap due today is not late yet, and neither is an accepted risk.
- The dashboard lists the domains and the gaps to close first, in place of two charts that repeated the same three figures.
- New layout for the PDF report, with what was left out and why. The Excel file has a clean sheet for each step.
- Both reports open for an entity whose name is in Arabic.
- The server listens on this machine only, unless you set `HOST`.

## 1.0.0, 8 March 2026

- First release: engagements, assessment by subdomain, Statement of Applicability, risk profile with a tier estimate, remediation plan, PDF and Excel reports, an API, and containers.
