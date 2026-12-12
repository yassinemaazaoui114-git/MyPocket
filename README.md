# Pocket

A personal spending tracker for iPhone and Android. Everything is stored on the phone; there is no account and no server.

## Open it on your phone

1. Install **Expo Go** from the App Store or Google Play (this project uses Expo SDK 58).
2. Put the phone on the same Wi-Fi as this computer.
3. Run `npx expo start` here and scan the QR code: with the Camera app on iPhone, inside Expo Go on Android.

On an iPhone, Expo Go also asks for a free Expo account, signed in both in the app and on the computer (`npx expo login`). That is a rule of Expo Go, not of Pocket.

## Where things are

- `src/app` – one file per screen
- `src/lib` – saved data (`store.ts`), money, dates, place icons, colours (`theme.ts`)
- `src/ui` – shared pieces: the opening transition (`expand.tsx`), number pad, wallet, hills, charts, undo bar

## The design

- **Amounts are covered** until the screen is held (`ui/peek.tsx`). It can be turned off in Settings.
- **Places** (`app/place.tsx`): you add your own places for money, each with or without a goal. Nothing is predefined.
- **Can I buy it?** (`app/buy.tsx`): yes if the place you pick holds enough.
- **The dial** (`ui/dial.tsx`) on the plus screen picks the place, for money in or money spent. Its middle button opens into the keypad.
- **The wallet** (`ui/wallet.tsx`) is the app icon in parts that move. The opening animation (`ui/opening.tsx`) starts from the same picture as the still start-up image, so their sizes must match (`imageWidth` in `app.json`).

Money is stored as whole thousandths, so totals never drift. Changing the currency changes the symbol and does not convert amounts.

Checks: `npm run typecheck`, `npm run lint`, `npx expo-doctor`.

## Credits

The number pad, undo bar and sliding control began as free screens on [gluestack.io](https://gluestack.io/patterns). Icons: Lucide. Font: Urbanist.
