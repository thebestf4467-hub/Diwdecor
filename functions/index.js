
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

const NTFY_URL = "https://ntfy.sh/md-login-7x2k";

const ALLOWED_ORIGINS = new Set([
  "https://iraqdecor.com",
  "https://www.iraqdecor.com",
  "https://thebestf4467-hub.github.io"
]);

// =============================================
// إرسال إشعارات FCM عند إضافة إشعار إلى Firestore
// =============================================
exports.sendPushNotification = functions.firestore
  .document("notifications/{notifId}")
  .onCreate(async (snap, context) => {
    const data = snap.data();
    const { toUid, title, body, icon, url } = data;

    if (!toUid) return null;

    try {
      const userDoc = await db.collection("users").doc(toUid).get();
      if (!userDoc.exists) return null;

      const fcmToken = userDoc.data().fcmToken;
      if (!fcmToken) return null;

      const message = {
        token: fcmToken,
        data: {
          title: title || "MD Decor",
          body: body || "لديك إشعار جديد",
          icon: icon || "🔔",
          url: url || "/"
        },
        webpush: {
          notification: {
            title: title || "MD Decor",
            body: body || "لديك إشعار جديد",
            icon: "/app-icon.png",
            badge: "/app-icon.png",
            vibrate: [200, 100, 200],
            requireInteraction: false
          },
          fcmOptions: {
            link: url || "/"
          }
        }
      };

      const response = await messaging.send(message);
      console.log("FCM sent:", response);
      return null;

    } catch (error) {
      if (error.code === "messaging/registration-token-not-registered") {
        await db.collection("users").doc(toUid).update({
          fcmToken: admin.firestore.FieldValue.delete()
        });
      } else {
        console.error("FCM error:", error.message);
      }
      return null;
    }
  });

// =============================================
// إشعار عند زيارة الموقع عبر ntfy
// =============================================
exports.notifyWebsiteVisit = functions.https.onRequest(async (req, res) => {
  const origin = req.get("origin");

  // السماح لموقعك فقط
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).send("Forbidden");
  }

  res.set("Access-Control-Allow-Origin", origin);
  res.set("Vary", "Origin");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).send("");
  }

  if (req.method !== "POST") {
    return res.status(405).send("Method not allowed");
  }

  try {
    const page = String(req.body?.page || "/")
      .replace(/[\r\n]/g, "")
      .slice(0, 180);

    // حدّ من تكرار الإشعارات من نفس عنوان IP:
    // إشعار واحد كل خمس دقائق.
    const ip = req.ip || "unknown";
    const ipHash = crypto
      .createHash("sha256")
      .update(ip)
      .digest("hex");

    const limitRef = db.collection("visit_rate_limits").doc(ipHash);
    const now = Date.now();

    const allowed = await db.runTransaction(async transaction => {
      const doc = await transaction.get(limitRef);
      const lastVisit = doc.exists ? doc.data().lastVisit || 0 : 0;

      if (now - lastVisit < 5 * 60 * 1000) {
        return false;
      }

      transaction.set(limitRef, {
        lastVisit: now
      }, { merge: true });

      return true;
    });

    if (!allowed) {
      return res.status(200).send("Visit already recorded");
    }

    const time = new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Baghdad",
      dateStyle: "short",
      timeStyle: "medium"
    });

    const message = [
      "دخل زائر جديد إلى موقع MD Decor",
      `الصفحة: ${page}`,
      `الوقت: ${time}`
    ].join("\n");

    const ntfyResponse = await fetch(NTFY_URL, {
      method: "POST",
      headers: {
        "Title": "MD STUDIO - زيارة جديدة",
        "Priority": "default",
        "Tags": "house,eyes",
        "Content-Type": "text/plain; charset=utf-8"
      },
      body: message
    });

    if (!ntfyResponse.ok) {
      throw new Error(`ntfy error: ${ntfyResponse.status}`);
    }

    console.log("Website visit notification sent");
    return res.status(200).send("OK");

  } catch (error) {
    console.error("Visit notification error:", error);
    return res.status(500).send("Notification failed");
  }
});

// =============================================
// تنظيف الإشعارات القديمة — أكثر من 7 أيام
// =============================================
exports.cleanOldNotifications = functions.pubsub
  .schedule("0 3 * * *")
  .timeZone("Asia/Baghdad")
  .onRun(async () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const oldNotifs = await db.collection("notifications")
      .where("createdAt", "<", sevenDaysAgo)
      .get();

    const batch = db.batch();
    oldNotifs.docs.forEach(doc => batch.delete(doc.ref));

    if (!oldNotifs.empty) {
      await batch.commit();
    }

    console.log(`Deleted ${oldNotifs.size} old notifications`);
    return null;
  });
