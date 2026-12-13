<div align="center">
  <img src="assets/images/icon.png" width="112" alt="Pocket app icon">
  <h1>Pocket</h1>
  <p><strong>Know what you can buy.</strong></p>
  <p>A private, offline money app for Android. No account, no server, no tracking.</p>
  <p>
    <img src="https://img.shields.io/badge/platform-Android-3DDC84" alt="Platform: Android">
    <img src="https://img.shields.io/badge/Expo_SDK-58-000020" alt="Expo SDK 58">
    <img src="https://img.shields.io/badge/TypeScript-6-3178C6" alt="TypeScript 6">
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
  </p>
</div>

<p align="center">
  <img src="docs/screenshots/home.png" width="19%" alt="Home screen with covered amounts">
  <img src="docs/screenshots/buy.png" width="19%" alt="A yes to the question Can I buy it?">
  <img src="docs/screenshots/dial.png" width="19%" alt="The dial for choosing a place">
  <img src="docs/screenshots/lock.png" width="19%" alt="The lock screen with an Unlock button">
  <img src="docs/screenshots/history.png" width="19%" alt="History of sample entries in the dark theme">
</p>

## Features

- **Your own places for money.** Create places such as Everyday, Savings or a new PC, each with its own icon, with or without a goal. Nothing is predefined.
- **Can I buy it?** Type a price and get a clear yes or no, without your balance being shown.
- **Covered amounts.** Amounts stay hidden until you press and hold the screen. You can turn this off in Settings.
- **Fingerprint lock.** Off by default. Opens with your phone's fingerprint or PIN, and locks again after a minute away.
- **Repeating money.** Salary, rent and subscriptions come up every month. Pocket asks first, so nothing is added without your yes.
- **History.** Everything in, out and moved in one list, with totals for each month.
- **Places that don't count.** Leave a place out of your total and out of "Can I buy it?".
- **The dial.** Turn, flick or tap to pick a place, then enter money in or money spent.
- **Monthly view.** Compare your spending with the month before, see where it went and browse every entry.
- **Copies you control.** Save all records to a file and bring them back. Files are checked first, and bringing one back can be undone.
- **Made to fit you.** Light and dark themes, more than 50 currencies and support for reduced motion.

## Privacy

Records are stored only on the device, and Android cloud backup is turned off. Pocket has no account, analytics or ads.

A build with Expo updates configured contacts Expo to look for new app versions. That check never includes your records. This repository has no update address, so updates are off until you add your own.

The fingerprint lock covers the screen. It does not encrypt the records.

Saved copies are **not encrypted**, so keep them somewhere private.

## Getting started

You need [Node.js](https://nodejs.org) 22.13 or newer (an LTS version is recommended) and [Expo Go](https://expo.dev/go) on your phone.

```bash
git clone https://github.com/yassinemaazaoui114-git/MyPocket.git
cd MyPocket
npm install
npm start
```

Scan the QR code with Expo Go, with the phone and computer on the same Wi-Fi. To preview the app in a browser, run `npm run web`.

Choose **Try it with sample data** on the welcome screen to explore the app with invented records.

### Build an Android APK

Builds use [EAS](https://docs.expo.dev/build/introduction/) and need a free Expo account. First change `android.package` in `app.json` to your own app ID, then run:

```bash
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
```

## Tech stack

| Area | Tools |
|---|---|
| App | React Native, Expo, TypeScript |
| Navigation | Expo Router |
| Motion and gestures | Reanimated, Gesture Handler |
| Drawing | React Native SVG |
| Storage | AsyncStorage |

## Project structure

```text
src/
├── app/   Screens, one file per route
├── lib/   Records, money, dates, copies and theme
└── ui/    Shared components, charts and animations
```

Amounts are stored as whole thousandths (12.50 is saved as 12500), which avoids rounding errors. Changing the currency changes the symbol only and does not convert amounts.

## Development

| Command | Purpose |
|---|---|
| `npm start` | Start the development server |
| `npm run web` | Open the browser preview |
| `npm run typecheck` | Check types |
| `npm run lint` | Check code style |
| `npx expo-doctor` | Check dependencies and configuration |

## Credits

- Icons by [Lucide](https://lucide.dev)
- [Urbanist](https://fonts.google.com/specimen/Urbanist) typeface
- The number pad, undo bar and sliding control began as free [gluestack](https://gluestack.io/patterns) patterns

## License

Released under the [MIT License](LICENSE).
