import ctypes
import os
import sys
from pathlib import Path

import gi

ctypes.CDLL("libgtk4-layer-shell.so.0", mode=ctypes.RTLD_GLOBAL)
gi.require_version("Gtk4LayerShell", "1.0")
gi.require_version("Gtk", "4.0")
gi.require_version("WebKit", "6.0")
gi.require_version("Gdk", "4.0")
gi.__path__.append(
    str(Path.home() / ".local/share/asciilive-deps/usr/lib/python3/dist-packages/gi")
)
gi.require_foreign("cairo")
import argparse
import json
import re
import signal
import subprocess

import cairo
from gi.repository import Gdk, Gio, GLib, GLibUnix, Gtk, WebKit
from gi.repository import Gtk4LayerShell as Layer
from pointer import Pointer

ROOT = Path(__file__).resolve().parents[1] / "wallpapers"
EXCLUDED = {"benchmark", "musik", "live-wetter", "kacheln", "prozesse", "systemstart"}


def scenes():
    items = {}
    for f in sorted(ROOT.glob("*/wallpaper.json")):
        key = f.parent.name
        if key.startswith(("_", "spiel-")) or key in EXCLUDED:
            continue
        index = (f.parent / "index.html").read_text()
        if any(x in index for x in ("deep.js", "rig.js", "livescape.js")):
            continue
        meta = json.loads(f.read_text())
        items[key] = meta.get("i18n", {}).get("en", {}).get("name", meta["name"])
    return items


CATALOG = scenes()


def document(key, fps):
    if key not in CATALOG:
        raise ValueError("Unsupported scene")
    directory = ROOT / key
    meta = json.loads((directory / "wallpaper.json").read_text())
    # Keep the upstream files intact. Supply the manifest in memory, without a server.
    props = meta.setdefault("properties", {})
    props.setdefault("fps", {})["default"] = fps
    page = """<!doctype html><html><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:">
    </head><body style="background:black"><script>
    window.fetch=async url=>{{
      if (url!=='wallpaper.json') throw Error('Offline mode');
      return new Response(JSON.stringify({}));
    }};
    window.sceneErrors=[];
    addEventListener('error',e=>sceneErrors.push(e.message));
    addEventListener('unhandledrejection',e=>sceneErrors.push(String(e.reason)));
    </script>""".format(json.dumps(meta).replace("<", "\\u003c"))
    scripts = re.findall(
        r'<script src="([^"]+)"', (directory / "index.html").read_text()
    )
    for src in scripts:
        script = (directory / src).resolve()
        if script.parent not in (directory, ROOT / "_shared") or script.suffix != ".js":
            raise ValueError(src)
        page += (
            "<script>"
            + script.read_text().replace("</script>", r"<\/script>")
            + "</script>"
        )
    return page + "</body></html>"


def webview():
    view = WebKit.WebView(network_session=WebKit.NetworkSession.new_ephemeral())
    settings = view.get_settings()
    settings.set_hardware_acceleration_policy(WebKit.HardwareAccelerationPolicy.NEVER)
    settings.set_enable_webgl(False)
    view.set_is_muted(True)
    view.set_hexpand(True)
    view.set_vexpand(True)
    return view


def js(view, expression, result=None):
    def done(v, task, *_):
        try:
            value = v.evaluate_javascript_finish(task).to_string()
        except GLib.Error as err:
            value = "Error " + str(err)
        result(value)

    view.evaluate_javascript(
        expression, -1, None, None, None, done if result else None, None
    )


def motion(view, xy):
    scale = view.get_scale_factor()
    x, y = xy or (0, 0)
    message = {
        "asciilive": "mouse",
        "fx": x / max(1, view.get_width() * scale),
        "fy": y / max(1, view.get_height() * scale),
        "inside": xy is not None,
        "down": False,
    }
    js(view, "window.postMessage(" + json.dumps(message) + ', "*")')


