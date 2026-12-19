# Android app (Trusted Web Activity)

QalbConverfy uses Next.js server rendering and hosted APIs, so the Android app should open the deployed website instead of exporting the frontend as static files. A Trusted Web Activity (TWA) keeps the site hosted and uses Chrome for the app surface.

## Prepare the website

1. Deploy the frontend to `https://qalbconverfy.zeaipc.in` from the repository's `frontend` root. Vercel uses `npm ci` and `npm run build`.
2. Confirm these URLs load over HTTPS:
   - `https://qalbconverfy.zeaipc.in/manifest.webmanifest`
   - `https://qalbconverfy.zeaipc.in/icon-192.png`
   - `https://qalbconverfy.zeaipc.in/icon-512.png`
3. Keep the final Android package ID consistent: `in.zeaipc.qalbconverfy`. Android package IDs cannot be changed after publishing.
4. Confirm the production site uses HTTPS, the Render API is healthy at `/health/ready`, and sign-in, uploads, chat, and public pages work in Chrome on Android.

## Create the Android Studio project

Install a supported Node.js version, Java JDK, Android SDK command-line tools, and Android Studio. Keep the Android SDK and Java tools available on `PATH`. Then run in PowerShell:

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

After creating the signing key, add `public/.well-known/assetlinks.json` to the frontend with the exact Android package ID and that key's SHA-256 certificate fingerprint, then redeploy. The file must match the certificate used for the installed APK. If Play App Signing is enabled later, also include the Play app-signing certificate fingerprint. Until the association is valid, Chrome may show browser UI instead of the trusted full-screen app. Do not publish a placeholder fingerprint.

Back up the release keystore and passwords securely. Never commit the keystore, passwords, signing properties, or private credentials to Git. The APK has not been generated or signed by this repository change; signing requires Android SDK tooling and a release keystore that only the owner should control.
