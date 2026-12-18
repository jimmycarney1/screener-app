-- Invite / guest list (managed in the admin app)
CREATE TABLE IF NOT EXISTS guests (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  name_key   TEXT NOT NULL,                 -- normalized name for sign-in matching
  team       INTEGER,                       -- 1..8 or NULL (unassigned)
  is_captain INTEGER NOT NULL DEFAULT 0,    -- 1 if this guest is their team's captain
  email      TEXT,                          -- optional
  phone      TEXT,                          -- optional
  room       TEXT,                          -- room key from lib/rooms.js, or NULL
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_guests_name_key ON guests(name_key);

-- One RSVP per guest (linked by guest_id)
CREATE TABLE IF NOT EXISTS rsvps (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id   INTEGER UNIQUE REFERENCES guests(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  coming     TEXT NOT NULL,                 -- 'yes' | 'no'
  competing  TEXT,                          -- 'yes' | 'no' | NULL
  arrive     TEXT,                          -- 'wed' | 'thu' | 'fri' | NULL
  depart     TEXT,                          -- 'sat' | 'sun' | NULL
  note       TEXT,
  game_ideas TEXT,                          -- guest-suggested games (optional)
  rsvp_by    INTEGER,                       -- guest id who RSVP'd on their behalf (plus ones); NULL = themselves
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Admin "things to figure out" tracker
CREATE TABLE IF NOT EXISTS todos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  text       TEXT NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Admin "game ideas" brainstorm list
CREATE TABLE IF NOT EXISTS game_ideas (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  text       TEXT NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Bunk rooms that have been opened up to 4 people (default is 2)
CREATE TABLE IF NOT EXISTS room_caps (
  room TEXT PRIMARY KEY,
  cap  INTEGER NOT NULL
);

-- Videographers we're talking to (admin tracker)
CREATE TABLE IF NOT EXISTS videographers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  url        TEXT,
  contact    TEXT,
  quote      TEXT,
  status     TEXT NOT NULL DEFAULT 'Reached out',
  notes      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Names typed at RSVP check-in that weren't on the invite list (unlisted = 1),
-- waiting to be matched by hand in /admin. Matching leaves an alias so the
-- typed name keeps signing in as the matched guest.
-- ALTER TABLE guests ADD COLUMN unlisted INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS guest_aliases (
  name_key TEXT PRIMARY KEY,
  guest_id INTEGER NOT NULL
);
