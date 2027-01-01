#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${JAVA_HOME:?JDK 21}" "${TOOLS:?Android build-tools 36}" "${PLATFORM:?android-36/android.jar}" "${BUNDLETOOL:?bundletool-all 1.18.2}" "${KEYSTORE:?upload PKCS12}" "${PASSFILE:?password file}"
export PATH="$JAVA_HOME/bin:$TOOLS:$PATH"
out=android/build
rm -rf "$out"
mkdir -p "$out"/{classes,base/dex,base/manifest}
node android/assets.mjs "$out/base/assets"
aapt2 compile --dir android/res -o "$out/res.zip"
aapt2 link --proto-format -I "$PLATFORM" --manifest android/AndroidManifest.xml -o "$out/resources.apk" "$out/res.zip"
unzip -qo "$out/resources.apk" -d "$out/base"
mv "$out/base/AndroidManifest.xml" "$out/base/manifest/"
javac -encoding UTF-8 --release 11 -cp "$PLATFORM" -d "$out/classes" android/MainActivity.java
d8 --min-api 26 --lib "$PLATFORM" --output "$out/base/dex" "$out"/classes/org/daanleig/dailysciencedigest/*.class
(cd "$out/base"; zip -qr ../base.zip .)
java -jar "$BUNDLETOOL" build-bundle --modules="$out/base.zip" --output="$out/digest.aab"
jarsigner -keystore "$KEYSTORE" -storepass:file "$PASSFILE" "$out/digest.aab" upload
java -jar "$BUNDLETOOL" validate --bundle="$out/digest.aab"
java -jar "$BUNDLETOOL" build-apks --bundle="$out/digest.aab" --output="$out/test.apks" --mode=universal --ks="$KEYSTORE" --ks-pass=file:"$PASSFILE" --ks-key-alias=upload --key-pass=file:"$PASSFILE"
unzip -p "$out/test.apks" universal.apk > "$out/digest.apk"
apksigner verify --verbose "$out/digest.apk"
aapt2 dump badging "$out/digest.apk" | head -10
