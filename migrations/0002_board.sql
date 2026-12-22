-- Players are a random number and a name. No email address, no password, nothing else about them.
CREATE TABLE players (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	likeness TEXT NOT NULL UNIQUE, -- the name without case, accents or look-alikes, so no two pass for each other
	joined_at INTEGER NOT NULL,
	hidden INTEGER NOT NULL DEFAULT 0 -- 1 takes a player off every board
) STRICT;

CREATE TABLE passkeys (
	id TEXT PRIMARY KEY,
	player TEXT NOT NULL REFERENCES players (id) ON DELETE CASCADE,
	public_key BLOB NOT NULL,
	counter INTEGER NOT NULL,
	made_at INTEGER NOT NULL,
	used_at INTEGER NOT NULL
) STRICT;
CREATE INDEX passkeys_by_player ON passkeys (player);

-- What a passkey was asked to sign. Each is answered once, within minutes.
CREATE TABLE challenges (
	id TEXT PRIMARY KEY,
	player TEXT, -- for a new passkey: who it will belong to
	name TEXT,
	ends_at INTEGER NOT NULL
) STRICT;

ALTER TABLE results ADD COLUMN strange INTEGER NOT NULL DEFAULT 0; -- 1 waits for a person to look at it
ALTER TABLE results ADD COLUMN player TEXT REFERENCES players (id) ON DELETE CASCADE;
-- A player's best run of the night is the only one that's shown.
CREATE UNIQUE INDEX results_shown_once ON results (player, night, pace) WHERE state = 'shown';
CREATE INDEX results_by_score ON results (night, pace, score DESC) WHERE state = 'shown';
