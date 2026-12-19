# Play Amplified mobile foundation

## Status

This is a feature-branch foundation. The two bundles have separate application IDs and native projects. Neither app has been signed, installed, submitted or published. No database migrations, purchases or production deployments are included.

| Target | Bundle ID | Bundled games |
| --- | --- | --- |
| Play Amplified: Disc Golf | com.playpointsystems.discgolf | Clear the Stack |
| Play Amplified: Social Games | com.playpointsystems.socialgames | On My List, That's Your Story?, Sounds Wrong! |

Other catalog entries open the existing web experience in the system browser. Classic Wolf, Redemption Wolf, Wolf Pack, Doubles Generator and QuickScore require further integration before they are bundled. The catalog does not treat a web handoff as native gameplay. ScoreCaddy naming and its precise relationship to QuickScore still need confirmation.

## Architecture audit

* The primary repository is a Next.js 16 App Router application with React 19, TypeScript and Tailwind. Server components, request headers, cookies, API routes, Supabase server access and Next proxy rules require a server. The normal Next build remains unchanged.
* The existing PWA has a manifest, a root-scope service worker and update handling under /play-amplified. The mobile bundle does not register that worker. Existing web caching and installation remain available.
* The mobile entry builds with Vite into local assets. Capacitor loads those assets in its WebView. There is no production server.url setting. Shared game clients, controls, rules, state engines and Tailwind styles are imported directly. The Next Link adapter handles local navigation.
* The shared master game catalog supplies names and launch paths. The mobile registry filters lanes and identifies which clients have adapters. Add an adapter and tests before marking another game as bundled.
* Game APIs remain on Vercel. Existing Supabase tables and game rules remain authoritative. The selected social clients poll room endpoints and use room credentials for player actions. Trivia also has a server-side Supabase Realtime stream. No new Realtime subscription or database is introduced.
* Existing web authentication uses Supabase identity and a signed HttpOnly game cookie. A new endpoint exchanges a verified Supabase access token for the same signed game claims. The native client keeps that game token in memory and sends it only to the supported game API families. The Next proxy verifies it and forwards the existing cookie to the route. Existing web requests continue using cookies. The native Supabase session uses Keychain or Android Keystore-backed storage through the secure-storage plugin. Room sessions continue using the existing browser storage format.
* Native Capacitor HTTP handles requests to the configured HTTPS API origin. The browser development server proxies /api to that origin. The native transport does not require permissive CORS on the web API. Device validation of headers, cookies, redirects and network behavior is still required.
* Shot Caddy is a separate private repository and owns the course game engines. Its main branch contains Capacitor dependencies and a config with optional CAPACITOR_SERVER_URL, but no committed native projects. Its sprint document describes device tests without providing the native projects in that tree. Play Amplified rewrites Shot Caddy routes and API namespaces to the dedicated Vercel zone. The existing zone is preserved. A shared static client package or an independently bundled Shot Caddy client is needed to bring those modes into the native shell without duplicating engines.
* No production PWA settings, game scoring rules, database schema or existing entitlements are changed. The web proxy adds narrowly scoped support for verified native game tokens and bearer-authenticated account deletion.

## Build locally

Use Node 22 or newer and npm. Install dependencies from the repository root.

```sh
npm ci
npm run mobile:disc
npm run mobile:social
```

Each command builds the target and syncs both native projects. Generated web assets are excluded from Git and must be regenerated after changes. The last command does not overwrite the other target's native project.

For a specific API environment use an HTTPS origin without a path.

```sh
PA_API_ORIGIN=https://your-approved-preview.example npm run mobile:disc
```

The default origin is https://playamplified.com. The new session endpoint must be deployed to the chosen API environment before native host sign-in works. This feature branch does not deploy it. Use an isolated test backend and test accounts for gameplay validation. Preview deployments may require Vercel protection configuration. Never put service-role keys, signing secrets or payment secrets in a mobile build.

Open the target project in the relevant IDE after syncing.

```sh
open mobile/native/disc-golf/ios/App/App.xcodeproj
open mobile/native/social-games/ios/App/App.xcodeproj
```

For Android, open mobile/native/disc-golf/android or mobile/native/social-games/android in Android Studio. Install Android SDK 36 and Java 21. For iOS, use a compatible Xcode installation on macOS and resolve Swift packages. Set the Apple team in Signing & Capabilities. Change version and build numbers for each release in Xcode and Android app/build.gradle.

## Mobile experience

The shell includes safe-area padding, status bar styling, launch artwork, haptics, native sharing in shared invite panels, QR scanning on demand, network status and Android back handling. It restores the last game route and existing client session storage. Native foreground return displays a resume guard over a game. Existing score confirmation and server version checks remain in charge of writes. Screen wake is opt-in and depends on WebView Wake Lock support.

The camera permission is requested by the scanner when used. Android backup is disabled. Custom URL schemes are registered separately for each target. Web invite links work in a browser without an app. Universal Links and Android App Links require domain association files, Apple team IDs, signing fingerprints and target-specific routing before they can open installed apps automatically. Both apps must avoid claiming the same URL paths. Do not enable broad domain associations without resolving that routing.

