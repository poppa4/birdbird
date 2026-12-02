-- NORDAP error reports (functions/_lib/stats.js) and accepted terms (functions/_lib/api.js).
-- Both tables are also made on first use; running this is optional. Safe to run more than once.
-- stat_err: what broke on a page, how often. No IP address, no account, no visitor hash. Rows go after 30 days.
CREATE TABLE IF NOT EXISTS stat_err (day TEXT NOT NULL, sig TEXT NOT NULL, path TEXT NOT NULL, msg TEXT NOT NULL, src TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL DEFAULT '', browser TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL, PRIMARY KEY (day, sig));
-- terms_accept: which version of the terms of use (terms.html, "Last updated") an account accepted, and when. Deleted with the account.
CREATE TABLE IF NOT EXISTS terms_accept (user_id TEXT NOT NULL, version TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, version));
