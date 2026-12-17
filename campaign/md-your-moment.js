(() => {
  "use strict";
  const root = document.querySelector("#mdYourMoment");
  if (!root) return;

  const API = root.dataset.api || "";
  const form = root.querySelector("form");
  const phone = root.querySelector("#mdMomentPhone");
  const fileInput = root.querySelector("#mdMomentPhoto");
  const preview = root.querySelector("#mdMomentPreview");
  const previewImage = root.querySelector("#mdMomentPreviewImage");
  const result = root.querySelector("#mdMomentResult");
  const resultImage = root.querySelector("#mdMomentResultImage");
  const status = root.querySelector("#mdMomentStatus");
  const generate = root.querySelector("#mdMomentGenerate");
  const camera = root.querySelector("#mdMomentCamera");
  let selectedFile = null;
  let resultUrl = "";

  const setStatus = (message, error = false) => {
    status.textContent = message;
    status.style.color = error ? "#e1a49a" : "#d5b477";
  };

  function normalizeIraqiPhone(value) {
    let digits = value.replace(/[^\d+]/g, "");
    if (digits.startsWith("00")) digits = "+" + digits.slice(2);
    if (digits.startsWith("07")) digits = "+964" + digits.slice(1);
    if (digits.startsWith("7")) digits = "+964" + digits;
    return /^\+9647\d{9}$/.test(digits) ? digits : "";
  }

  function prepareImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) return reject(new Error("اختر صورة صالحة."));
      if (file.size > 12 * 1024 * 1024) return reject(new Error("حجم الصورة يجب أن يكون أقل من 12MB."));
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        const scale = Math.min(1, 511 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("تعذرت معالجة الصورة.")), "image/jpeg", .86);
      };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("تعذرت قراءة الصورة.")); };
      image.src = url;
    });
  }

  function chooseFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setStatus("الملف المختار ليس صورة.", true);
    selectedFile = file;
    const url = URL.createObjectURL(file);
    previewImage.src = url;
    preview.classList.add("is-visible");
    result.classList.remove("is-visible");
    setStatus("تم اختيار الصورة. تأكد أنها واضحة وتظهر ملامحك.");
  }

  fileInput.addEventListener("change", () => chooseFile(fileInput.files?.[0]));
  camera.addEventListener("click", () => {
    fileInput.setAttribute("capture", "user");
    fileInput.click();
  });
  root.querySelector("#mdMomentBrowse").addEventListener("click", () => {
    fileInput.removeAttribute("capture");
    fileInput.click();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const normalizedPhone = normalizeIraqiPhone(phone.value.trim());
    if (!normalizedPhone) return setStatus("أدخل رقم هاتف عراقي صحيحاً مثل 078XXXXXXXX.", true);
    if (!selectedFile) return setStatus("اختر صورة أو التقط صورة بالكاميرا أولاً.", true);
    if (!API) return setStatus("واجهة الذكاء الاصطناعي لم تُربط بعد. لن يتم خصم أي مبلغ.", true);

    generate.disabled = true;
    generate.textContent = "جارٍ تجهيز لحظتك...";
    setStatus("قد يستغرق إنشاء الصورة بعض الوقت. لا تغلق الصفحة.");
    try {
      const imageBlob = await prepareImage(selectedFile);
      const body = new FormData();
      body.append("photo", imageBlob, "portrait.jpg");
      body.append("phone", normalizedPhone);
      const response = await fetch(API.replace(/\/$/, "") + "/generate", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || (response.status === 429 ? "وصلنا إلى الحد المجاني اليوم. جرّب غداً." : "تعذر إنشاء الصورة حالياً."));
      if (!data.image) throw new Error("لم تصل الصورة من الخادم.");
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(await (await fetch(data.image)).blob());
      resultImage.src = resultUrl;
      result.classList.add("is-visible");
      setStatus("اكتملت الصورة. احفظها ثم شاركها في Instagram Story.");
    } catch (error) {
      setStatus(error.message || "حدث خطأ غير متوقع.", true);
    } finally {
      generate.disabled = false;
      generate.textContent = "أنشئ صورتي";
    }
  });

  root.querySelector("#mdMomentDownload").addEventListener("click", () => {
    if (!resultUrl) return;
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = "MD-Your-Moment-Story.png";
    link.click();
  });

  root.querySelector("#mdMomentShare").addEventListener("click", async () => {
    if (!resultUrl) return;
    try {
      const blob = await (await fetch(resultUrl)).blob();
      const file = new File([blob], "MD-Your-Moment-Story.png", { type: blob.type || "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "MD Studio — Your Moment" });
      } else {
        setStatus("احفظ الصورة أولاً، ثم افتح Instagram واختر إضافتها إلى القصة.");
      }
    } catch (error) {
      if (error.name !== "AbortError") setStatus("لم تكتمل المشاركة. احفظ الصورة وشاركها يدوياً.", true);
    }
  });
})();