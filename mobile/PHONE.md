# Try the app on your phone

These steps run on your Windows computer, in PowerShell or the VS Code terminal.

## 1. Get the code

First time:

```
git clone https://github.com/erickmalz/MHANDISI-MAKINI.git
cd MHANDISI-MAKINI
git checkout mobile-app
```

Already have the repository:

```
cd MHANDISI-MAKINI
git fetch
git checkout mobile-app
git pull
```

## 2. Open it in Expo Go

```
cd mobile
npm install
npx expo start
```

- A QR code appears in the terminal.
- **Android:** open Expo Go and tap "Scan QR code".
- **iPhone:** open the Camera app and point it at the QR code.
- Your phone and computer must be on the same Wi-Fi. If they aren't, or it won't connect, stop it
  (Ctrl+C) and run `npx expo start --tunnel` instead.
- Update Expo Go from the Play Store or App Store first. This app uses Expo SDK 58, and an older
  Expo Go can't open it.

Edits on the computer show on the phone straight away. Data you enter stays on that phone.

## 3. Make an Android install file (APK)

This builds the real app in Expo's cloud, so you can install it without Expo Go and send it to others.

```
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p android --profile preview
```

- `init` links the app to your Expo account the first time. Say yes when it asks to create a project.
- The build takes about 10 to 20 minutes. When it's done, it prints a link and a QR code. Open it on
  the phone to download and install the APK. Android may ask you to allow installs from your browser.

The iPhone version needs an Apple Developer account (USD 99 a year) before it can be installed
outside Expo Go.

## What to try

1. Add a project, a few stages and some money in and out. Check the totals.
2. Share a project file to yourself on WhatsApp, delete the project, then import the file back.
3. Open Backup (the icon at the top right of Projects), tap Back up now, then "Save to Drive or share"
   and save it to Google Drive.
4. Close the app fully and open it again. Your projects should still be there.
