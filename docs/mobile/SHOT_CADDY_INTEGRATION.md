# Shot Caddy mobile integration

## Architecture

The Disc Golf Capacitor application loads a local, bundled Shot Caddy client
inside its own shell. The client imports the authoritative Shot Caddy React
pages, round state, scoring engines, styles and API contracts. Next navigation
is adapted to local navigation. The shell handles API transport, Play Amplified
sessions, native lifecycle, QR scanning and the game library. Social Games
remains independent of the Shot client.

The client calls the existing Shot Caddy APIs through the Play Amplified zone
rewrites. Supabase Realtime connects to Shot Caddy's existing project using
its public configuration. No service-role credential is bundled. The public
configuration endpoint returns only the public URL and anon key. The native
shell stores a session snapshot in native secure storage and restores it when
resuming the same route.

Play Amplified verifies its own signed session. Shot Caddy checks that session
server-to-server and derives a namespaced player UUID for newly initialized
signed-in profiles. Existing guest/device and Shot Caddy account paths remain
available. Existing guest profiles are not automatically merged into accounts.
The bridge does not migrate purchases or link an existing Shot Caddy account
to a Play Amplified account.

## Catalog and verification

All rows below have a bundled entry screen. Entry rendering was checked in
Chromium with a mock API. Live game completion and native devices remain
unverified for every row.

| Game or utility | Local client | Verification |
| --- | --- | --- |
| Classic Wolf | Shot Caddy | Entry and course navigation; Wolf engine tests |
| Redemption Wolf | Shot Caddy | Entry and course navigation; engine tests |
| Wolf Pack | Shot Caddy | Entry and course navigation; engine tests |
| Classic and Chaos | Shot Caddy | Both entry variants |
| Battle Mode | Shot Caddy | Entry |
| Call Your Score | Shot Caddy | Entry |
| Challenge Skins Pro | Shot Caddy | Entry |
| QuickScore | Shot Caddy score-only Classic | Entry and course navigation |
| Doubles Generator | Shot Caddy tool | Entry |
| Card Shark Classic, Stud, Draw | Shot Caddy variant selector | Entry; engine tests |
| Around the World Ladder, Sprint, Survival | Shot Caddy setup variants | Entry; engine tests |
| Disc Warrior | Shot Caddy | Entry; engine tests |
| Quest Caddy Disc Golf | Shot Caddy standalone course adventure | Entry |
| Clear the Stack | Existing Play Amplified client | Existing regression suite |

QuickScore is the Shot Caddy score-only Classic workflow. The Shot Caddy
catalog has no separate ScoreCaddy engine. Play Amplified also has a separate
general-purpose QuickScore tool, which is outside this disc scoring flow.
Ball-golf-only modes and standalone Quest Digital are outside this target.
Quest campaign features requiring a Shot Caddy Supabase account are not
covered by the Play Amplified identity bridge.

## Update the client

The bundled client is pinned to Shot Caddy commit
`58f1d1dcc6f58c4c21a95abfc74308458019f153`, which includes main through
`b852db7` (Classic Wolf PR #92) and the companion mobile integration.
It includes simplified Classic Wolf matchup selection/scoring, long-press
matchup corrections, and preservation of clear/correct actions across delayed
saves. The archive and manifest are updated together; the manifest records
the source commit and archive checksum.

For this refresh, 141 Shot scoring/merge regression tests, 21 Play Amplified
mobile/release/transport tests, both TypeScript checks, both mobile asset builds,
and all 14 bundled-client browser smoke checks passed. Browser checks used
installed Edge with mocked game APIs; they do not replace physical-device or
live multiplayer testing.

From the chosen Shot Caddy commit, run

```sh
npm ci
SHOT_CLIENT_OUT=/tmp/shot-client npm run mobile:client
node mobile-client/scripts/package.mjs /tmp/shot-client /tmp/shot-client.zip
```

From the Play Amplified repository, run

```sh
node scripts/mobile/import-shot-client.mjs /tmp/shot-client.zip <40-character-shot-commit>
npm run mobile:disc
```

Review the ZIP checksum and source commit in the manifest. The build verifies
the checksum before extracting the client. Commit the ZIP and manifest
together. Re-run the Shot Caddy smoke script with a Chromium executable
when changing the client.

## Preview and device testing

Both linked PRs must be available in coordinated previews. Set
`SHOT_CADDY_PREVIEW_ORIGIN` on the Play Amplified Vercel preview to the Shot
Caddy preview HTTPS origin. This override is ignored in production. Set
`PLAY_AMPLIFIED_IDENTITY_ORIGIN` on the Shot Caddy preview to the matching
trusted Play Amplified preview origin. Set `PA_API_ORIGIN` when building the
native client to that Play Amplified preview origin. Use test accounts and
non-production test data. These settings are not configured by this change.

On macOS, run `npm ci` and `npm run mobile:disc`, then open
`mobile/native/disc-golf/ios/App/App.xcodeproj` in Xcode. Select the signing
team and test on an iPhone. For Android open
`mobile/native/disc-golf/android` in Android Studio and use a test device.
Test guest browser joining, signed-in restoration, host permissions, scoring
and undo, concurrent updates, reconnection, background/resume and completion
for each game. Test three, four, odd and larger Wolf rosters. Test QR joining
from the in-app scanner. Browser QR links retain the existing guest web path.

Native billing is disabled in this preview. Existing membership enforcement
remains on the server. No production deployment, database migration or store
submission is included.

## Local checks

Shot Caddy Next build and TypeScript passed with placeholder public Supabase
configuration. 154 selected engine, entitlement and identity tests passed.
Chromium smoke checks rendered 15 entry routes and navigated the Wolf and
QuickScore entries to course selection with a mock API. Both Capacitor targets
were synchronized. Native compilation, signing, real account authentication,
live multiplayer, network interruption, and full round completion still need
preview and device verification.
