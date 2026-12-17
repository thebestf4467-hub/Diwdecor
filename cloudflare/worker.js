/**
 * MD Studio — Your Moment API
 * Cloudflare Worker with Workers AI + KV bindings.
 * Free-tier guard: daily successful generation cap (best-effort KV counter).
 */
const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const DAILY_CAP = 10;
const ALLOWED_ORIGINS = new Set([
  "https://iraqdecor.com",
  "https://www.iraqdecor.com"
]);

function json(data, status = 200, origin = "https://iraqdecor.com") {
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

function decodeBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toImageBytes(result) {
  if (result instanceof Uint8Array) return result;
  if (typeof result?.image === "string") return decodeBase64(result.image);
  if (result?.image instanceof Uint8Array) return result.image;
  throw new Error("Unexpected Workers AI image response");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.has(origin)) {
      return json({ message: "Origin not allowed." }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
          "vary": "origin"
        }
      });
    }

    if (request.method !== "POST" || new URL(request.url).pathname !== "/generate") {
      return json({ message: "Not found." }, 404, origin);
    }

    if (!env.AI || !env.DAILY_LIMITS) {
      return json({ message: "الخدمة غير مكتملة الإعداد بعد." }, 503, origin);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ message: "تعذر قراءة الطلب." }, 400, origin);
    }

    const photo = form.get("photo");
    const phone = String(form.get("phone") || "");
    if (!(photo instanceof File) || !photo.type.startsWith("image/") || photo.size > 2 * 1024 * 1024) {
      return json({ message: "الصورة غير صالحة أو حجمها كبير." }, 400, origin);
    }
    if (!/^\+9647\d{9}$/.test(phone)) {
      return json({ message: "رقم الهاتف غير صالح." }, 400, origin);
    }

    const day = new Date().toISOString().slice(0, 10);
    const key = "generated:" + day;
    const count = Number(await env.DAILY_LIMITS.get(key) || 0);
    if (count >= DAILY_CAP) {
      return json({ message: "اكتمل الحد اليومي التجريبي (10 صور). ارجع غداً." }, 429, origin);
    }

    try {
      const aiForm = new FormData();
      aiForm.append(
        "prompt",
        "Create a premium cinematic Instagram Story portrait for an Iraqi luxury interior design studio. Use the person in input_image_0 as the same subject; preserve recognizable facial features, skin tone, hairstyle, age and natural proportions as closely as possible. Show the person clearly in a sophisticated contemporary interior with warm architectural lighting, charcoal black and muted antique gold palette, photorealistic editorial photography. Vertical 9:16 composition. Leave clean negative space at top right for a logo, along the right side for a social handle, and at the bottom for a website URL. Do not generate letters, words, logos, watermarks, typography or fake text."
      );
      aiForm.append("input_image_0", photo, "portrait.jpg");
      aiForm.append("width", "1024");
      aiForm.append("height", "1792");

      // Cloudflare requires a serialized multipart stream and its boundary header.
      const serialized = new Response(aiForm);
      const result = await env.AI.run(MODEL, {
        multipart: {
          body: serialized.body,
          contentType: serialized.headers.get("content-type")
        }
      });

      const bytes = toImageBytes(result);
      await env.DAILY_LIMITS.put(key, String(count + 1), {
        expirationTtl: 60 * 60 * 48
      });

      return json({
        image: "data:image/png;base64," + btoa(
          Array.from(bytes, byte => String.fromCharCode(byte)).join("")
        ),
        remainingToday: Math.max(0, DAILY_CAP - count - 1)
      }, 200, origin);
    } catch (error) {
      const message = String(error?.message || "");
      if (/quota|limit|exceeded|billing|neurons/i.test(message)) {
        return json({ message: "انتهت الحصة المجانية المتاحة حالياً. لم يتم استخدام أي خدمة مدفوعة." }, 429, origin);
      }
      return json({ message: "تعذر إنشاء الصورة من الخدمة المجانية. حاول لاحقاً." }, 502, origin);
    }
  }
};
