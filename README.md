# 狮熊账本 · Lion & Panda

An offline bookkeeping app for iOS and Android, for daily spending in **SGD** and **CNY**, with a Chinese and an English UI. Everything is stored on the phone in SQLite; nothing goes online.

Built with Expo (React Native) + TypeScript and Expo Router. The features were approved from the clickable prototype in `prototype/index.html`.

## Features

- **Recording:** quick add with a keypad, transfers between accounts (SGD ↔ CNY at your rate), edit and delete, recurring items (rent, subscriptions, salary)
- **Voice entry:** say or type "午饭 12块5 信用卡, 昨天打车十八块" and check the parsed records before saving
- **Seeing:** home summary per currency or combined, records with search and filters, monthly stats (donut, daily chart, ranking, change from last month)
- **Planning:** budgets per currency and per category with 80% / 100% warnings, accounts with live balances, custom categories
- **Settings and data:** 中文 / English, light / dark, app lock (passcode + Face ID or fingerprint), CSV export, backup and restore to a .json file

## Run

Voice entry uses native speech recognition, so it needs a development build (it does not run in Expo Go; the rest does).

```bash
npm install
npx expo run:ios        # builds and opens the iOS simulator (needs Xcode)
npx expo run:android    # needs Android Studio
```

After the first build, `npx expo start` is enough while you change JavaScript.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npm test          # logic tests: voice parser, balances, budgets, recurring items, CSV
```

## Release

### iOS

- App Store listing (English + Chinese), privacy answers and review notes: `store/app-store-listing.md`
- Screenshots for 6.9" iPhones (1320×2868): `store/screenshots/en` and `store/screenshots/zh`
- Privacy policy: [PRIVACY.md](PRIVACY.md) · Support: [SUPPORT.md](SUPPORT.md)
- Version `1.0.0`, build `1` (`app.json`). Raise `ios.buildNumber` for every upload.

### Android

- Google Play listing, Data safety answers and the release steps: `store/google-play-listing.md`
- Icon, feature graphic and framed 1080×1920 screenshots (English + Chinese): `store/google-play/`
- Version `1.0.0`, versionCode `1` (`app.json`). Raise `android.versionCode` for every upload.

Needs JDK 17 and the Android SDK (`brew install openjdk@17 android-commandlinetools`, then `sdkmanager` for the platform, build-tools and NDK the build asks for).

**Upload key (once).** Google Play only accepts bundles signed with your own upload key. Create it outside the repo and keep a copy somewhere safe:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/lionpanda-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Then add to `~/.gradle/gradle.properties` (not this repo):

```
LIONPANDA_UPLOAD_STORE_FILE=/Users/<you>/keys/lionpanda-upload.jks
LIONPANDA_UPLOAD_KEY_ALIAS=upload
LIONPANDA_UPLOAD_STORE_PASSWORD=<your password>
LIONPANDA_UPLOAD_KEY_PASSWORD=<your password>
```

`plugins/with-release-signing.js` makes release builds use it; without it they fall back to the debug key, which is fine for testing but rejected by Play.

**Build:**

```bash
npx expo prebuild --platform android
cd android && ./gradlew bundleRelease                     # app-release.aab for Google Play
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a   # app-release.apk to install directly
```

## Layout

- `src/app/`: screens. `(tabs)/` holds Home, Records, Stats and Me; `add`, `voice` and `pin` are modals; the rest are the pages under Me.
- `src/store/`: app state, loaded from SQLite at start and written through on every change
- `src/db/`: SQLite schema, default accounts and categories, backup import/export
- `src/lib/`: pure logic: money, dates, totals and budgets, recurring items, CSV, the voice parser
- `src/components/`: shared UI, charts, app lock
- `src/i18n/`: language choice; strings sit next to their code as `L('中文', 'English')`
- `design/icon/`: the icon generator (see its README)
- `plugins/`: Expo config plugins (Android release signing)
- `store/`: App Store and Google Play listings, screenshots and graphics
- `prototype/`: the approved HTML prototype

## Next

- Test on a real iPhone and Android phone (voice, Face ID, fingerprint)
- TestFlight / Google Play closed test, then release

## License

MIT © 2026 YANG HAI. See [LICENSE](LICENSE).
