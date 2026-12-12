-- Accounts and online backup (Cloudflare D1, binding DB). worker.js creates these tables by itself
-- on first use (CREATE TABLE IF NOT EXISTS), so running this file is optional.
CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, email TEXT UNIQUE, code TEXT, marketing INTEGER, lang TEXT, name TEXT, created TEXT, link_count INTEGER, link_day TEXT, last_link TEXT);
CREATE TABLE IF NOT EXISTS keys (id TEXT, sk_hash TEXT PRIMARY KEY, created TEXT);      -- one per device; sha256 of the device key
CREATE TABLE IF NOT EXISTS progress (id TEXT PRIMARY KEY, data TEXT, rev INTEGER, updated TEXT);
CREATE TABLE IF NOT EXISTS clips (id TEXT, name TEXT, type TEXT, data BLOB, updated TEXT, PRIMARY KEY (id, name)); -- the two Day 1 recordings
CREATE TABLE IF NOT EXISTS tokens (token TEXT PRIMARY KEY, id TEXT, expires TEXT);      -- one-time "continue" links, 24 h
CREATE TABLE IF NOT EXISTS ranking (week TEXT, id TEXT, name TEXT, xp_start INTEGER, talk_start INTEGER, xp INTEGER, talk INTEGER, updated TEXT, PRIMARY KEY (week, id)); -- weekly ranking: week = that Monday (São Paulo)
CREATE TABLE IF NOT EXISTS rank_prefs (id TEXT PRIMARY KEY, name TEXT, opt_in INTEGER, updated TEXT); -- who joined the ranking, and their display name
CREATE INDEX IF NOT EXISTS ranking_id ON ranking (id);
CREATE INDEX IF NOT EXISTS keys_id ON keys (id);
CREATE INDEX IF NOT EXISTS accounts_code ON accounts (code);
