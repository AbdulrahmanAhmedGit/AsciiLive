using System.Text.RegularExpressions;

namespace AsciiLive.Host;

/// <summary>Eine fertige Antwort: Inhalt, Status und Kopfzeilen.</summary>
public sealed record ServedFile(Stream? Body, int Status, string Reason, string Headers);

/// <summary>
/// Liefert Wallpaper aus, die nicht zu AsciiLive gehören (Ordner des Nutzers und Community). Das ist fremder Code, deshalb bekommt
/// jede Antwort eine Content-Security-Policy: Zugriff nur auf den eigenen Ordner und die Engine (_shared), nicht aufs Internet.
/// Bewusst ohne WebView2, damit es sich testen lässt.
/// </summary>
public static partial class WallpaperServer
{
    /// <summary>So viel bekommt ein Video höchstens auf einmal; den Rest holt der Player selbst nach.</summary>
    private const long MaxRange = 4L * 1024 * 1024;

    [GeneratedRegex(@"^bytes=(\d*)-(\d*)$")]
    private static partial Regex RangeHeader();

    /// <param name="host">Adresse, unter der die Dateien erscheinen, z. B. user.asciilive.example</param>
    /// <param name="root">Ordner mit den Wallpapern</param>
    /// <param name="shared">Ordner, der "_shared" enthält (immer aus dem Programmordner, nie die Kopie des Nutzers)</param>
    /// <param name="network">Internetzugriff erlauben (nur eigene Wallpaper und nur, wenn der Nutzer es eingeschaltet hat)</param>
    /// <param name="mediaHost">weitere Adresse für große Videos im selben Ordner oder null</param>
    public static ServedFile Serve(string uri, string? range, string host, string root, string shared, bool network, string? mediaHost = null)
    {
        var path = Uri.UnescapeDataString(new Uri(uri).AbsolutePath).TrimStart('/').Replace('\\', '/');
        var name = path.Split('/')[0];
        if (name.Length == 0 || path.Contains('\0') || path.Contains(':')) return NotFound;
        var dir = Path.GetFullPath(Path.Combine(name == "_shared" ? shared : root, name));
        var file = Path.GetFullPath(Path.Combine(name == "_shared" ? shared : root, path.Replace('/', Path.DirectorySeparatorChar)));
        if (name is "." or ".." || !file.StartsWith(dir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || !File.Exists(file)) return NotFound;

        var headers = "Content-Type: " + MimeType(file) + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\n" +
                      "X-DNS-Prefetch-Control: off\r\nAccept-Ranges: bytes\r\nContent-Security-Policy: " + Policy(host, name, network, mediaHost);
        long size = new FileInfo(file).Length;
        var m = RangeHeader().Match(range?.Trim() ?? "");
        if (m.Success && (m.Groups[1].Length > 0 || m.Groups[2].Length > 0))
        {
            long from, to = size - 1;
            if (m.Groups[1].Length == 0) from = Math.Max(0, size - Num(m.Groups[2].Value)); // "bytes=-500": die letzten 500
            else { from = Num(m.Groups[1].Value); if (m.Groups[2].Length > 0) to = Math.Min(to, Num(m.Groups[2].Value)); }
            if (from > to) return new(null, 416, "Range Not Satisfiable", $"Content-Range: bytes */{size}");
            to = Math.Min(to, from + MaxRange - 1);
            return new(new FileSliceStream(file, from, to - from + 1), 206, "Partial Content", headers + $"\r\nContent-Range: bytes {from}-{to}/{size}\r\nContent-Length: {to - from + 1}");
        }
        return new(new FileSliceStream(file, 0, size), 200, "OK", headers + "\r\nContent-Length: " + size);
    }

    private static readonly ServedFile NotFound = new(null, 404, "Not Found", "");

    private static long Num(string s) => long.TryParse(s, out var n) ? n : long.MaxValue / 2;

    /// <summary>Nur der eigene Ordner und die Engine; mit network zusätzlich beliebige verschlüsselte Adressen.</summary>
    public static string Policy(string host, string name, bool network, string? mediaHost = null)
    {
        var folder = "/" + Uri.EscapeDataString(name) + "/";
        var self = $"https://{host}{folder} https://{host}/_shared/";
        var net = network ? " https:" : "";
        var media = mediaHost == null ? "" : $" https://{mediaHost}{folder}";
        return $"default-src {self} blob: data:{net}; script-src {self} blob: 'unsafe-inline' 'unsafe-eval'{net}; style-src {self} 'unsafe-inline'{net}; " +
               $"media-src {self}{media} blob: data:{net}; connect-src {self}{media} blob: data:{net}{(network ? " wss:" : "")}; worker-src {self} blob:; " +
               "frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'; sandbox allow-scripts allow-same-origin";
    }

    private static string MimeType(string file) => Path.GetExtension(file).ToLowerInvariant() switch
    {
        ".html" or ".htm" => "text/html; charset=utf-8",
        ".js" or ".mjs" => "text/javascript; charset=utf-8",
        ".json" => "application/json; charset=utf-8",
        ".css" => "text/css; charset=utf-8",
        ".png" => "image/png",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".webp" => "image/webp",
        ".avif" => "image/avif",
        ".bmp" => "image/bmp",
        ".ico" => "image/x-icon",
        ".gif" => "image/gif",
        ".svg" => "image/svg+xml",
        ".mp4" or ".m4v" => "video/mp4",
        ".webm" => "video/webm",
        ".mov" => "video/quicktime",
        ".mp3" => "audio/mpeg",
        ".m4a" => "audio/mp4",
        ".ogg" or ".oga" => "audio/ogg",
        ".wav" => "audio/wav",
        ".woff2" => "font/woff2",
        ".woff" => "font/woff",
        ".ttf" => "font/ttf",
        ".otf" => "font/otf",
        ".wasm" => "application/wasm",
        ".txt" or ".md" or ".csv" or ".glsl" or ".vert" or ".frag" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    };
}