def layer(win):
    if not Layer.is_supported():
        raise RuntimeError("This desktop lacks Wayland layer shell")
    Layer.init_for_window(win)
    Layer.set_namespace(win, "asciilive-linux")
    Layer.set_layer(win, Layer.Layer.BACKGROUND)
    Layer.set_keyboard_mode(win, Layer.KeyboardMode.NONE)
    Layer.set_exclusive_zone(win, -1)
    Layer.set_monitor(win, Gdk.Display.get_default().get_monitors().get_item(0))
    for edge in (Layer.Edge.LEFT, Layer.Edge.TOP, Layer.Edge.RIGHT, Layer.Edge.BOTTOM):
        Layer.set_anchor(win, edge, True)
    win.connect("realize", lambda w: w.get_surface().set_input_region(cairo.Region()))


CHECK = """(()=>{
 const c=document.querySelector('canvas');
 if(!c || !window.AsciiLive) return 'missing '+window.sceneErrors;
 const probe=document.createElement('canvas');probe.width=96;probe.height=54;
 const ctx=probe.getContext('2d');ctx.drawImage(c,0,0,96,54);
 const a=ctx.getImageData(0,0,96,54).data;
 let h=0,lo=255,hi=0;
 for(let i=0;i<a.length;i+=4){
   const b=a[i]+a[i+1]+a[i+2];lo=Math.min(lo,b);hi=Math.max(hi,b);
   h=Math.imul(h^b,16777619);
 }
 return JSON.stringify([c.width,c.height,hi-lo,h,AsciiLive.mouse.inside,sceneErrors]);
})()"""


def test(keys, full=False):
    win = Gtk.Window()
    if full:
        layer(win)
    else:
        win.set_default_size(640, 360)
    v = webview()
    v.set_can_target(False)
    win.set_child(v)
    win.present()
    loop = GLib.MainLoop()
    fails = []
    waiting = list(keys)
    reads = []

    def step():
        if not waiting:
            loop.quit()
            return
        reads.clear()
        v.load_html(document(waiting[0], 15), None)

    def received(text):
        reads.append(text)
        if len(reads) == 1:
            motion(v, (120, 120))
            delay = (
                4200
                if waiting[0] in {"fehlersuche", "firmware", "taschenrechner"}
                else 420
            )
            GLib.timeout_add(delay, lambda: js(v, CHECK, received))
            return
        key = waiting.pop(0)
        try:
            a, b = map(json.loads, reads)
            ok = a[2] > 0 and b[2] > 0 and b[4] and not b[5]
            animated = a[3] != b[3]
        except (ValueError, TypeError):
            ok = animated = False
        if not ok:
            fails.append(key)
        print(
            "OK" if ok else "FAIL",
            key,
            "moving" if animated else "static",
            *reads,
            flush=True,
        )
        step()

    def loaded(view, event):
        if event == WebKit.LoadEvent.FINISHED:
            GLib.timeout_add(650, lambda: js(v, CHECK, received))

    v.connect("load-changed", loaded)
    step()
    loop.run()
    win.destroy()
    sys.exit(bool(fails))


if __name__ == "__main__" and "--test" in sys.argv:
    test(
        [s for s in sys.argv[1:] if not s.startswith("--")] or list(CATALOG),
        "--desktop" in sys.argv,
    )

UNIT = "asciilive-wallpaper.service"
LAUNCHER = Path(__file__).resolve().with_name("asciilive")


