# FinPilot PH mobile setup

The project targets Expo SDK 58. The identifiers com.finpilotph.app are placeholders. Confirm ownership before signing. The splash screen reuses the existing icon. No credentials, provisioning profiles or builds are included.

## Private testing

1. Follow README for PostgreSQL and the API. On a physical phone localhost is the phone. Keep the API on loopback behind a private HTTPS endpoint that proxies to port 5080. Bind the endpoint only to a trusted private network, restrict inbound access to the test device, and use a certificate with a matching hostname and a chain trusted by the device. Never forward a public port or bypass certificate checks. Verify /health over HTTPS on the phone. Use synthetic records only.
2. Set the non-secret origin in PowerShell, replacing the example host with that private name. Use a project .env.local or the corresponding EAS environment for builds. No trailing slash or /api suffix. EAS builders need the value at bundle time. Restart Metro after changing it.

       $env:EXPO_PUBLIC_API_URL="https://api.example.test"
       npx expo start --lan

3. On the same trusted LAN scan the QR code with an SDK-compatible Expo Go. If the installed client cannot load SDK 58 or a native module, use a development build. Android emulator development defaults to 10.0.2.2 and iOS Simulator to localhost on a Mac. Prefer trusted HTTPS. Production native startup requires HTTPS.
4. Test registration, secure session restore after restart, switching owners, keyboard and safe areas, offline handling, and export to private storage. In Settings choose a lead time and schedule device alerts. Check the permission prompt, denied state, foreground and background delivery, cancellation and sign-out. One generic local alert is scheduled per future trigger day at 09:00 Manila for events in the next 30 days. Refresh after changes. No background resync, remote push or web OS notifications.

## Signed builds require separate approval

Cloud builds upload project sources and may involve credentials or charges. Do not run these steps until authorized. Confirm project linking, API environment and signing access first. For development builds install the development client locally before building.

    npx expo install expo-dev-client
    npx eas-cli@latest login
    npx eas-cli@latest build:configure
    npx eas-cli@latest build --platform android --profile development
    npx expo start --dev-client --lan

For standalone Android testing run the following after signing approval.

    npx eas-cli@latest build --platform android --profile preview

Open the private build link on the Android phone, download the APK, allow installation for that source if required, install and revoke that permission. Alternatively use adb install -r with the downloaded APK path on an authorized USB device.

For iOS physical devices arrange Apple Developer team access, signing and ad hoc provisioning. Register the device before building. Install via the internal distribution link, enable Developer Mode when required and connect to Metro for development builds.

    npx eas-cli@latest device:create
    npx eas-cli@latest build --platform ios --profile development
    npx expo start --dev-client --lan

For a standalone internal iOS build use the preview profile. Later, after release review and authorization, use npx eas-cli@latest build --platform all --profile production with production HTTPS configuration and signing. Store submission requires separate authorization.

See Expo guidance for [development builds](https://docs.expo.dev/develop/development-builds/create-a-build/), [Android APKs](https://docs.expo.dev/build-reference/apk/), [internal distribution](https://docs.expo.dev/build/internal-distribution/), [notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) and [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/).
