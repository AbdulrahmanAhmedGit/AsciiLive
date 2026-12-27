using AsciiLive.Wallpapers;
using Microsoft.Web.WebView2.Core;

namespace AsciiLive.Host;

/// <summary>Gemeinsame WebView2-Umgebung (ein Browser-Prozess für Galerie und alle Monitore).</summary>
public static class WebViewSetup
{
    private static Task<CoreWebView2Environment>? _env;

    /// <summary>Der gemeinsame Browser-Prozess ist abgestürzt: alle WebViews müssen neu erstellt werden.</summary>
    public static event Action? BrowserProcessExited;

    private static DateTime _lastBrowserExit = DateTime.MinValue;

    /// <summary>
    /// Fängt Abstürze von Grafik- oder Seitenprozess ab. Ohne das bleiben Vorschauen unscharf
    /// (nur noch der Leucht-Layer) und Wallpaper weiß, weil die Zeichenflächen verloren sind.
    /// </summary>
    public static void WatchCrashes(CoreWebView2 core, string who, Action reload)
    {
        core.ProcessFailed += async (_, e) =>
        {
            Log($"{who}: {e.ProcessFailedKind} ({e.Reason}, Exit {e.ExitCode}) {e.ProcessDescription}");
            switch (e.ProcessFailedKind)
            {
                case CoreWebView2ProcessFailedKind.BrowserProcessExited:
                    _env = null;
                    // feuert für jedes WebView – nur einmal neu aufbauen
                    if ((DateTime.Now - _lastBrowserExit).TotalSeconds > 5)
                    {
                        _lastBrowserExit = DateTime.Now;
                        await Task.Delay(1500);
                        BrowserProcessExited?.Invoke();
                    }
                    break;
                case CoreWebView2ProcessFailedKind.GpuProcessExited:
                case CoreWebView2ProcessFailedKind.RenderProcessExited:
                case CoreWebView2ProcessFailedKind.RenderProcessUnresponsive:
                case CoreWebView2ProcessFailedKind.FrameRenderProcessExited:
                    // kurz warten, bis Chromium den Prozess neu gestartet hat, dann neu laden
                    await Task.Delay(1500);
                    try { reload(); } catch (Exception ex) { Log(who + ": Neu laden fehlgeschlagen: " + ex.Message); }
                    break;
            }
        };
    }

    /// <summary>Schreibt eine Zeile nach %APPDATA%\AsciiLive\error.log.</summary>
    public static void Log(string line)
    {
        try
        {
            Directory.CreateDirectory(Settings.AppSettings.AppDataDir);
            File.AppendAllText(Path.Combine(Settings.AppSettings.AppDataDir, "error.log"), $"[{DateTime.Now:O}] {line}\r\n");
        }
        catch { /* ignorieren */ }
    }

    /// <summary>Der Bildschirmschoner ist ein eigener Prozess (oft auf einem eigenen Desktop) und braucht deshalb einen eigenen Browser-Ordner.</summary>
    public static bool ForSaver { get; set; }

    public static Task<CoreWebView2Environment> GetEnvironmentAsync()
    {
        return _env ??= CoreWebView2Environment.CreateAsync(
            browserExecutableFolder: null,
            userDataFolder: Features.StoreApp.IsPackaged
                ? Path.Combine(Features.StoreApp.CacheDir, "WebView2")
                : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AsciiLive", ForSaver ? "WebView2-Saver" : "WebView2"),
            options: new CoreWebView2EnvironmentOptions
            {
                // Chromium soll nicht glauben, das Fenster sei verdeckt (es liegt ja hinter den Symbolen)
                // und darf Timer/Rendering im Hintergrund nicht drosseln.
                AdditionalBrowserArguments =
                    "--disable-features=CalculateNativeWinOcclusion " +
                    "--disable-background-timer-throttling " +
                    "--disable-renderer-backgrounding " +
                    "--disable-backgrounding-occluded-windows " +
                    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp " +
                    "--autoplay-policy=no-user-gesture-required",
            });
    }

    /// <summary>Ordner als https://…asciilive.example erreichbar machen und Browser-Extras abschalten.</summary>
    public static void Configure(CoreWebView2 core, bool isWallpaper)
    {
        core.SetVirtualHostNameToFolderMapping(WallpaperLibrary.BuiltinHost, WallpaperLibrary.BuiltinDir, CoreWebView2HostResourceAccessKind.Allow);
        // nur für große Videos aus dem Ordner des Nutzers (schneller als über WebResourceRequested); Seiten laufen darüber nicht
        core.SetVirtualHostNameToFolderMapping(WallpaperLibrary.MediaHost, WallpaperLibrary.UserDir, CoreWebView2HostResourceAccessKind.Allow);
        core.SetVirtualHostNameToFolderMapping(WallpaperLibrary.UiHost, WallpaperLibrary.UiDir, CoreWebView2HostResourceAccessKind.Allow);

        ServeForeign(core);
        Restrict(core);

        var s = core.Settings;
        s.AreDefaultContextMenusEnabled = false;
        s.IsZoomControlEnabled = false;
        s.IsStatusBarEnabled = false;
        s.IsPinchZoomEnabled = false;
        s.IsSwipeNavigationEnabled = false;
        s.IsGeneralAutofillEnabled = false;
        s.IsPasswordAutosaveEnabled = false;
        s.AreHostObjectsAllowed = false;
        s.AreDefaultScriptDialogsEnabled = false; // keine alert()-Fenster aus Wallpapern
        s.AreBrowserAcceleratorKeysEnabled = isWallpaper ? false : Program.DevMode;
        s.AreDevToolsEnabled = Program.DevMode;
        s.IsWebMessageEnabled = true; // Wallpaper empfangen darüber z. B. Audio-Bänder

        // Links und Popups nie im Wallpaper/Galerie-Fenster öffnen
        core.NewWindowRequested += (_, e) => e.Handled = true;
        // Keine Seite darf zu einer fremden Adresse weiterleiten. Das Galerie-Fenster selbst zeigt nur die Galerie, denn sie darf die App steuern.
        core.NavigationStarting += (_, e) => { if (!IsPage(e.Uri, isWallpaper ? null : WallpaperLibrary.UiHost)) e.Cancel = true; };
        core.FrameNavigationStarting += (_, e) => { if (!IsPage(e.Uri, null)) e.Cancel = true; };
    }

