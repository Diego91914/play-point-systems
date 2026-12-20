# Private iPhone test: Social Games

On My List is the first game to validate. This is a development build of
`com.playpointsystems.socialgames`; it does not replace the PWA or publish an app.

## Install from your Mac

Use Xcode, Node 22 or newer, and the Play Point Systems repository's
`feature/native-mobile-foundation` branch. Do not merge the draft PR to do this.

```sh
npm ci
export PA_TARGET=social-games
export PA_RELEASE_CHANNEL=development
export PA_API_ORIGIN=https://play-point-systems-git-feature-nati-4769f5-diego91914s-projects.vercel.app
npm run mobile:build
npx cap sync ios
open mobile/native/social-games/ios/App/App.xcodeproj
```

In Xcode, add your Apple Account, choose the App target, and select your team
under Signing & Capabilities with automatic signing. Connect and select your
iPhone, enable Developer Mode if Xcode asks, and press Run. A free Personal
Team can test locally on your own device; TestFlight needs paid membership.
If Apple reports that the bundle identifier cannot be registered to your team,
resolve team ownership before changing the production app identifier.

## Access check before hosting

The configured backend is the protected PR Preview. Server-to-server Preview
credentials are deliberately absent from the app. Native API calls must pass
Vercel protection independently of the founder login; a Vercel login in Safari
does not prove native HTTP access. Until that access has been verified, a
compiled app is not evidence that live hosting works. Do not put automation
bypass credentials or any server secret in a mobile build, or disable Preview
protection to work around this.

After API access is verified, sign into your founder account and test On My List
hosting, invited browser guests, answers, round completion, background/resume,
and reconnecting. Other catalog entries remain governed by existing server
release settings. This build does not change release policies.

## Build artifacts

The draft branch's Private Social Games iOS build workflow compiles an unsigned
iPhone archive on a Mac runner and saves it with the build log for seven days.
The archive is not an installable IPA; signing and device validation remain
separate steps. Nothing is uploaded to App Store Connect.
