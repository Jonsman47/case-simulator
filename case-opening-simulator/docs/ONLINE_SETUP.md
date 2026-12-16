# Account service and operator runbook

This is a private staging procedure. Public access, publishing and payments remain disabled pending the owner's decision and the gates in [the release review](PUBLIC_RELEASE.md).

## What runs where

* Keep local development at `http://127.0.0.1:5173/`. Vite registers `POST /api/game` on this loopback origin. The local database lives in `../.case-data/local.sqlite` outside the app directory. Alternate development ports use isolated in-memory databases. Use the same host spelling each time. Browser storage is tied to the origin.
* Account play is authoritative on one Node.js 24.12+ process and one persistent, local SQLite database. The site and API need the same HTTPS origin. A static host alone cannot run these features. Do not mount a shared network filesystem, run multiple writers or let a CDN cache authenticated responses.
* Solo progress stays in its existing browser location. In Settings, **Download Save** exports a JSON copy and **Load Save File** replaces the current solo game with a valid file up to 50 MiB. Keep an independent backup before replacement. While signed in, **Check cloud progress** lets a player save or resume one private solo copy up to 4 MiB. Compare both summaries before replacing one. If another device changed the cloud revision, check again. After two uploads, **Review previous copy** previews the older version. **Back to latest copy** returns to the current slot. Uploads are unavailable while reviewing the older copy. **Restore previous copy** requires confirmation and replaces the local solo game only. A subsequent upload rotates the two server copies. If a cloud copy is unreadable, try the previous one before overwriting either.
* The public leaderboard and opt-in profiles use the account tables exclusively. Treat imported files, the private solo slot, legacy summaries and every CSWEAR outcome as untrusted. Never copy their contents into account statistics. CSWEAR trades are simulated. The account API has no player transfers, gifts, requests or offer settlement.
* Existing Supabase or mock sessions use the earlier solo path. For a new installation leave all VITE_SUPABASE variables unset. Preserve any previous database, authorization rules, browser origin and sign-in route until its players have checked their progress. Account IDs and hashes from those installations have no automatic mapping. Never award public entries from historical client-reported values.

## Local verification

From `case-opening-simulator`, use Node 24 and npm 11. The server uses built-in SQLite. Use an isolated build directory with a verified lockfile and the approved local asset set.

```sh
npm ci
npm run assets:verify
npm run typecheck
npm run lint
npm test
npm run test:online
npm run build
npm run verify:pwa
npm run test:operator
npm run test:offline
npm run test:e2e
npm run test:built
npm audit
```

Install the Playwright Chromium runtime on a fresh CI agent. The browser operator test uses a memory-only API at 127.0.0.1 port 4289 and creates its own account IDs. Use one browser worker. The development browser suite keeps a separate dependency cache for its test port. The production browser command uses the existing `dist/` and `dist-ssr/` build with a private in-memory database on loopback port 4290. Run `npm run test:built -- e2e/release.spec.ts` to repeat just the save round-trip, account privacy and six-language checks. Keep port 5173 for normal play. On the managed Windows test machine the automatic development server once waited for cleanup after all assertions passed. The built-game runner closes its own preview service and database. When diagnosing a stalled development run, verify the specific test port and process before closing anything. Leave 5173 alone.

The SSR build produces `dist-ssr/catalog.mjs` from the exact game definitions. Run `npm run server:build` after any catalog change and ship the client and catalog as one version. A fresh source checkout may lack the catalog image set. Resolve distribution rights before using it outside private development.

### Additional browser engines

Install the matching test browsers with `npx playwright install firefox webkit`. After building the client and server, the same private API and browser checks can be run on each engine. In a POSIX shell, run the following for each engine. In PowerShell, set `$env:PLAYWRIGHT_ENGINE` to the chosen name before the npm command and clear it afterward. The default engine is Chromium.