    private static bool IsPage(string uri, string? only)
    {
        if (!Uri.TryCreate(uri, UriKind.Absolute, out var u)) return false;
        if (u.Scheme is "about" or "blob" or "data") return only == null || u.Scheme == "about";
        if (u.Scheme != "https") return false;
        if (only != null) return u.Host.Equals(only, StringComparison.OrdinalIgnoreCase);
        return u.Host.EndsWith(".asciilive.example", StringComparison.OrdinalIgnoreCase) && !u.Host.Equals(WallpaperLibrary.MediaHost, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>Kommt eine Nachricht wirklich von der Galerie?</summary>
    public static bool IsGallery(string? source) => Uri.TryCreate(source, UriKind.Absolute, out var u) && u.Scheme == "https" && u.Host.Equals(WallpaperLibrary.UiHost, StringComparison.OrdinalIgnoreCase);

    /// <summary>Dürfen Wallpaper aus dem Ordner des Nutzers ins Internet? Aus, solange er es nicht einschaltet (Einstellungen → Erweitert).</summary>
    public static bool UserNetwork { get; set; }

    /// <summary>
    /// Eigene und Community-Wallpaper werden nicht als Ordner freigegeben, sondern Datei für Datei mit einer strengen
    /// Content-Security-Policy ausgeliefert (WallpaperServer).
    /// </summary>
    private static void ServeForeign(CoreWebView2 core)
    {
        foreach (var h in new[] { WallpaperLibrary.UserHost, WallpaperLibrary.CommunityHost })
            core.AddWebResourceRequestedFilter("https://" + h + "/*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);
        core.WebResourceRequested += (_, e) =>
        {
            if (!Uri.TryCreate(e.Request.Uri, UriKind.Absolute, out var u)) return;
            bool user = u.Host.Equals(WallpaperLibrary.UserHost, StringComparison.OrdinalIgnoreCase);
            if (!user && !u.Host.Equals(WallpaperLibrary.CommunityHost, StringComparison.OrdinalIgnoreCase)) return;
            ServedFile r;
            try
            {
                var range = e.Request.Headers.Contains("Range") ? e.Request.Headers.GetHeader("Range") : null;
                r = user
                    ? WallpaperServer.Serve(e.Request.Uri, range, WallpaperLibrary.UserHost, WallpaperLibrary.UserDir, WallpaperLibrary.BuiltinDir, UserNetwork, WallpaperLibrary.MediaHost)
                    : WallpaperServer.Serve(e.Request.Uri, range, WallpaperLibrary.CommunityHost, WallpaperLibrary.CommunityDir, WallpaperLibrary.BuiltinDir, network: false);
            }
            catch (Exception ex)
            {
                Log("Wallpaper-Datei: " + ex.Message);
                r = new ServedFile(null, 500, "Error", "");
            }
            e.Response = core.Environment.CreateWebResourceResponse(r.Body, r.Status, r.Reason, r.Headers);
        };
    }

    /// <summary>
    /// Seiten bekommen keine Rechte (Kamera, Mikrofon, Standort, Zwischenablage …), keine Downloads und starten keine anderen Programme.
    /// Den Standort ermittelt bei Bedarf die App selbst.
    /// </summary>
    private static void Restrict(CoreWebView2 core)
    {
        core.PermissionRequested += (_, e) =>
        {
            e.State = e.PermissionKind == CoreWebView2PermissionKind.Autoplay ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny;
            e.Handled = true;
        };
        core.FrameCreated += (_, f) => f.Frame.PermissionRequested += (_, e) =>
        {
            e.State = e.PermissionKind == CoreWebView2PermissionKind.Autoplay ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny;
            e.Handled = true;
        };
        core.DownloadStarting += (_, e) => { e.Cancel = true; e.Handled = true; };
        core.LaunchingExternalUriScheme += (_, e) => e.Cancel = true;
        // WebRTC fällt nicht unter die Content-Security-Policy und könnte die Internetsperre umgehen. AsciiLive braucht es nirgends.
        _ = core.AddScriptToExecuteOnDocumentCreatedAsync(NoWebRtc);
    }

    private const string NoWebRtc =
        "(()=>{for(const k of ['RTCPeerConnection','webkitRTCPeerConnection','RTCDataChannel','RTCIceTransport','RTCDtlsTransport','WebTransport'])" +
        "try{delete window[k];Object.defineProperty(window,k,{value:undefined,writable:false,configurable:false})}catch(e){}})()";
}
