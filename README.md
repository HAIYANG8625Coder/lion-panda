# 狮熊账本 · Lion & Panda

An offline bookkeeping app for iOS and Android, for daily spending in **SGD** and **CNY**, with a Chinese and an English UI. Everything is stored on the phone in SQLite; nothing goes online.

Built with Expo (React Native) + TypeScript and Expo Router. The features were approved from the clickable prototype in `prototype/index.html`.

## Features

- **Recording:** quick add with a keypad, transfers between accounts (SGD ↔ CNY at your rate), edit and delete, recurring items (rent, subscriptions, salary)
- **Voice entry:** say or type "午饭 12块5 信用卡, 昨天打车十八块" and check the parsed records before saving
- **Seeing:** home summary per currency or combined, records with search and filters, monthly stats (donut, daily chart, ranking, change from last month)
- **Planning:** budgets per currency and per category with 80% / 100% warnings, accounts with live balances, custom categories
- **Settings and data:** 中文 / English, light / dark, app lock (passcode + Face ID), CSV export, backup and restore to a .json file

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

- App Store listing (English + Chinese), privacy answers and review notes: `store/app-store-listing.md`
- Screenshots for 6.9" iPhones (1320×2868): `store/screenshots/en` and `store/screenshots/zh`
- Privacy policy: [PRIVACY.md](PRIVACY.md) · Support: [SUPPORT.md](SUPPORT.md)
- Version `1.0.0`, build `1` (`app.json`). Raise `ios.buildNumber` for every upload.

## Layout

- `src/app/`: screens. `(tabs)/` holds Home, Records, Stats and Me; `add`, `voice` and `pin` are modals; the rest are the pages under Me.
- `src/store/`: app state, loaded from SQLite at start and written through on every change
- `src/db/`: SQLite schema, default accounts and categories, backup import/export
- `src/lib/`: pure logic: money, dates, totals and budgets, recurring items, CSV, the voice parser
- `src/components/`: shared UI, charts, app lock
- `src/i18n/`: language choice; strings sit next to their code as `L('中文', 'English')`
- `design/icon/`: the icon generator (see its README)
- `prototype/`: the approved HTML prototype

## Next

- Test on a real iPhone (voice, Face ID) and build for Android
- TestFlight / Google Play release

## License

MIT © 2026 YANG HAI. See [LICENSE](LICENSE).
