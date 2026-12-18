# Android app (Trusted Web Activity)

QalbConverfy uses Next.js server rendering and hosted APIs, so the Android app should open the deployed website instead of exporting the frontend as static files. A Trusted Web Activity (TWA) keeps the site hosted and uses Chrome for the app surface.

## Prepare the website

1. Deploy the frontend to `https://qalbconverfy.zeaipc.in`.
2. Confirm these URLs load over HTTPS:
   - `https://qalbconverfy.zeaipc.in/manifest.webmanifest`
   - `https://qalbconverfy.zeaipc.in/icon-192.png`
   - `https://qalbconverfy.zeaipc.in/icon-512.png`
3. Keep the final Android package ID consistent. A suggested ID is `in.zeaipc.qalbconverfy`; Android package IDs cannot be changed after publishing.

## Create the Android Studio project

Install Node.js 18 or newer, then run:

```powershell
npm install --global @bubblewrap/cli
New-Item -ItemType Directory -Force android-twa
Set-Location android-twa
bubblewrap init --manifest https://qalbconverfy.zeaipc.in/manifest.webmanifest
```

During initialization, confirm the website URL and package ID, and configure the signing key. Keep the keystore and its passwords backed up securely; do not put them in Git or share them.

Open the generated Android project in Android Studio. Use **Build > Generate Signed Bundle / APK > APK**, select the release signing key, and build the signed APK. Bubblewrap can also build the project from its directory with `bubblewrap build`.

## Verify the domain

A TWA needs a Digital Asset Links file hosted at:

`https://qalbconverfy.zeaipc.in/.well-known/assetlinks.json`

After creating the signing key, publish the JSON containing the exact Android package ID and that key's SHA-256 certificate fingerprint. The file must match the certificate used for the installed APK. If Play App Signing is enabled later, also include the Play app-signing certificate fingerprint. Until the association is valid, Chrome may show browser UI instead of the trusted full-screen app.

The APK has not been generated or signed by this repository change; signing requires your Android SDK and private keystore.
