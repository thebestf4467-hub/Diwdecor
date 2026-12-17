/**
 * MD Studio — Your Moment API
 * Deploy as a Cloudflare Worker with Workers AI + KV bindings.
 * Free-plan guard: daily successful generation cap; no paid fallback.
 */
const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const DAILY_CAP = 10;
const ALLOWED_ORIGIN = "https://iraqdecor.com";

function json(data, status = 200, origin = ALLOWED_ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type",
      "vary": "origin",
      "cache-control": "no-store"
    }
  });
}

function base64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN && origin !== "https://www.iraqdecor.com") {
      return json({ message: "Origin not allowed." }, 403, origin || ALLOWED_ORIGIN);
    }
    if (request.method === "OPTIONS") return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "86400",
        "vary": "origin"
      }
    });
    if (request.method !== "POST" || new URL(request.url).pathname !== "/generate") {
      return json({ message: "Not found." }, 404, origin);
    }
    if (!env.AI || !env.DAILY_LIMITS) {
      return json({ message: "الخدمة غير مكتملة الإعداد بعد." }, 503, origin);
    }

    let form;
    try { form = await request.formData(); }
    catch { return json({ message: "تعذر قراءة الطلب." }, 400, origin); }

    const photo = form.get("photo");
    const phone = String(form.get("phone") || "");
    if (!(photo instanceof File) || !photo.type.startsWith("image/") || photo.size > 2 * 1024 * 1024) {
      return json({ message: "الصورة غير صالحة أو حجمها كبير." }, 400, origin);
    }
    if (!/^\+9647\d{9}$/.test(phone)) {
      return json({ message: "رقم الهاتف غير صالح." }, 400, origin);
    }

    // KV counter is a conservative free-tier guard, not a billing meter.
    const day = new Date().toISOString().slice(0, 10);
    const key = "generated:" + day;
    const count = Number(await env.DAILY_LIMITS.get(key) || 0);
    if (count >= DAILY_CAP) {
      return json({ message: "اكتمل الحد المجاني اليومي (10 صور). ارجع غداً." }, 429, origin);
    }

    try {
      const image = new FormData();
      image.append("prompt",
        "Create a premium cinematic Instagram story portrait advertisement for an Iraqi luxury interior design studio. Use the person in input_image_0 as the exact same person; preserve their facial identity, facial features, skin tone, age, hairstyle and natural proportions. Show the person clearly, full upper body or full body, centered in a sophisticated contemporary interior with warm architectural lighting, charcoal black and muted antique gold palette, photorealistic editorial photography. Vertical 9:16 composition, 1024 pixels wide and 1792 pixels high. Leave clean negative space at top right for a small logo, along the right side for an Instagram handle, and at the bottom for a website URL. Do not generate any letters, words, logos, watermarks, typography or fake text. Do not change the person's identity.");
      image.append("input_image_0", photo, "portrait.jpg");
      image.append("width", "1024");
      image.append("height", "1792");
      const serialized = new Response(image);
      const result = await env.AI.run(MODEL, {
        multipart: {
          body: serialized.body,
          contentType: serialized.headers.get("content-type")
        }
      });
      const bytes = result instanceof Uint8Array ? result : result?.image;
      if (!bytes) throw new Error("Unexpected model response");

      // Increment only after a successful generation.
      await env.DAILY_LIMITS.put(key, String(count + 1), {
        expirationTtl: 60 * 60 * 48
      });
      return json({
        image: "data:image/png;base64," + base64(bytes),
        remainingToday: Math.max(0, DAILY_CAP - count - 1)
      }, 200, origin);
    } catch (error) {
      // No fallback to paid services. A quota exhaustion remains a hard stop.
      const message = String(error?.message || "");
      if (/quota|limit|exceeded|billing/i.test(message)) {
        return json({ message: "انتهت الحصة المجانية المتاحة حالياً. لم يتم استخدام أي خدمة مدفوعة." }, 429, origin);
      }
      return json({ message: "تعذر إنشاء الصورة من الخدمة المجانية. حاول لاحقاً." }, 502, origin);
    }
  }
};