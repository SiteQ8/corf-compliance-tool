# Security

The tool keeps the weaknesses of a bank in one database file. It has no sign-in and does not encrypt what it stores, so treat the machine it runs on as you would treat the assessment itself.

- The server listens on `127.0.0.1`. If you set `HOST` to anything else, put a proxy with a sign-in and HTTPS in front of it.
- Give the folder of the database, `backend/data` or the one in `DB_DIR`, to your own account only, and keep a copy of `corf.db`.
- `corf.db` is ignored by git. Keep it that way, and keep the exported reports out of the repository too.

If you find a weakness in the tool, please do not open a public issue. Write to **Site@hotmail.com** with the steps to see it.

Questions about the content of the framework belong to the Central Bank of Kuwait.
