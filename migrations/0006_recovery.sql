-- The words that bring back a player whose passkey is lost. Only what's left of them after hashing, so
-- nobody can read them here.
ALTER TABLE players ADD COLUMN recovery TEXT;
CREATE UNIQUE INDEX players_by_recovery ON players (recovery);
-- Whoever signed in before this has to sign in again. It moves on when the words are used.
ALTER TABLE players ADD COLUMN since INTEGER NOT NULL DEFAULT 0;
-- For a passkey that takes the place of a lost one: the words it was asked for with.
ALTER TABLE challenges ADD COLUMN recovery TEXT;
