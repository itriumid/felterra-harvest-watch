-- One row for every finished run the server has checked. It's held for a day, until its player saves
-- it to the board or it's deleted.
CREATE TABLE results (
	id TEXT PRIMARY KEY, -- the ticket's, so a ticket counts once
	night INTEGER NOT NULL,
	seed INTEGER NOT NULL,
	pace TEXT NOT NULL CHECK (pace IN ('keyboard', 'touch')),
	score INTEGER NOT NULL,
	longest INTEGER NOT NULL,
	listeners INTEGER NOT NULL,
	dawn INTEGER NOT NULL,
	state TEXT NOT NULL DEFAULT 'held' CHECK (state IN ('held', 'shown', 'hidden')),
	began_at INTEGER NOT NULL, -- milliseconds since 1970, like every time here
	finished_at INTEGER NOT NULL,
	recording TEXT NOT NULL
) STRICT;

CREATE INDEX results_by_age ON results (state, finished_at);
