/**
 * MD Decor -> ntfy visit notification gateway
 * Deploy as a Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * The website sends a text/plain POST. Apps Script forwards it server-side
 * to ntfy, avoiding browser-to-ntfy cross-origin restrictions.
 */
const NTFY_TOPIC = "md-login-7x2k";
const NTFY_TITLE = "MD Decor";

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    let data = {};
    try { data = JSON.parse(raw); } catch (_) {}

    // Reject empty payloads and the simple bot honeypot.
    if (!raw || data.website) {
      return json_({ ok: false, error: "invalid" });
    }

    const page = String(data.page || "/").slice(0, 180);
    const time = String(data.time || new Date().toLocaleString("ar-IQ", {
      timeZone: "Asia/Baghdad"
    })).slice(0, 100);

    // Best-effort duplicate suppression per browser visit token.
    const visitId = String(data.visitId || "").slice(0, 100);
    if (visitId) {
      const cache = CacheService.getScriptCache();
      const key = "visit_" + visitId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
      if (cache.get(key)) return json_({ ok: true, duplicate: true });
      cache.put(key, "1", 60);
    }

    const message = "زيارة جديدة لموقع MD Decor\nالصفحة: " + page + "\nالوقت: " + time;
    const response = UrlFetchApp.fetch("https://ntfy.sh/" + NTFY_TOPIC, {
      method: "post",
      contentType: "text/plain; charset=utf-8",
      payload: message,
      headers: { "Title": NTFY_TITLE },
      muteHttpExceptions: true
    });

    const status = response.getResponseCode();
    if (status < 200 || status >= 300) {
      throw new Error("ntfy returned HTTP " + status);
    }
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ service: "MD Decor ntfy gateway", ready: true });
}

function json_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
