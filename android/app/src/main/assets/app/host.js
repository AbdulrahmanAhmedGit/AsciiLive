/*
 * AsciiLive für Android – Verbindung zwischen App und Wallpaper.
 * Unter Windows kommen Nachrichten über window.chrome.webview. Hier entsteht dieselbe Schnittstelle,
 * damit alle Wallpaper unverändert laufen; die App ruft AsciiHost({type: "system", …}) auf.
 */
(function () {
  "use strict";
  const listeners = [];
  window.chrome = window.chrome || {};
  if (!window.chrome.webview) window.chrome.webview = { addEventListener(type, fn) { if (type === "message") listeners.push(fn); }, postMessage() {} };
  window.AsciiHost = (data) => { for (const fn of listeners) fn({ data }); };
})();
