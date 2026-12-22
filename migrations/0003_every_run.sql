-- Every saved run stays, and the boards pick each player's best. Nothing is replaced, so a run keeps its
-- owner and its ticket stays used.
DROP INDEX results_shown_once;
CREATE INDEX results_by_player ON results (pace, player, score DESC, finished_at) WHERE state = 'shown';
