package io.github.samet04.asciilive

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.ByteArrayInputStream
import java.io.IOException

const val HOST = "asciilive.example" // reservierte Adresse: Die Dateien kommen aus der App, nie aus dem Netz
const val ORIGIN = "https://$HOST"

/**
 * Liefert die Wallpaper aus der App aus und sperrt das Internet:
 * Erreichbar ist nur die eigene Adresse und open-meteo.com für die Wetter-Hintergründe.
 */
open class AssetClient(private val ctx: Context) : WebViewClient() {
    override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
        val u = request.url
        val host = u.host.orEmpty()
        if (u.scheme == "https" && host == HOST) return asset(u)
        if (u.scheme == "https" && (host == "open-meteo.com" || host.endsWith(".open-meteo.com"))) return null
        return empty(403, "Forbidden")
    }

    private fun asset(u: Uri): WebResourceResponse {
        val path = u.path.orEmpty().trimStart('/')
        if (".." in path) return empty(404, "Not Found")
        val type = TYPES[path.substringAfterLast('.', "")] ?: return empty(404, "Not Found")
        return try {
            var stream = ctx.assets.open(path)
            // Wallpaper sprechen mit der App über dieselbe Schnittstelle wie unter Windows: host.js stellt sie bereit
            if (type == "text/html" && path.startsWith("wallpapers/")) {
                val html = stream.use { it.readBytes() }.decodeToString()
                stream = ByteArrayInputStream(html.replaceFirst("<head>", "<head><script src=\"/app/host.js\"></script>").toByteArray())
            }
            WebResourceResponse(type, if (type.startsWith("image/")) null else "utf-8", 200, "OK", HEADERS, stream)
        } catch (_: IOException) {
            empty(404, "Not Found")
        }
    }

    private fun empty(code: Int, reason: String) =
        WebResourceResponse("text/plain", "utf-8", code, reason, HEADERS, ByteArrayInputStream(ByteArray(0)))

    /** Seiten verlassen die App nicht; Links öffnet die Galerie über den Browser. */
    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = request.url.host != HOST

    override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean { gone(); return true }
    open fun gone() {}

    private companion object {
        val HEADERS = mapOf("Cache-Control" to "no-cache", "X-Content-Type-Options" to "nosniff")
        val TYPES = mapOf(
            "html" to "text/html", "js" to "text/javascript", "json" to "application/json", "css" to "text/css",
            "webp" to "image/webp", "png" to "image/png", "jpg" to "image/jpeg", "svg" to "image/svg+xml", "woff2" to "font/woff2",
        )
    }
}

@SuppressLint("SetJavaScriptEnabled")
fun newWebView(ctx: Context, client: AssetClient): WebView = WebView(ctx).apply {
    webViewClient = client
    setBackgroundColor(Color.BLACK)
    isVerticalScrollBarEnabled = false
    isHorizontalScrollBarEnabled = false
    overScrollMode = WebView.OVER_SCROLL_NEVER
    if (Build.VERSION.SDK_INT >= 29) isForceDarkAllowed = false
    settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true // Bestwerte der Spiele
        allowFileAccess = false
        allowContentAccess = false
        setGeolocationEnabled(false)
        mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        cacheMode = WebSettings.LOAD_DEFAULT
        textZoom = 100 // große Systemschrift soll das Raster nicht verschieben
        setSupportZoom(false)
        setSupportMultipleWindows(false)
    }
    WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
}