def play(key, fps, reactive, battery):
    win = Gtk.Window()
    layer(win)
    view = webview()
    view.set_can_target(False)
    win.set_child(view)
    loop = GLib.MainLoop()
    state = {
        "paused": False,
        "dirty": False,
        "ready": False,
        "point": None,
        "pointer": None,
    }

    def update(pos):
        state.update(dirty=True, point=pos)

    def send():
        if state["dirty"] and state["ready"] and not state["paused"]:
            state["dirty"] = False
            motion(view, state["point"])
        return True

    def power(*args):
        flag = proxy.get_cached_property("OnBattery") if proxy else None
        state["paused"] = bool(battery and flag and flag.unpack())
        if state["ready"]:
            js(view, "window.AsciiLive?.setPaused(" + json.dumps(state["paused"]) + ")")
        if state["paused"] and state["pointer"]:
            state["pointer"].close()
            state["pointer"] = None
        elif reactive and not state["paused"] and not state["pointer"]:
            try:
                state["pointer"] = Pointer(update)
            except (KeyError, OSError):
                print(
                    "Cursor tracking unavailable. Running ambient animation.",
                    flush=True,
                )

    def ready(v, event):
        if event == WebKit.LoadEvent.FINISHED:
            state["ready"] = True
            power()
            GLib.timeout_add(
                1700,
                lambda: js(v, CHECK, lambda s: print("Canvas check", s, flush=True)),
            )

    proxy = None
    if battery:
        try:
            proxy = Gio.DBusProxy.new_for_bus_sync(
                Gio.BusType.SYSTEM,
                Gio.DBusProxyFlags.NONE,
                None,
                "org.freedesktop.UPower",
                "/org/freedesktop/UPower",
                "org.freedesktop.UPower",
                None,
            )
            proxy.connect("g-properties-changed", power)
        except GLib.Error:
            pass
    view.connect("load-changed", ready)
    view.connect("web-process-terminated", lambda *_: loop.quit())
    win.present()
    view.load_html(document(key, fps), None)
    GLib.timeout_add(40, send)
    GLibUnix.signal_add(GLib.PRIORITY_DEFAULT, signal.SIGTERM, loop.quit)
    loop.run()
    if state["pointer"]:
        state["pointer"].close()
    win.destroy()


def running(unit):
    return subprocess.call(["systemctl", "--user", "is-active", "--quiet", unit]) == 0


# Optional mutually exclusive wallpaper services are supplied by the local launcher.
def alternatives():
    return [
        u
        for u in os.getenv("ASCIILIVE_ALTERNATIVES", "").split()
        if re.fullmatch(r"[a-zA-Z0-9_.-]+\.service", u)
    ]


RETURN = Path(GLib.get_user_runtime_dir()) / "asciilive-previous"


def stop():
    if running(UNIT):
        subprocess.run(["systemctl", "--user", "stop", UNIT], check=True)
    if RETURN.exists():
        previous = RETURN.read_text()
        RETURN.unlink()
        if previous in alternatives() and not any(running(u) for u in alternatives()):
            # A transient wallpaper unit has no installed unit file. Its local
            # launcher can supply an explicit restoration helper.
            helper = os.environ.get("ASCIILIVE_RESTORE")
            if helper:
                subprocess.run([helper, previous], check=True)
            else:
                subprocess.run(["systemctl", "--user", "start", previous], check=True)


def start(key, fps, reactive, battery):
    for u in alternatives():
        if running(u):
            RETURN.write_text(u)
            break
    if running(UNIT):
        subprocess.run(["systemctl", "--user", "stop", UNIT], check=True)
    cmd = [
        "systemd-run",
        "--user",
        "--collect",
        "--unit=" + UNIT,
        "--property=PartOf=graphical-session.target",
        "--property=MemoryMax=768M",
        "--property=MemorySwapMax=32M",
        "--property=Nice=5",
    ]
    for unit in alternatives():
        cmd.extend(["--property=Conflicts=" + unit, "--property=After=" + unit])
    cmd.extend([str(LAUNCHER), "--play", key, "--fps", str(fps)])
    if not reactive:
        cmd.append("--ambient")
    if not battery:
        cmd.append("--on-battery")
    subprocess.run(cmd, capture_output=True, text=True, check=True)


