CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, made TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS codes_made ON codes (made);
CREATE TABLE IF NOT EXISTS saves (code TEXT NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL, v INTEGER NOT NULL, app TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (code, day)) WITHOUT ROWID;
-- Email addresses, as keyed hashes. One address can have a few codes, one for each device that started on its own
CREATE TABLE IF NOT EXISTS keys (id INTEGER PRIMARY KEY, k TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS emails (mail TEXT NOT NULL, code TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (mail, code)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS sent (mail TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sent_at ON sent (at);
-- Papers only some accounts can open. A pass comes in an emailed link, and only a keyed hash of it is kept
CREATE TABLE IF NOT EXISTS papers (id TEXT PRIMARY KEY, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS passes (pass TEXT PRIMARY KEY, mail TEXT NOT NULL, at INTEGER NOT NULL);
