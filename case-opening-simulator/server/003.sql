-- Retire the experimental exchange without replaying or undoing settled activity.
-- Pending offers never reserved items or funds. The existing owner, balance, ledger,
-- achievements, private saves and administrator audit remain the source of truth.
DROP TABLE IF EXISTS offers;
DROP TABLE IF EXISTS blocks;
ALTER TABLE players DROP COLUMN requests;
ALTER TABLE players DROP COLUMN restricted;
ALTER TABLE inventory DROP COLUMN generation;
DELETE FROM notices WHERE text GLOB 'Trade · *' OR text GLOB '* · New offer'
  OR text GLOB '* · Counteroffer' OR text = 'Account update · restrict';
UPDATE players SET revision=revision+1;
PRAGMA user_version=3;
