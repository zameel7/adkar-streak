<div align="center">
  <picture>
 <source media="(prefers-color-scheme: dark)" srcset="./Screenshots/light-logo.png" width="100px">
 <img alt="Logo of Adkar Champ" width="100px" src="./Screenshots/dark-logo.png">
</picture>
  <h1>Adkar Champ</h1>
</div>

<br>

<div align="center">

![GitHub](https://img.shields.io/badge/Version-4.1.0-blue)
![GitHub](https://img.shields.io/badge/Platform-Android-lightgrey)
![GitHub](https://img.shields.io/badge/Status-Active-brightgreen)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/zameel7/adkar-streak/blob/main/LICENSE.md)
![GitHub issues](https://img.shields.io/github/issues/zameel7/adkar-streak)

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/zameel7)

</div>

<div align="center">
  <a href='https://play.google.com/store/apps/details?id=com.zameel7.adkarstreak&pcampaignid=pcampaignidMKT-Other-global-all-co-prtnr-py-PartBadge-Mar2515-1'>
    <img alt='Get it on Google Play' src='https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png' width="200"/>
  </a>
  <br>
  <a href="https://apps.apple.com/app/id6851937934">Get it on the App Store</a>
</div>

<div align="center">Welcome to Adkar Champ! This app is designed to help you remember Allah and keep track of your daily adkar. We also have streaks to keep you motivated. If you like our app, please consider supporting me by buying me a coffee. <br><br><b>Jazakallah Khair!</b></div>
<br>

## Screenshots

<div align="center">
  <img src="./Screenshots/1.png" alt="Screenshot 1" width="245">
  <img src="./Screenshots/2.png" alt="Screenshot 2" width="245">
  <img src="./Screenshots/3.png" alt="Screenshot 3" width="245">
</div>

## Development

1. **Install dependencies**

    ```bash
    npm install
    ```

2. **Start the app**
    ```bash
    npx expo start
    ```

> For iOS development, please switch to the `ios` branch as LinearGradient is not supported in iOS.

### Cloud sync (optional)

The app works fully offline. Cloud sync (powered by Supabase) is an optional feature users can enable from **Settings → Cloud Sync**.

For local development, copy your Supabase credentials into `.env.local` (gitignored):

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

For EAS production builds, register the same values as project secrets so they're injected at build time:

```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value <url>
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <key>
```

If either secret is missing the app still launches normally — the Cloud Sync section just stays in its signed-out state and surfaces a friendly "Cloud sync isn't configured" notice.

### Versioning

`eas.json` is configured with `"appVersionSource": "remote"`, so the Android `versionCode` is managed by EAS on the server (not in `app.json`). Production builds use `autoIncrement: true`. Manage the value with:

```bash
eas build:version:get -p android
eas build:version:set -p android
```

In the output, you'll find options to open the app in a

-   [Development build](https://docs.expo.dev/develop/development-builds/introduction/)
-   [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
-   [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
-   [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

## Todo

- [ ] Reiterate on how the streak should be calculated?
- [x] Update adkar list from current to those from Hisnul Muslim
- [ ] Add transliteration and virtue for each adkar and turn off and on from settings
- [ ] Add a modal or welcome screen for the first time users to explain how app works
- [x] Undo mark read for hadees
- [x] Adkar card swipe should auto scroll to top
- [x] Add a feature to share the app
- [x] Add a toggle to switch between light and dark mode
- [ ] Change font size from settings
- [x] Turn off and on translations from settings
- [ ] Add hijri calendar tab
- [x] Change the date in the header to hijri date
- [ ] Add translation option in settings and Malayalam translation for adkar
- [ ] Add a widget for the home screen
- [x] Adkar card header should have a progress for adkar completion
- [x] Add a counter for the number of adkar read
- [ ] Better UI/UX for the entire app

## Contributing

Contributions are always welcome! Please read the [contribution guidelines](./CONTRIBUTING.md) first.

<br>

<span style="color: #9998;">Google Play and the Google Play logo are trademarks of Google LLC.</span>
