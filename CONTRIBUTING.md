# Contributing

Corrections are welcome, above all to what the tool says about the framework.

1. Open an issue that says what is wrong. When it is about the framework, give the section and the page of the official document.
2. For a change, fork the repository and run both parts as the README says.
3. Try the change on an engagement with a made up name, on a phone as well as a desk, then open a pull request.

Where things are:

- `backend/data/corf-domains.js`: baselines, domains and sub domains, with their sections, pages and number of controls
- `backend/data/scores.js`: the averages and the points of the tier. `frontend/src/corf.js` and `frontend/src/components/TierCalculator.jsx` hold the same rules for the screens, so change both sides together
- `backend/routes/`: the API and the two reports
- `backend/db/database.js`: the tables
- `frontend/src/components/`: one file for each screen

Please do not send real results, and never the name of a real bank, in an issue, a picture or a sample.
