# AsciiLive for COSMIC Wayland

This experimental Linux host runs 71 original [AsciiLive](https://github.com/samet04/AsciiLive) scenes from the parent repository. It adds a native GTK 4 gallery and a click-through background surface. WebKitGTK runs the original JavaScript locally. No browser extension, local server, admin privileges at runtime, or changes to the compositor are required.

## Run

Use a Wayland session with layer shell and a systemd user manager. On Pop!_OS 26.04 the dependencies are available as distribution packages.

```sh
sudo apt install python3-gi python3-cairo python3-gi-cairo gir1.2-gtk-4.0 gir1.2-gtk4layershell-1.0 libgtk4-layer-shell0 gir1.2-webkit-6.0
./linux/asciilive
```

Choose a scene and click **Apply wallpaper**. The wallpaper continues when the gallery closes. Use **Stop wallpaper** or run `./linux/asciilive --stop` to return to the underlying desktop. Startup at login is unchanged. Avoid running other animated backgrounds simultaneously.

To try a single scene in the foreground, run `./linux/asciilive --play koi --fps 12` and press Ctrl+C to stop. Use `--ambient` to avoid cursor tracking, or `--on-battery` to allow animation on battery power.

## Implementation and limits

- The launcher selects GTK's Cairo renderer. WebKit uses ephemeral storage with GPU acceleration and WebGL disabled. The host loads the upstream scripts in their original order and supplies the local JSON defaults in memory. It overrides FPS and restricts the page's network access with a content security policy.
- Only the first monitor and first advertised output are targeted. The optional cursor-only Wayland session uses ext-image-copy-capture-v1 position events. It requests no screen frames, clicks, or keystrokes. Mouse reaction depends on the individual wallpaper. Koi Pond follows motion. Click-only interactions remain unavailable behind the desktop. On unsupported compositors the animation continues without tracking.
- The catalog omits WebGL scenes, interactive games, and several scenes requiring additional host integrations. No audio capture, video import, Windows widgets, or online weather services are provided.
- The managed wallpaper runs as `asciilive-wallpaper.service` with limits of 768 MiB RAM and 32 MiB swap. Software rendering can use significant CPU. Close the preview and reduce FPS if needed. The gallery and direct foreground runs are outside this service.
- An optional local launcher can pass space-separated systemd user unit names in `ASCIILIVE_ALTERNATIVES` and a trusted executable path in `ASCIILIVE_RESTORE` to resume a previous wallpaper on stop. The helper receives the previously active unit name as its sole argument.

## Checks

Run `./linux/asciilive --test` for the catalog or `./linux/asciilive --test --desktop koi torii` for a temporary full-size check. Each test samples the scene's own canvas twice, checks contrast and JavaScript errors, and injects a pointer message. A changing image shows that animation runs. It does not prove every scene reacts to motion.

On a 1920 × 1080 COSMIC Wayland laptop, all 71 included scenes produced nonblank changing frames in the preview test. Koi Pond and Torii also passed the full-size test. A 25-second managed Koi Pond run at 15 FPS peaked at 186 MiB and used about 1.1 CPU cores. It received a live cursor event and the previous video was restored. Longer runs, suspend and multiple monitors remain untested.

## Attribution

Original AsciiLive project and wallpapers © 2026 AsciiLive contributors, [source](https://github.com/samet04/AsciiLive). This fork adds the Linux gallery, renderer host, cursor bridge, launcher and tests. The wallpaper source files are unchanged. The adaptation is distributed under the same [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) terms. See [LICENSE](../LICENSE) for details. This fork is independent of the upstream project.