```sh
for engine in firefox webkit
do
  PLAYWRIGHT_ENGINE=$engine npm run test:built -- release.spec.ts release-settings.spec.ts first-session-audit.spec.ts recovery.spec.ts core.spec.ts -g 'first session connects|every player-facing|new collector can|solo import and private|solo preferences round-trip|[Rr]ecovery|first screen and online entry'
done
```

This selection covers 13 scenarios. It does not certify physical mobile devices or a specific version of Safari.

## Private staging

1. Restrict access to the owner or a staging network **before** creating any accounts. Create an unprivileged Linux service user named `collector`. Use a host with trusted time, persistent storage, TLS, a firewall and private off-site backup storage. Expose only the HTTPS proxy. Block direct external traffic to the loopback Node port and other development services.
2. Install the tested `dist/`, `dist-ssr/catalog.mjs`, the runtime files `server/{start,api,store,admin,economy,solo,storage}.mjs` and `server/*.sql` in `/opt/collector`. Serve only `dist/` publicly. The deployed API has no npm runtime dependencies. Keep secrets, databases, logs and snapshots out of the web tree. Make the release files read-only for the service user. The proxy needs read access to static files.
3. Create `/var/lib/collector` owned by the service user with mode 0700. Use a restrictive umask and run `node server/storage.mjs init /var/lib/collector/game.sqlite` once as that user. Initialization refuses existing paths. Migration 001 creates the account economy and audit tables. Migration 002 adds isolated solo storage and lookup indexes. The current schema version is 3. New databases skip the obsolete exchange tables.
   - Before upgrading a version 1 or 2 database, stop writes and take a consistent snapshot with the previous release or the SQLite backup facility. Verify the snapshot and retain it with its matching code. Never copy a live main file without the WAL.
   - With the writer stopped run `node server/storage.mjs migrate /absolute/path/game.sqlite` followed by `node server/storage.mjs verify /absolute/path/game.sqlite`. Migration 003 retires the experimental offer and block tables, trading flags and obsolete notices. Pending offers reserved nothing. Current balances, item owners, solo saves, account history and the audit log survive. Compare account and item counts and the ledger to the snapshot before resuming. Unknown schema versions fail closed.
4. Copy [game.env.example](../server/deploy/game.env.example) into `/etc/collector/game.env` with restricted access. Set GAME_ORIGIN to the exact HTTPS origin without a trailing slash, an absolute GAME_DB path and GAME_PORT. Keep both game admin fields absent until enrollment. Never put secrets in VITE variables. [collector.service](../server/deploy/collector.service) assumes a Node binary at `/usr/bin/node`. Adjust paths, install the unit, reload systemd and start it on the private host. For a manual start with environment variables set use `node server/start.mjs`.
5. Adapt [the nginx example](../server/deploy/nginx.conf.example) with the actual domain and certificate. Replace all inbound client IP headers at the trusted edge and preserve Host. The process trusts X-Real-IP only in production proxy mode. The example assumes nginx directly receives browser traffic. A load balancer in front needs an explicitly trusted IP chain. Test the configuration before reload. Forward the entire request body unchanged. Disable request body logging and credential capture. Check CSP, all assets, SPA deep links, PWA updates and the origin checks against the actual host. Do not proxy Vite or the local music reader. Place any approved sticker textures under `public/sticker-art/` **before** building, named by catalog ID with a PNG extension. They are optional, ignored by Git and served from `dist/sticker-art/`. Missing artwork defaults to local numbered emblems. A missing file should return 404. The studio then shows a numbered marker so placement remains usable. The example policy keeps third-party model embeds disabled pending review.
6. Verify `GET /health` on the API. Expect 200 during service, 503 during maintenance or database failure. Monitor latency, disk space, WAL growth, database integrity, CPU, authentication errors, 429/5xx counts, scheduled jobs and backup age. Maintenance is a deliberate 503. Do not automatically restart the service for it.
7. Test two new players, a second device, profile visibility, XP ordering and recovery. Export and edit a disposable solo save, import it, then sync the private copy. Verify that online XP, cash, inventory and the public ranking are unchanged. Confirm CSWEAR buying and negotiation still work in solo play. Confirm session cookies have Secure, HttpOnly and SameSite=Strict, the API returns no-store, and changing the signed-in user in another tab prevents stale requests. Run the restore rehearsal below on a disposable host before wider access.