Offline play is not advertised as synchronized. Existing local Clear the Stack behavior can be evaluated on devices. Multiplayer actions require a network and authoritative server confirmation. There is no new offline score queue or automatic conflict resolution. Do not replay uncertain score submissions without checking the server state.

## Accounts and memberships

The native account screen supports existing email/password sign-in, sign-out and confirmed deletion through the existing authenticated deletion endpoint. Password reset, signup, email confirmation and social login need a native redirect and review before release. Browser and native accounts share the same Supabase identity and server-side game ownership checks.

The membership types describe free, Disc Golf, Social Games and All Access scopes. The product registry is empty and no billing SDK is active. Existing web game entitlements remain authoritative. Future store purchases require server-side receipt validation, transaction deduplication, renewal and refund handling, account association and restoration. A client-side membership value must never grant host access.

Apple generally requires in-app purchase for digital features under its App Review Guidelines, subject to applicable exceptions and storefront rules. Google Play generally requires Play Billing for digital features under its Payments policy, subject to applicable exceptions. Review current rules for each storefront before linking to web checkout. No native checkout is exposed here.

## Cloud builds

The manual GitHub Actions workflow builds an unsigned iOS simulator app and an Android debug APK. It does not sign distribution builds or publish to stores. Select the target under Actions → Mobile build checks. The Android artifact is retained for seven days. Running the workflow requires GitHub Actions access and may consume billable minutes.

| Provider | Integration and tradeoff | Indicative cost |
| --- | --- | --- |
| GitHub Actions | Existing GitHub workflow, macOS and Linux runners. Signing and store upload need additional credentials and workflow work. | Standard public-repo runners free. Private usage draws from allowance, then macOS $0.062/min and Linux 2-core $0.006/min at listed rates. |
| Codemagic | GitHub integration, macOS builds, signing and TestFlight/Play publishing workflows. Less signing setup to maintain. | Individual plan lists 250 free macOS M2 minutes/month. Check current limits before enabling paid usage. |
| Capgo | Capacitor-focused native builds and optional live updates. Additional vendor and release management. | Solo listed at $12/month billed annually or $14 monthly, with one build hour. |
| Capawesome Cloud | Git integration, native builds and store publishing, with optional live updates. | Plans start at $19/month with included build minutes. |

Start with the manual GitHub workflow. Consider Codemagic if signing and distribution maintenance becomes burdensome. No subscription or billing has been activated. For illustration, ten 20-minute macOS jobs at the listed metered rate cost $12.40 before allowances and storage. Actual duration varies.

Apple Developer Program membership is $99/year in the US. Google Play registration is $25 once. Existing Vercel and Supabase plans continue to apply. Additional usage may increase their bills.

## Store preparation and founder steps

1. Review the pull request and approve a safe preview environment for the new session endpoint. Configure public Supabase values and server-only secrets in the appropriate Vercel environments. Keep test data isolated.
2. Test the existing account and guest flows on real iPhone and Android devices with a browser guest. Confirm room creation, joining, scoring, rejoining, foreground return and network loss.
3. Enroll Play Point Systems LLC in Apple Developer and Google Play Console when ready. Confirm legal entity information and any required verification.
4. Configure bundle IDs, Apple distribution certificates and provisioning profiles, and a Google Play upload key. Keep signing material in CI secrets or a managed signing service.
5. Review the generated artwork, privacy policy at https://playamplified.com/privacy, support URL at https://playamplified.com/support, account deletion and data retention. Complete Apple privacy and Google Data safety disclosures based on actual SDK behavior.
6. Configure target-specific universal links and app links, screenshots, age ratings and review notes. Confirm digital purchase compliance before introducing billing.
7. Produce signed archives and use TestFlight and Google Play internal testing only after approval. Public submission requires separate approval.

## Verification

Local checks passed for both Vite asset builds and both Capacitor sync operations, the Next production build, TypeScript, lint and the full Vitest suite. Lint reports existing warnings. New tests cover target selection, inactive billing and transport credential scoping.

Native compilation and device tests remain open. This Linux environment has no Xcode or Android SDK. The Android Gradle wrapper attempt could not download its distribution because the network was unreachable. Browser automation could not install Chromium because the download connection reset. No live multiplayer, production database writes, native sign-in, native QR scan, native restoration or store submission was performed.

## References

* https://capacitorjs.com/docs/getting-started
* https://capacitorjs.com/docs/guides/deep-links
* https://developer.apple.com/app-store/review/guidelines/
* https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
* https://developer.apple.com/help/account/membership/program-enrollment/
* https://support.google.com/googleplay/android-developer/answer/9858738
* https://support.google.com/googleplay/android-developer/answer/6112435
* https://docs.github.com/en/billing/reference/actions-runner-pricing
* https://docs.codemagic.io/billing/pricing/
* https://capgo.app/native-build/
* https://capawesome.io/pricing/
