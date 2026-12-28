# Security

## Reporting a vulnerability

Please don't open a public issue. Use **Security → Report a vulnerability** in this repository, so that the report stays private until a fix is out. Include the AsciiLive version, your Windows version and the steps to reproduce the problem.

## Supported versions

Only the latest release gets security fixes. AsciiLive checks for updates by itself and shows them in an update window.

## How AsciiLive protects you

- It runs without administrator rights and installs only for your user account.
- Wallpapers from other people run without internet access and can only read their own folder. They get no access to camera, microphone, location or clipboard and can't start programs or downloads. You can allow internet access for wallpapers in your own folder in the advanced settings. While that is on, a second, deeper lock is off for all wallpapers.
- Community wallpapers are checked against the size and checksum listed in the gallery before they are installed.
- Updates are only downloaded from the releases of this repository and only installed if the SHA-256 checksum reported by GitHub matches.
- The .NET runtime is part of the app. Security updates for it arrive with a new AsciiLive release. The WebView2 runtime (the browser part) is updated automatically by Microsoft.
- The Android app only contains the built-in wallpapers. Its single permission is internet access, limited by the app to the weather service open-meteo.com. The WebView is updated through the Play Store.