## Jonsman enrollment

1. While access is private, the owner creates their own account at `/online`, selects a unique password and stores the one-time recovery code in a password manager. Reserve the desired display name during this step. Copy Account ID from My Profile. Confirm ownership in the same authenticated session. A public profile or a matching name is insufficient.
2. Set GAME_ADMIN_ID to that exact UUID. Generate a separate high-entropy secret, for example with `openssl rand -hex 32`, and store it as GAME_ADMIN_KEY in the protected service environment and in the owner's password manager. Never transmit it in chat, ticket text or logs. Restart the service. In local development only, use LOCAL_ADMIN_ID and LOCAL_ADMIN_KEY in the terminal environment before Vite starts. Local and staging IDs differ.
3. Visit `/admin`. Check the expected player and the activity log. Test a second ordinary account for denied access. Reads require the enrolled account. A write requires the current account revision, a reason, the exact action name, the separate operator secret and the inspected target revision for player changes. Review the ID and proposed values before committing. Amounts in API records are integer cents. Restoring a sold item debits its recorded proceeds.
4. For lost access, verify ownership outside the game before issuing a 15-minute replacement code. Deliver it privately, never in the announcement field. It invalidates active sessions. A successful reset rotates the recovery code. A compromised admin session requires removing both admin variables, service restart, credential and session revocation and audit review. Server-side key rotation alone cannot prevent reads from a stolen enrolled session. Restrict operator access further at the hosting layer.
5. The public service has no payment credentials, checkout route or payment callbacks. Manual supporter expiry is available for testing and approved grants only.

## Backups, restoration and rollback

Run these commands as the service user outside the web root. Use a new pathname for every destination.

```sh
node server/storage.mjs verify /var/lib/collector/game.sqlite
node server/storage.mjs backup /var/lib/collector/game.sqlite /private/backup-001.sqlite
node server/storage.mjs verify /private/backup-001.sqlite
node server/storage.mjs restore /private/backup-001.sqlite /private/rehearsal.sqlite
node server/storage.mjs verify /private/rehearsal.sqlite
```

* The backup command uses a consistent SQLite snapshot, including committed WAL changes. Never copy a live main file alone. Verification checks integrity, foreign keys, schema and the balance sum for every account. These checks do not prove the legitimacy of every past action.
* [The backup unit](../server/deploy/collector-backup.service) and [timer](../server/deploy/collector-backup.timer) run `node server/storage.mjs scheduled` using GAME_DB. After testing, install both and enable the timer on the private host. It writes one timestamped snapshot daily in the database's sibling `snapshots` directory. Local copies share the host’s failure domain. Configure encryption, off-host replication, access controls, retention and failure alerts separately. No automatic deletion is configured. Monitor space. Choose a recovery point objective and change the schedule if a day of lost progress would be unacceptable.
* For an incident, restrict access, enter maintenance, stop the writer and preserve the current database, side files, logs and matching software. Verify an authenticated snapshot. Restore to a new path. Restores revoke sessions, clear work challenges, advance revisions and force maintenance. Test the restored service privately with the matching build and known administrator ID. Check recent balance changes, bans, supporter expiry, operator actions and account resets against records since the snapshot. An old password or recovery code may have become valid again. Rotate affected credentials and revoke or reissue codes before reopening. Never merge histories or replay grants blindly.
* Switch GAME_DB to the verified path, restart and sign in as the enrolled administrator. Use Operations → Resume service only when reconciliation is complete. If an upgrade fails, return to the last compatible application, catalog and preserved database set while access stays restricted. Keep a dated record of the tested backup, recovered counts, downtime and any loss.

These templates have not been installed on a live host. The owner must provision DNS, TLS, access controls, monitoring, encrypted backup storage and incident procedures before production.
