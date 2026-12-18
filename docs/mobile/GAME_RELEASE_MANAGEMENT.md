# Game Release Manager

## Controls

Open **My Games → Release Manager**, or /founder/releases. Sign in with the existing Play Point founder account. The API verifies the Supabase user and founder app_metadata on every edit. Tester IDs are Supabase user UUIDs.

Each game has separate web, Disc Golf and Social Games policies. Public permits everyone on that surface. Web-only permits website access and blocks mobile. Disabled blocks new access. Development permits the founder. Private and beta permit the founder and listed testers. Mobile development and beta access require a development or beta build; production builds only receive public games. Web development and testing use the existing signed game account session.

Minimum versions are compared numerically. Native builds derive their version from the iOS and Android projects and fail if those versions disagree. A reported version is a compatibility signal, not proof of an authentic store binary.

New catalog entries default to development on the web and disabled on mobile. A mobile client must also have a reviewed adapter in the explicit support list. Quest Caddy Disc Golf and Digital are web-only initially and cannot be enabled for mobile by the dashboard. Their web functionality remains available. Adding a mobile game requires bundling and reviewing its client before changing its release policy.

## Enforcement and sessions

The Play Amplified API and navigation check the central policy. Shot Caddy's server checks direct game and session requests against the same authority. The mobile gateway signs its server-to-server requests with a separate short-lived, path-bound HMAC. Session lookup uses a narrowly scoped signature. Existing game authorization remains in force.

Disabling blocks new sessions immediately. The optional continuation checkbox permits verified unfinished Shot Caddy sessions to continue through session endpoints. Other game families and setup-only screens have no drain guarantee. Completed sessions do not qualify. Client refresh occurs on focus and every 30 seconds, while the server checks requests immediately.

The migration stores policies and immutable audit entries in the Play Amplified Supabase project. The server writes both atomically with revision conflict detection. A database failure denies access. No migration has been applied by this change.

## Build channels and public approval

Run the manually dispatched **Mobile build checks** workflow with the target and development, beta or production channel. Local builds accept PA_RELEASE_CHANNEL with the same values. The default local channel is production. Builds are unsigned checks and do not submit or publish. GitHub main and Vercel deployments do not publish mobile updates. Public store releases require a founder-approved signed build and manual store submission. Setting a game to public permits access in compatible installed builds, so review the target, minimum version and approval before saving.

Capgo can provide separate OTA channels and rollback of compatible web bundles. Its native runtime compatibility rules must be enforced against the installed binary, and native plugin or permission changes require a new store build. No Capgo SDK, account, automatic update or billing is enabled here. A rollback restores an earlier compatible bundle and does not reverse database changes. Keep store releases and OTA promotions manual. Apple and Google review rules still apply, including restrictions on downloaded executable code and changes to reviewed functionality.

References

- Apple review guidelines https://developer.apple.com/app-store/review/guidelines/#software-requirements
- Google Play device and network abuse policy https://support.google.com/googleplay/android-developer/answer/9888379
- Capgo channels https://capgo.app/docs/updates/channels/
- Capgo rollback https://capgo.app/docs/updates/rollback/
- Capgo native compatibility https://capgo.app/docs/updates/compatibility/

## Deployment prerequisites

1. Review both linked PRs and test in isolated previews. Configure PA_SHOT_RELEASE_GATEWAY_SECRET as the same independently generated secret of at least 32 characters on the two server deployments. Keep it server-only and separate from account signing keys.
2. Apply supabase/migrations/202612170001_game_release_management.sql to the Play Amplified Supabase project after approval. Existing policies start from explicit defaults. Confirm service-role access and founder app_metadata.
3. Coordinate deployment of both repositories. For previews set SHOT_CADDY_PREVIEW_ORIGIN on Play Amplified and PA_RELEASE_AUTHORITY_ORIGIN on Shot Caddy to their respective trusted Vercel preview origins. Production defaults point to the established domains. Do not deploy one side independently.
4. Verify founder sign-in, guest joining, each surface status, direct zone URLs, version gating, audit history and existing session behavior in staging. Test native devices with signed beta builds before submission.
5. Only after founder approval, create signed store builds and submit manually. No service purchase or production deployment is part of this implementation.

## Protected Preview connections

Keep Vercel Authentication enabled on both projects. Create a separate automation bypass credential on each target project. Store Shot Caddy's credential as `SHOT_CADDY_PREVIEW_BYPASS_SECRET` on the Play Amplified PR's Preview branch, and Play Amplified's credential as `PA_PREVIEW_BYPASS_SECRET` on the Shot Caddy PR's Preview branch. Do not reuse `PA_SHOT_RELEASE_GATEWAY_SECRET`.

The server attaches `x-vercel-protection-bypass` only when `VERCEL_ENV=preview` and the configured companion origin matches the expected project's Vercel hostname. Credentials never belong in public variables, browser URLs, mobile assets, or response headers. Server fetches reject redirects. Redeploy both previews after configuring credentials and use their stable branch URLs. Vercel protection remains enabled for visitors, and application authorization still controls founder access and guest participation. Guests testing a protected preview also need Vercel access; a game invitation alone does not bypass Vercel Authentication.
