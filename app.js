
(() => {
  "use strict";


  // إشعار عند كل زيارة للموقع
  try {
    const message = encodeURIComponent(
      `زيارة جديدة لموقع MD Decor | الصفحة: ${location.pathname} | الوقت: ${new Date().toLocaleString("ar-IQ")}`
    );

    const notification = new Image();
    notification.src =
      `https://ntfy.sh/md-login-7x2k/publish?message=${message}&title=MD%20Decor`;

  } catch (error) {
    console.warn("Visit notification error:", error);
  }



  const DB_URL = "https://diwd-a7709-default-rtdb.firebaseio.com";
  const WORKS_PATH = "/md_latest_works";
  const ADMIN_PASSWORD = "1999@";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const header = $(".site-header");
  const progress = $(".page-progress span");
  const menuBtn = $(".menu-toggle");
  const mobileMenu = $(".mobile-menu");
  const grid = $("#projectGrid");
  const panel = $("#adminPanel");
  const backdrop = $("#adminBackdrop");
  const form = $("#workForm");
  const imageInput = $("#workImage");

  let works = [];
  let selectedImageData = "";
  let logoTapCount = 0;
  let logoTapTimer = null;
  let adminEnabled = false;

  if (panel) {
    panel.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
  }

  if (backdrop) backdrop.classList.remove("open");

  const sampleWorks = [
    {
      id: "sample-01",
      title: "دفء التفاصيل",
      category: "interior",
      description: "مساحة معيشة بتفاصيل هادئة وخامات دافئة.",
      image: "assets/hero-interior.png",
      code: "01 — INTERIOR",
      sample: true
    },
    {
      id: "sample-02",
      title: "لغة الخشب",
      category: "wood",
      description: "تفاصيل خشبية وتنفيذ حسب الطلب.",
      image: "assets/hero-interior.png",
      code: "02 — MDF & WOOD",
      sample: true
    },
    {
      id: "sample-03",
      title: "حضور معماري",
      category: "exterior",
      description: "واجهة معاصرة بتوازن بين الكتلة والضوء.",
      image: "assets/hero-interior.png",
      code: "03 — EXTERIOR",
      sample: true
    }
  ];

  const remoteImage = file =>
    `https://raw.githubusercontent.com/thebestf4467-hub/Diwdecor/main/${file}`;

  const imageUrl = value => {
    if (!value) return "";
    if (/^(data:|https?:\/\/|blob:)/i.test(value)) return value;
    return remoteImage(value);
  };

  function updateScroll() {
    const y = window.scrollY || 0;

    if (header) header.classList.toggle("scrolled", y > 40);

    const max =
      document.documentElement.scrollHeight - window.innerHeight;

    if (progress) {
      progress.style.width =
        `${max > 0 ? (y / max) * 100 : 0}%`;
    }
  }

  let scrollFramePending = false;

  window.addEventListener("scroll", () => {
    if (scrollFramePending) return;
    scrollFramePending = true;

    requestAnimationFrame(() => {
      updateScroll();
      scrollFramePending = false;
    });
  }, { passive: true });

  updateScroll();

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      const open = mobileMenu.classList.toggle("open");

      menuBtn.setAttribute("aria-expanded", String(open));
      mobileMenu.setAttribute("aria-hidden", String(!open));
      document.body.classList.toggle("menu-open", open);
    });
  }

  $$(".mobile-menu a").forEach(a => {
    a.addEventListener("click", () => {
      mobileMenu.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
      mobileMenu.setAttribute("aria-hidden", "true");
      document.body.classList.remove("menu-open");
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      }),
      { threshold: .12 }
    );

    $( ".reveal" ).forEach((el, index) => { el.style.setProperty("--md-reveal-delay", `${Math.min(index % 4, 3) * 95}ms`); observer.observe(el); });
  } else {
    $$(".reveal").forEach(el => el.classList.add("visible"));
  }

  function openAdminPanel() {
    panel.classList.add("open");
    backdrop.classList.add("open");
    panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("admin-open");
    renderAdminList();
  }

  function closeAdminPanel() {
    panel.classList.remove("open");
    backdrop.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("admin-open");
  }

  $("#adminClose")?.addEventListener("click", closeAdminPanel);
  backdrop?.addEventListener("click", closeAdminPanel);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && panel?.classList.contains("open")) {
      closeAdminPanel();
    }
  });

  $("#brandAdminTrigger")?.addEventListener("click", event => {
    event.preventDefault();
    logoTapCount++;
    clearTimeout(logoTapTimer);

    if (logoTapCount >= 3) {
      logoTapCount = 0;

      const pass = window.prompt("MD STUDIO — كلمة مرور الإدارة");

      if (pass === ADMIN_PASSWORD) {
        adminEnabled = true;
        openAdminPanel();
      } else {
        window.alert(
          "تعذر الدخول. تحقق من كلمة المرور وإعدادها في app.js."
        );
      }
    } else {
      logoTapTimer = setTimeout(() => {
        logoTapCount = 0;
      }, 900);
    }
  });

  async function dbRequest(path, method = "GET", payload) {
    const response = await fetch(`${DB_URL}${path}.json`, {
      method,
      headers: payload
        ? { "Content-Type": "application/json" }
        : undefined,
      body: payload ? JSON.stringify(payload) : undefined
    });

    if (!response.ok) {
      throw new Error(`Firebase ${response.status}`);
    }

    return response.status === 204 ? null : response.json();
  }

  function categoryName(category) {
    return ({
      interior: "INTERIOR",
      exterior: "EXTERIOR",
      wood: "MDF & WOOD"
    })[category] || "MD STUDIO";
  }

  function renderWorks(filter = "all") {
    const visible = works.filter(
      item => filter === "all" || item.category === filter
    );

    grid.innerHTML = "";

    if (!visible.length) {
      grid.innerHTML =
        '<div class="works-empty">قريباً نضيف أعمالاً جديدة إلى هذا القسم.</div>';
      return;
    }

    visible.forEach((item, index) => {
      const card = document.createElement("article");

      card.className =
        `project-card${index === 0 ? " large" : ""}`;

      card.dataset.category = item.category || "interior";

      const img = document.createElement("img");
      img.src = imageUrl(item.image);
      img.alt = item.title || "MD Studio project";
      img.loading = "lazy";
      img.decoding = "async";
      img.fetchPriority = "low";

      const caption = document.createElement("div");
      caption.className = "project-caption";

      const meta = document.createElement("span");
      meta.textContent =
        `${String(index + 1).padStart(2, "0")} — ${categoryName(item.category)}`;

      const title = document.createElement("h3");
      title.textContent = item.title || "MD Studio";

      const arrow = document.createElement("b");
      arrow.className = "arrow-icon";
      arrow.setAttribute("aria-hidden", "true");

      caption.append(meta, title, arrow);
      card.append(img, caption);

      if (item.description) {
        card.setAttribute("aria-label", item.description);
      }

      grid.appendChild(card);
    });
  }

  async function loadWorks() {
    try {
      const data = await dbRequest(WORKS_PATH);

      const records = data
        ? Object.entries(data).map(([id, value]) => ({
            ...value,
            id,
            sample: false
          }))
        : [];

      works = records.length
        ? records.sort(
            (a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)
          )
        : sampleWorks;
    } catch (error) {
      console.warn(
        "Latest works could not be loaded; showing project placeholders.",
        error
      );
      works = sampleWorks;
    }

    renderWorks();
  }

  $$(".filter").forEach(button => {
    button.addEventListener("click", () => {
      $$(".filter").forEach(item =>
        item.classList.remove("active")
      );

      button.classList.add("active");
      renderWorks(button.dataset.filter);
    });
  });

  function resetForm() {
    form.reset();
    $("#workId").value = "";
    selectedImageData = "";
    $("#adminPreview").textContent = "معاينة الصورة";
    $("#workSave").textContent = "حفظ المشروع";
  }

  $("#workReset")?.addEventListener("click", resetForm);

  imageInput?.addEventListener("change", async () => {
    const file = imageInput.files?.[0];
    if (!file) return;

    try {
      selectedImageData = await compressImage(file, 1400, .78);

      $("#adminPreview").innerHTML =
        `<img src="${selectedImageData}" alt="معاينة">`;
    } catch {
      alert("تعذرت قراءة الصورة.");
    }
  });

  $("#workImageUrl")?.addEventListener("input", () => {
    if (
      !selectedImageData &&
      $("#workImageUrl").value.trim()
    ) {
      $("#adminPreview").innerHTML =
        `<img src="${escapeAttr($("#workImageUrl").value.trim())}" alt="معاينة" onerror="this.parentElement.textContent='تعذر تحميل الصورة'">`;
    }
  });

  function compressImage(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onerror = reject;

      reader.onload = event => {
        const image = new Image();

        image.onerror = reject;

        image.onload = () => {
          const scale = Math.min(1, maxWidth / image.width);
          const canvas = document.createElement("canvas");

          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);

          canvas.getContext("2d").drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
          );

          resolve(canvas.toDataURL("image/jpeg", quality));
        };

        image.src = event.target.result;
      };

      reader.readAsDataURL(file);
    });
  }

  function escapeAttr(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  form?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!adminEnabled) return;

    const id = $("#workId").value;
    const old = works.find(item => item.id === id);
    const title = $("#workTitle").value.trim();
    const category = $("#workCategory").value;
    const description = $("#workDescription").value.trim();

    const image =
      selectedImageData ||
      $("#workImageUrl").value.trim() ||
      old?.image;

    if (!title || !image) {
      alert("أدخل عنوان المشروع واختر صورة أو رابط صورة.");
      return;
    }

    const record = {
      title,
      category,
      description,
      image,
      sortOrder: old?.sortOrder ?? Date.now(),
      updatedAt: Date.now(),
      createdAt: old?.createdAt ?? Date.now()
    };

    const button = $("#workSave");
    button.disabled = true;
    button.textContent = "جارٍ الحفظ...";

    try {
      if (id && !id.startsWith("sample-")) {
        await dbRequest(`${WORKS_PATH}/${id}`, "PUT", record);
      } else {
        const created = await dbRequest(WORKS_PATH, "POST", record);
        record.id = created.name;
      }

      await loadWorks();
      renderAdminList();
      resetForm();
      alert("تم حفظ المشروع.");
    } catch (error) {
      alert(
        "لم يتم الحفظ. تحقق من اتصال Firebase وقواعد Realtime Database."
      );
      console.error(error);
    } finally {
      button.disabled = false;
      button.textContent = "حفظ المشروع";
    }
  });

  function renderAdminList() {
    const list = $("#adminWorksList");
    const actual = works.filter(item => !item.sample);

    $("#adminCount").textContent = String(actual.length);
    list.innerHTML = "";

    if (!actual.length) {
      list.innerHTML =
        '<p class="admin-empty">لا توجد مشاريع محفوظة بعد. أضف أول مشروع من النموذج أعلاه.</p>';
      return;
    }

    actual.forEach(item => {
      const row = document.createElement("div");
      row.className = "admin-work-row";

      const thumb = document.createElement("img");
      thumb.src = imageUrl(item.image);
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.decoding = "async";

      const info = document.createElement("div");
      info.className = "admin-work-info";

      const title = document.createElement("b");
      title.textContent = item.title;

      const sub = document.createElement("small");
      sub.textContent = categoryName(item.category);

      info.append(title, sub);

      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "تعديل";

      edit.addEventListener("click", () => {
        $("#workId").value = item.id;
        $("#workTitle").value = item.title || "";
        $("#workCategory").value = item.category || "interior";
        $("#workDescription").value = item.description || "";

        $("#workImageUrl").value =
          item.image?.startsWith("data:") ? "" : (item.image || "");

        selectedImageData =
          item.image?.startsWith("data:") ? item.image : "";

        $("#adminPreview").innerHTML =
          `<img src="${imageUrl(item.image)}" alt="معاينة">`;

        $("#workSave").textContent = "حفظ التعديلات";
        $("#workTitle").focus();
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger";
      remove.textContent = "حذف";

      remove.addEventListener("click", async () => {
        if (!confirm(`حذف مشروع «${item.title}»؟`)) return;

        try {
          await dbRequest(`${WORKS_PATH}/${item.id}`, "DELETE");
          await loadWorks();
          renderAdminList();
        } catch (error) {
          alert("تعذر حذف المشروع. تحقق من قواعد Firebase.");
        }
      });

      row.append(thumb, info, edit, remove);
      list.appendChild(row);
    });
  }


  // Architectural motion: project reveals and restrained desktop parallax.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let projectMotionObserver = null;

  if ("IntersectionObserver" in window && !reduceMotion) {
    projectMotionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in-view");
        projectMotionObserver.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -5% 0px" });
  }

  function observeProjectMotion() {
    if (!grid || reduceMotion) return;
    $(".project-card", grid).forEach((card, index) => {
      if (card.classList.contains("md-motion-ready")) return;
      card.classList.add("md-motion-ready");
      card.style.setProperty("--md-card-delay", `${Math.min(index, 3) * 110}ms`);
      if (projectMotionObserver) projectMotionObserver.observe(card);
      else card.classList.add("is-in-view");
    });
  }

  if (grid) {
    const projectGridObserver = new MutationObserver(observeProjectMotion);
    projectGridObserver.observe(grid, { childList: true });
  }

  if (!reduceMotion && finePointer) {
    const depthLayers = [
      { element: $(".hero-image"), factor: 0.12 },
      { element: $(".statement-image"), factor: 0.075 }
    ].filter(item => item.element);
    let motionFrame = false;
    const updateDepth = () => {
      const viewportHeight = window.innerHeight || 1;
      depthLayers.forEach(({ element, factor }) => {
        const rect = element.parentElement.getBoundingClientRect();
        const offset = (rect.top + rect.height / 2 - viewportHeight / 2) * factor;
        element.style.setProperty("--md-parallax-y", `${Math.max(-34, Math.min(34, offset))}px`);
      });
      motionFrame = false;
    };
    window.addEventListener("scroll", () => {
      if (motionFrame) return;
      motionFrame = true;
      requestAnimationFrame(updateDepth);
    }, { passive: true });
    window.addEventListener("resize", updateDepth, { passive: true });
    updateDepth();
  }

  loadWorks();
})();
