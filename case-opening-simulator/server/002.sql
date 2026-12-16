-- No views, triggers or foreign keys from account statistics to solo content.
CREATE TABLE solo (
  player TEXT PRIMARY KEY REFERENCES players,
  revision INTEGER NOT NULL CHECK(revision>0), updated INTEGER NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  previous TEXT CHECK(previous IS NULL OR json_valid(previous))
) STRICT;
CREATE INDEX IF NOT EXISTS event_scores ON activity(kind,created,player);
PRAGMA user_version=2;
