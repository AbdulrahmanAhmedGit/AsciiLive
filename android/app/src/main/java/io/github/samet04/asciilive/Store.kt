package io.github.samet04.asciilive

import android.content.Context
import android.content.SharedPreferences
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

/** Alles, was gespeichert wird: aktuelles Wallpaper, geänderte Werte, Favoriten und Einstellungen. Bleibt auf dem Gerät. */
class Store(private val ctx: Context) {
    val prefs: SharedPreferences = ctx.getSharedPreferences("asciilive", Context.MODE_PRIVATE)

    var current: String
        get() = prefs.getString(CURRENT, null)?.takeIf { valid(it) } ?: "skorpion"
        set(v) { if (valid(v)) prefs.edit().putString(CURRENT, v).putLong(CHANGED, System.currentTimeMillis()).apply() }

    /** {"values": {id: {…}}, "favs": [id], "settings": {…}} – geschrieben von der Galerie */
    var data: JSONObject
        get() = try { JSONObject(prefs.getString(DATA, "{}")!!) } catch (_: Exception) { JSONObject() }
        set(v) { prefs.edit().putString(DATA, v.toString()).apply() }

    val settings: JSONObject get() = data.optJSONObject("settings") ?: JSONObject()

    fun lang(set: JSONObject = settings): String {
        val l = set.optString("lang", "auto")
        val want = if (l == "auto") Locale.getDefault().language else l
        return if (want in LANGS) want else "en"
    }

    /** Adresse eines Wallpapers mit allen Einstellungen */
    fun url(id: String): String {
        val d = data
        val set = d.optJSONObject("settings") ?: JSONObject()
        val values = d.optJSONObject("values")?.optJSONObject(id)
        val (dpr, fps) = when (set.optString("quality", "balanced")) {
            "saver" -> "1.5" to "20"
            "high" -> "3" to "60"
            else -> "2" to "30"
        }
        val u = Uri.parse("$ORIGIN/wallpapers/$id/index.html").buildUpon()
            .appendQueryParameter("mobile", "1")
            .appendQueryParameter("lang", lang(set))
            .appendQueryParameter("dpr", dpr)
            .appendQueryParameter("fpsMax", fps)
        set.optString("theme").takeIf { it.isNotEmpty() }?.let { u.appendQueryParameter("theme", it) }
        if (values != null && values.length() > 0) u.appendQueryParameter("p", values.toString())
        return u.build().toString()
    }

    /** Automatischer Wechsel: wird geprüft, sobald der Startbildschirm sichtbar wird. */
    fun rotateIfDue() {
        val d = data
        val set = d.optJSONObject("settings") ?: return
        val age = System.currentTimeMillis() - prefs.getLong(CHANGED, 0)
        val due = when (set.optString("auto", "off")) {
            "unlock" -> age > 20_000 // nicht bei jedem Zurückwischen
            "hour" -> age > 3_600_000
            "day" -> age > 86_400_000
            else -> false
        }
        if (!due) return
        val favs = d.optJSONArray("favs") ?: JSONArray()
        val from = if (set.optString("autoFrom", "all") == "favs" && favs.length() > 0) List(favs.length()) { favs.optString(it) }
        else ctx.assets.open("app/ids.txt").bufferedReader().use { it.readLines() }
        from.filter { valid(it) && it != current }.randomOrNull()?.let { current = it }
    }

    private fun valid(id: String) = ID.matches(id)

    companion object {
        const val CURRENT = "current"
        const val DATA = "data"
        const val CHANGED = "changed"
        val LANGS = setOf("de", "en", "tr", "es", "fr", "it", "pt", "nl", "pl", "ru", "ja", "ko", "zh")
        private val ID = Regex("[a-z0-9-]{1,60}")
    }
}
