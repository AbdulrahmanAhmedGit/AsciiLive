# AsciiLive for Android

The Android app puts the same wallpapers on your phone's home screen as real live wallpapers. They react to your finger instead of the mouse. The code is in [`android/`](../android).

[Install](#install) · [What is different on the phone](#what-is-different-on-the-phone) · [Build](#build) · [How it works](#how-it-works) · [Signing](#signing)

> [!NOTE]
> The Android version is new. If a wallpaper runs badly on your phone, please open an issue with the phone model and the name of the wallpaper.

## Install

1. Download **`AsciiLive-android.apk`** from the [latest release](https://github.com/samet04/AsciiLive/releases/latest) on your phone and open it.
2. Android asks whether your browser may install apps. Allow it for this one time.
3. Open **ascii live**, pick a wallpaper, tap **Set as wallpaper** and choose the home screen or home and lock screen.

Requires Android 8.0 or later. The app draws with *Android System WebView*, so keep that up to date in the Play Store.

## What is different on the phone

- Wallpapers run in portrait with smaller characters. The large creatures are scaled down so that they fit.
- Taps and swipes on the home screen take the place of the mouse. This can be turned off in the settings.
- **Performance** has three levels that limit resolution and frame rate. When the home screen is not visible, the wallpaper stops completely. In battery saver mode it stays as a still image, if you want.
- **Change automatically** picks another wallpaper every time the screen turns on, every hour or every day, from all wallpapers or only from your favorites.
- *My desktop* comes with four finished arrangements for portrait. The tile editor is only in the Windows app.
- The music visualizer shows its demo animation, because the app does not ask for access to the microphone.
- Pets, clips, the screen saver, photo and video import and the community gallery are only in the Windows app.

## Build

Requires JDK 17 or later and the Android SDK (platform 36). Android Studio works too: open the `android` folder.

```bash
cd android
./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease      # signed if keystore.properties exists
```

There is no second copy of the wallpapers. The build takes them from `wallpapers/` and the texts from `ui/i18n.js`, so a new wallpaper is automatically in the app. Only the portrait preview has to be created once:

```bash
python tools/build_android_thumbs.py <id>
```

A wallpaper can set its own starting values for the phone in `wallpaper.json`, next to `properties`:

```json
"mobile": { "size": 0.6 }
```

## How it works

| File | |
|---|---|
| `WallService.kt` | the live wallpaper: a virtual display on the wallpaper surface with a WebView on it, touch, pausing, colors for Material You |
| `MainActivity.kt` | the gallery and the bridge to it |
| `Web.kt` | serves the files from the app and blocks everything else |
| `Store.kt` | settings, favorites, automatic change |
| `assets/app/` | the gallery (HTML, CSS, JavaScript) |

The only permission is internet access, and it is used only for the weather from open-meteo.com. The app blocks every other address itself. There are no ads, no accounts and no tracking.

## Signing

Android only installs an update if it is signed with the same key as the installed version. The key is not in the repository. For a local build, create `android/keystore.properties`:

```properties
storeFile=/path/to/asciilive.jks
storePassword=…
keyAlias=asciilive
keyPassword=…
```

The GitHub Action builds a signed APK and attaches it to the release if the repository has the secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`. Without them it only checks that everything builds.

For a new version, raise `versionCode` and `versionName` in `android/app/build.gradle.kts`.
