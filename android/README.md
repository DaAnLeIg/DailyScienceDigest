# Daily Science Digest for Android

The Android build packages the existing UI locally and fetches only the public daily JSON feed over HTTPS. It keeps bookmarks in the app's WebView profile. To move bookmarks from the website, export them from Bookmarks and import the JSON file in the app. An initial network connection and an up-to-date Android System WebView are required. Uninstalling clears local data.

## Build

Use Linux, Bash, zip, unzip, Node 22 or later, JDK 21, Android SDK Platform 36, Build Tools 36.0.0 and bundletool-all 1.18.2. Set absolute paths in the environment.

| Variable | Path |
| --- | --- |
| JAVA_HOME | JDK root |
| PLATFORM | android-36/android.jar |
| TOOLS | build-tools/36.0.0 |
| BUNDLETOOL | bundletool-all-1.18.2.jar |
| KEYSTORE | Private PKCS12 keystore with alias upload |
| PASSFILE | Private file with the single keystore and key password |

Keep the keystore and password outside Git. Run npm run check and bash android/build.sh from the repository root. The signed bundle and universal test APK appear in android/build. Increment versionCode in the manifest for each subsequent Play upload. A locally signed APK and a Google Play installation may use different signing certificates. Export bookmarks before uninstalling.

## Verification

Test a fresh installation online, all six sections, RTL and LTR, search, saved filters, external links, the back gesture, the file picker, bookmark round trips and an offline relaunch after caching. Verify the seven-day cutoff on both sides of midnight in Jerusalem. The website deployment workflow does not use the Android directory.
