-- Endless runs have boards of their own.
ALTER TABLE results ADD COLUMN endless INTEGER NOT NULL DEFAULT 0;
-- A recording only plays back by the rules it was played with.
ALTER TABLE results ADD COLUMN rules INTEGER NOT NULL DEFAULT 1;
DROP INDEX results_by_score;
DROP INDEX results_by_player;
CREATE INDEX results_by_score ON results (endless, night, pace, score DESC) WHERE state = 'shown';
CREATE INDEX results_by_player ON results (endless, pace, player, score DESC, finished_at) WHERE state = 'shown';