class Gallery(Gtk.ApplicationWindow):
    def __init__(self, app):
        super().__init__(
            application=app,
            title="AsciiLive · Linux",
            default_width=945,
            default_height=590,
        )
        self.view = webview()
        self.key = None
        outer = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=18)
        self.set_child(outer)
        for side in ["top", "bottom", "start", "end"]:
            getattr(outer, "set_margin_" + side)(18)
        left = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        left.set_size_request(234, -1)
        outer.append(left)
        search = Gtk.SearchEntry(placeholder_text="Find a wallpaper")
        left.append(search)
        scroll = Gtk.ScrolledWindow(vexpand=True)
        scroll.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
        left.append(scroll)
        self.items = Gtk.ListBox(selection_mode=Gtk.SelectionMode.SINGLE)
        self.items.add_css_class("navigation-sidebar")
        scroll.set_child(self.items)
        self.items.set_filter_func(
            lambda row: (
                search.get_text().casefold()
                in (CATALOG[row.key] + " " + row.key).casefold()
            )
        )
        search.connect("search-changed", lambda *_: self.items.invalidate_filter())
        for key, name in sorted(CATALOG.items(), key=lambda p: p[1].casefold()):
            row = Gtk.ListBoxRow()
            row.key = key
            label = Gtk.Label(
                label=name,
                xalign=0,
                ellipsize=3,
                max_width_chars=23,
                margin_top=6,
                margin_bottom=6,
                margin_start=9,
                margin_end=9,
            )
            row.set_child(label)
            self.items.append(row)
            if key == "koi":
                first = row
        right = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14, hexpand=True)
        outer.append(right)
        self.title = Gtk.Label(xalign=0)
        self.title.add_css_class("title-1")
        right.append(self.title)
        self.view.set_size_request(480, 280)
        right.append(self.view)
        self.desc = Gtk.Label(xalign=0, wrap=True, max_width_chars=64)
        right.append(self.desc)
        options = Gtk.Box(spacing=15)
        self.react = Gtk.CheckButton(label="Mouse reaction", active=True)
        self.battery = Gtk.CheckButton(label="Pause on battery", active=True)
        self.fps = Gtk.SpinButton.new_with_range(5, 30, 1)
        self.fps.set_value(15)
        for w in [self.react, self.battery, Gtk.Label(label="FPS"), self.fps]:
            options.append(w)
        right.append(options)
        actions = Gtk.Box(spacing=10)
        self.status = Gtk.Label(
            label=str(len(CATALOG)) + " original scenes", hexpand=True, xalign=0
        )
        self.stop = Gtk.Button(label="Stop wallpaper")
        self.go = Gtk.Button(label="Apply wallpaper")
        self.go.add_css_class("suggested-action")
        self.go.connect("clicked", self.apply)
        self.stop.connect("clicked", self.undo)
        self.stop.set_sensitive(running(UNIT))
        for w in [self.status, self.stop, self.go]:
            actions.append(w)
        right.append(actions)
        self.items.connect("row-selected", self.choose)
        self.items.select_row(first)

    def choose(self, box, row):
        if not row:
            return
        self.key = row.key
        meta = json.loads((ROOT / self.key / "wallpaper.json").read_text())
        self.title.set_text(CATALOG[self.key])
        self.desc.set_text(
            meta.get("i18n", {})
            .get("en", {})
            .get("description", meta.get("description", ""))
        )
        self.view.load_html(document(self.key, 12), None)

    def apply(self, *_):
        try:
            start(
                self.key,
                self.fps.get_value_as_int(),
                self.react.get_active(),
                self.battery.get_active(),
            )
            self.status.set_text("Starting…")
            self.go.set_sensitive(False)
            self.stop.set_sensitive(False)
            GLib.timeout_add(2200, self.check)
        except subprocess.CalledProcessError as ex:
            stop()
            self.status.set_text("Start failed")
            print(ex.stderr, file=sys.stderr)

    def check(self):
        active = running(UNIT)
        if not active:
            stop()
        self.status.set_text("Wallpaper active" if active else "Start failed")
        self.stop.set_sensitive(active)
        self.go.set_sensitive(True)
        return False

    def undo(self, *_):
        stop()
        self.stop.set_sensitive(False)
        self.status.set_text("Stopped")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stop", action="store_true")
    parser.add_argument("--play", choices=sorted(CATALOG))
    parser.add_argument("--fps", type=int, choices=range(5, 31), default=15)
    parser.add_argument("--ambient", action="store_true")
    parser.add_argument("--on-battery", action="store_true")
    args = parser.parse_args()
    if args.stop:
        stop()
        return
    if args.play:
        play(args.play, args.fps, not args.ambient, not args.on_battery)
        return
    app = Gtk.Application(application_id="local.AsciiLive.Linux")
    app.connect("activate", lambda a: (a.get_active_window() or Gallery(a)).present())
    sys.exit(app.run([]))


if __name__ == "__main__":
    main()
