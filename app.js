(() => {
  "use strict";

  const DB_URL = "https://diwd-a7709-default-rtdb.firebaseio.com";
  const WORKS_PATH = "/md_latest_works";
  // غيّر هذه العبارة قبل النشر. هذه بوابة واجهة فقط وليست بديلاً عن صلاحيات Firebase.
  let ADMIN_PASSWORD = "";

  async function verifyMDAdminPassword(candidate) {
    try {
      const key = await crypto.subtle.importKey(
        "raw", new TextEncoder().encode(candidate), "PBKDF2", false, ["deriveBits"]
      );
      const bits = await crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt: new TextEncoder().encode("MD_STUDIO_ADMIN_2026"),
        iterations: 120000,
        hash: "SHA-256"
      }, key, 256);
      const digest = Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, "0")).join("");
      return digest === "81b770492639ee995d5b718d0e3cf7185217dcdf8a36358c83a357cf050c3b7c";
    } catch (error) {
      console.warn("[MD] Admin password verification unavailable:", error);
      return false;
    }
  }

  // MD Decor Firebase Web Push
  const PUSH_GATEWAY = "https://script.google.com/macros/s/AKfycbzNoLFw9mhQj1J9GRZlk5Y-WAzcuu6YQZNg5WKOMcQ0HZdcsq85G1Id4_CH8jBP1e2JJQ/exec";
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyB_Rj089s8Pwh5hrZjzAcki-gN7VL8JhB0",
    authDomain: "diwd-a7709.firebaseapp.com",
    databaseURL: "https://diwd-a7709-default-rtdb.firebaseio.com",
    projectId: "diwd-a7709",
    storageBucket: "diwd-a7709.firebasestorage.app",
    messagingSenderId: "190314181686",
    appId: "1:190314181686:web:97b7f8674522bdbb4d5497",
    measurementId: "G-VSGFFD435W"
  };
  const VAPID_KEY = "BL_cQd7DRtYCBhmcCC3PQ6lYF0vIVQPy-aCFuBbwuEgZ6LRXFTtRSYvmMfGzrzOGWb6rsTnqBHOs36lJ6Mv39kY";
  let mdMessaging = null;
  let mdSwRegistration = null;
  let mdSwRegistrationPromise = null;

  const MD_NOTIFICATION_DB = "md_notifications_v1";

  function openMDNotificationDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(MD_NOTIFICATION_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("items")) request.result.createObjectStore("items", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function getMDNotifications() {
    const db = await openMDNotificationDB();
    const items = await new Promise((resolve, reject) => {
      const tx = db.transaction("items", "readonly");
      const request = tx.objectStore("items").getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return items.sort((a, b) => b.receivedAt - a.receivedAt);
  }

  async function saveMDNotification(payload) {
    try {
      const data = payload && payload.data || {};
      const notice = payload && payload.notification || {};
      const item = {
        id: String(payload && payload.messageId || data.messageId || data.id || ("md-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8))),
        title: String(notice.title || data.title || data.notificationTitle || "MD Studio").slice(0, 120),
        body: String(notice.body || data.body || data.notificationBody || "").slice(0, 600),
        receivedAt: Date.now(), read: false
      };
      const db = await openMDNotificationDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction("items", "readwrite");
        tx.objectStore("items").put(item);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      refreshMDBellCount();
    } catch (error) { console.warn("[MD] Notification archive failed:", error); }
  }

  async function refreshMDBellCount() {
    const bell = document.getElementById("md-notification-bell");
    if (!bell) return;
    try {
      const items = await getMDNotifications();
      const count = items.filter(item => !item.read).length;
      const badge = bell.querySelector(".md-bell-count");
      if (badge) {
        badge.textContent = count > 99 ? "99+" : String(count);
        badge.hidden = count === 0;
      }
    } catch (error) { console.warn("[MD] Notification count failed:", error); }
  }

  async function openMDInbox() {
    document.getElementById("md-notification-inbox")?.remove();
    const overlay = document.createElement("div");
    overlay.id = "md-notification-inbox";
    overlay.className = "md-inbox-backdrop";
    overlay.innerHTML = '<section class="md-inbox" role="dialog" aria-modal="true" aria-labelledby="md-inbox-title"><header class="md-inbox-head"><div><span class="md-push-kicker">MD STUDIO · UPDATES</span><h2 id="md-inbox-title">الإشعارات</h2></div><button class="md-inbox-close" type="button" aria-label="إغلاق">×</button></header><div class="md-inbox-list"><p class="md-inbox-empty">جاري تحميل الإشعارات…</p></div></section>';
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.querySelector(".md-inbox-close").addEventListener("click", close);
    overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
    const list = overlay.querySelector(".md-inbox-list");
    try {
      const items = await getMDNotifications();
      if (!items.length) {
        list.innerHTML = '<p class="md-inbox-empty">لا توجد إشعارات حتى الآن.<br><span>ستظهر هنا التحديثات والعروض التي تصلك من MD.</span></p>';
      } else {
        list.replaceChildren();
        items.forEach(item => {
          const article = document.createElement("article");
          article.className = "md-inbox-item" + (item.read ? "" : " is-unread");
          const title = document.createElement("h3");
          title.textContent = item.title || "MD Studio";
          const body = document.createElement("p");
          body.textContent = item.body || "";
          const time = document.createElement("time");
          time.textContent = new Date(item.receivedAt).toLocaleString("ar-IQ", { dateStyle: "medium", timeStyle: "short" });
          article.append(title, body, time);
          list.appendChild(article);
        });
        const db = await openMDNotificationDB();
        await new Promise((resolve, reject) => {
          const tx = db.transaction("items", "readwrite");
          const store = tx.objectStore("items");
          items.forEach(item => { item.read = true; store.put(item); });
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      }
      refreshMDBellCount();
    } catch (error) {
      list.textContent = "تعذر تحميل الإشعارات حالياً. حاول مرة أخرى.";
      console.warn("[MD] Inbox load failed:", error);
    }
  }


  // تحديث نسخة الموقع المثبتة تلقائياً مع الإبقاء على عامل إشعارات Firebase نفسه.
  function registerMDServiceWorker() {
    if (!("serviceWorker" in navigator)) return Promise.resolve(null);
    if (!mdSwRegistrationPromise) {
      const hadController = !!navigator.serviceWorker.controller;
      mdSwRegistrationPromise = navigator.serviceWorker.register("/firebase-messaging-sw.js", {
        updateViaCache: "none"
      }).then(async registration => {
        mdSwRegistration = registration;
        try { await registration.update(); } catch (error) {
          console.warn("[MD] Update check failed:", error);
        }
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              installing.postMessage({ type: "MD_SKIP_WAITING" });
            }
          });
        });
        if (hadController) {
          navigator.serviceWorker.addEventListener("controllerchange", () => {
            if (sessionStorage.getItem("md_sw_reloaded") === "1") return;
            sessionStorage.setItem("md_sw_reloaded", "1");
            location.reload();
          }, { once: true });
        }
        return registration;
      }).catch(error => {
        console.warn("[MD] Service worker registration failed:", error);
        return null;
      });
    }
    return mdSwRegistrationPromise;
  }

  // نفحص التحديث عند كل فتح للموقع، بما فيه فتحه من أيقونة الشاشة الرئيسية.
  registerMDServiceWorker();

  // Pull to refresh: اسحب الصفحة للأسفل من أعلى الصفحة ثم أفلتها.
  function setupMDPullToRefresh() {
    if (!("serviceWorker" in navigator)) return;
    const indicator = document.createElement("div");
    indicator.className = "md-pull-refresh";
    indicator.setAttribute("role", "status");
    indicator.setAttribute("aria-live", "polite");
    indicator.innerHTML = '<span class="md-pull-refresh-spinner"></span><span class="md-pull-refresh-label">اسحب للأسفل للتحديث</span>';
    document.body.appendChild(indicator);

    let startY = 0;
    let pulling = false;
    let refreshing = false;
    let pullDistance = 0;
    const threshold = 82;
    const label = indicator.querySelector(".md-pull-refresh-label");

    document.addEventListener("touchstart", event => {
      if (refreshing || window.scrollY > 2 || !event.touches || event.touches.length !== 1) return;
      if (event.target.closest("button,a,input,textarea,select,.admin-panel,.md-customer-push")) return;
      startY = event.touches[0].clientY;
      pullDistance = 0;
      pulling = true;
    }, { passive: true });

    document.addEventListener("touchmove", event => {
      if (!pulling || refreshing || !event.touches || event.touches.length !== 1) return;
      const distance = event.touches[0].clientY - startY;
      if (distance <= 0 || window.scrollY > 2) {
        indicator.classList.remove("is-pulling");
        return;
      }
      pullDistance = distance;
      if (distance > 8) event.preventDefault();
      indicator.style.setProperty("--pull-progress", Math.min(distance / threshold, 1));
      indicator.classList.add("is-pulling");
      label.textContent = distance >= threshold ? "أفلت لتحديث MD" : "اسحب للأسفل للتحديث";
    }, { passive: false });

    const finishPull = async () => {
      if (!pulling) return;
      pulling = false;
      if (pullDistance < threshold || refreshing) {
        indicator.classList.remove("is-pulling");
        return;
      }
      refreshing = true;
      indicator.classList.add("is-refreshing");
      label.textContent = "جاري تحديث MD…";
      try {
        const registration = await registerMDServiceWorker();
        if (registration) await registration.update();
      } catch (error) {
        console.warn("[MD] Manual refresh check failed:", error);
      }
      label.textContent = "تم فحص التحديثات";
      setTimeout(() => window.location.reload(), 450);
    };

    document.addEventListener("touchend", finishPull, { passive: true });
    document.addEventListener("touchcancel", () => {
      pulling = false;
      indicator.classList.remove("is-pulling");
    }, { passive: true });
  }

  setupMDPullToRefresh();

  async function initMDMessaging() {
    if (!("serviceWorker" in navigator) || !window.firebase) return false;
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    mdSwRegistration = await registerMDServiceWorker();
    if (!mdSwRegistration || !(await firebase.messaging.isSupported())) return false;
    mdMessaging = firebase.messaging();
    if (!mdMessaging.__mdInboxListener) {
      mdMessaging.onMessage(payload => {
        saveMDNotification(payload);
        const n = payload && payload.notification || {};
        const d = payload && payload.data || {};
        const title = n.title || d.title || "MD Studio";
        const body = n.body || d.body || "";
        if (Notification.permission === "granted" && (title || body)) {
          try { new Notification(title, { body, icon: "/app-icon.png" }); } catch (_) {}
        }
      });
      mdMessaging.__mdInboxListener = true;
    }
    return true;
  }

  async function getMDPushToken() {
    if (!(await initMDMessaging())) throw new Error("هذا المتصفح لا يدعم إشعارات الويب.");
    const permission = await Notification.requestPermission();
    if (permission !== "granted") throw new Error("لم يتم السماح بالإشعارات.");
    const token = await mdMessaging.getToken({
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: mdSwRegistration
    });
    if (!token) throw new Error("تعذر إنشاء رمز الإشعارات لهذا الجهاز.");
    return token;
  }

  async function postMDGateway(payload) {
    await fetch(PUSH_GATEWAY, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload)
    });
  }

  async function registerMDAdminDevice() {
    const token = await getMDPushToken();
    await postMDGateway({
      action: "registerAdmin",
      password: ADMIN_PASSWORD,
      token,
      platform: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "ios" : "web"
    });
    alert("تم إرسال طلب تسجيل هذا الهاتف كجهاز الإدارة. سنختبر وصول الإشعار بعد ذلك.");
  }

  function isMDInstalledApp() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }


  async function moveMDBellToHeader(animate) {
    const bell = document.getElementById("md-notification-bell");
    const header = document.querySelector(".site-header");
    if (!bell || !header || bell.classList.contains("is-header") || bell.dataset.moving === "1") return;
    bell.dataset.moving = "1";
    const from = bell.getBoundingClientRect();

    if (animate && from.width) {
      bell.classList.remove("is-spinning");
      bell.classList.add("is-glowing");
      await new Promise(resolve => window.setTimeout(resolve, 620));
    }

    bell.classList.remove("is-floating", "is-glowing");
    bell.classList.add("is-header");
    header.appendChild(bell);
    bell.setAttribute("aria-label", "عرض إشعارات MD Decor");
    bell.title = "الإشعارات";
    try { localStorage.setItem("md_push_activated_v1", "1"); } catch (_) {}

    if (animate && from.width) {
      const to = bell.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      bell.style.transition = "none";
      bell.style.transform = "translate(calc(-50% + " + dx + "px),calc(-50% + " + dy + "px)) scale(.72)";
      requestAnimationFrame(() => requestAnimationFrame(() => {
        bell.style.transition = "transform 900ms cubic-bezier(.16,.78,.22,1), background 450ms, box-shadow 450ms";
        bell.style.transform = "translate(-50%,-50%) scale(1)";
        bell.classList.add("has-activated");
        bell.addEventListener("transitionend", () => {
          bell.style.transition = "";
          bell.style.transform = "";
          bell.dataset.moving = "0";
        }, { once: true });
      }));
    } else {
      bell.classList.add("has-activated");
      bell.dataset.moving = "0";
    }
    refreshMDBellCount();
  }

  function updateMDBellVisibility() {
    const bell = document.getElementById("md-notification-bell");
    if (!bell) return;
    // Keep the bell out of the welcome intro; reveal it only after the intro finishes.
    const intro = document.getElementById("mdWelcomeIntro");
    if (intro && !intro.dataset.finished) {
      bell.hidden = true;
      if (!intro.dataset.bellRevealBound) {
        intro.dataset.bellRevealBound = "1";
        intro.addEventListener("animationend", event => {
          if (event.target !== intro) return;
          intro.dataset.finished = "1";
          const currentBell = document.getElementById("md-notification-bell");
          if (currentBell) currentBell.hidden = false;
        }, { once: true });
        window.setTimeout(() => {
          intro.dataset.finished = "1";
          const currentBell = document.getElementById("md-notification-bell");
          if (currentBell) currentBell.hidden = false;
        }, 4600);
      }
      return;
    }
    // The bell remains available in ordinary browsers as an installation guide.
    bell.hidden = false;
    if (isMDInstalledApp() && "Notification" in window &&
        Notification.permission === "granted" &&
        localStorage.getItem("md_push_activated_v1") === "1") {
      moveMDBellToHeader(false);
    }
  }

  async function restoreMDNotificationSubscription() {
    if (!isMDInstalledApp() || !("Notification" in window) ||
        Notification.permission !== "granted" ||
        localStorage.getItem("md_push_activated_v1") === "1") return;
    try {
      const token = await getMDPushToken();
      await postMDGateway({
        action: "registerCustomer",
        token,
        platform: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "ios" : "web"
      });
      moveMDBellToHeader(false);
    } catch (error) {
      console.warn("[MD] Could not restore notification subscription:", error);
    }
  }

  function showMDInstallGuide() {
    const old = document.getElementById("md-install-guide");
    if (old) old.remove();
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const guide = document.createElement("div");
    guide.id = "md-install-guide";
    guide.className = "md-guide-backdrop";
    guide.innerHTML = `
      <section class="md-guide-card" role="dialog" aria-modal="true" aria-labelledby="md-guide-title">
        <button class="md-guide-close" type="button" aria-label="إغلاق">×</button>
        <span class="md-push-kicker">MD STUDIO · NOTIFICATIONS</span>
        <h2 id="md-guide-title">أضف MD إلى الشاشة الرئيسية</h2>
        <p>حتى تصلك إشعارات العروض على هاتفك، أضف الموقع إلى الشاشة الرئيسية أولاً.</p>
        <ol>
          ${ios
            ? "<li>اضغط زر المشاركة في Safari <b>⤴</b>.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b>.</li><li>اضغط <b>إضافة</b>، ثم افتح الموقع من الأيقونة الجديدة.</li>"
            : "<li>افتح قائمة المتصفح.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b> أو <b>تثبيت التطبيق</b>.</li><li>افتح MD من الأيقونة الجديدة.</li>"}
        </ol>
        <p class="md-guide-note">بعد فتح الموقع من الأيقونة، اضغط جرس الإشعارات مرة أخرى واختر السماح.</p>
        <button class="gold-button md-guide-done" type="button">حسناً</button>
      </section>`;
    document.body.appendChild(guide);
    const close = () => guide.remove();
    guide.querySelector(".md-guide-close").addEventListener("click", close);
    guide.querySelector(".md-guide-done").addEventListener("click", close);
    guide.addEventListener("click", event => { if (event.target === guide) close(); });
  }

  async function subscribeMDCustomer() {
    // In a normal browser the bell is educational only; push setup happens from the installed app.
    if (!isMDInstalledApp()) {
      showMDInstallGuide();
      return;
    }
    if (localStorage.getItem("md_push_activated_v1") === "1" &&
        "Notification" in window && Notification.permission === "granted") {
      openMDInbox();
      return;
    }
    if (!("Notification" in window)) {
      alert("هذا الجهاز لا يدعم إشعارات الويب.");
      return;
    }
    if (Notification.permission === "denied") {
      alert("الإشعارات محظورة لهذا التطبيق. فعّلها من إعدادات iPhone ثم الإشعارات.");
      return;
    }
    try {
      const token = await getMDPushToken();
      await postMDGateway({
        action: "registerCustomer",
        token,
        platform: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "ios" : "web"
      });
      await moveMDBellToHeader(true);
    } catch (error) {
      alert(error.message || "تعذر تفعيل الإشعارات. حاول مرة أخرى.");
      updateMDBellVisibility();
    }
  }

  function setupMDNotificationBell() {
    if (document.getElementById("md-notification-bell")) return;
    const bell = document.createElement("button");
    bell.type = "button";
    bell.id = "md-notification-bell";
    bell.className = "md-notification-bell is-floating";
    bell.setAttribute("aria-label", "تفعيل إشعارات عروض MD Decor");
    bell.title = "تفعيل الإشعارات";
    bell.innerHTML = '<span class="md-bell-icon" aria-hidden="true">🔔</span><span class="md-bell-count" hidden></span>';
    bell.addEventListener("click", () => {
      if (!isMDInstalledApp()) {
        showMDInstallGuide();
        return;
      }
      if ("Notification" in window &&
          localStorage.getItem("md_push_activated_v1") === "1" &&
          Notification.permission === "granted") openMDInbox();
      else subscribeMDCustomer();
    });
    document.body.appendChild(bell);
    updateMDBellVisibility();
    refreshMDBellCount();
    restoreMDNotificationSubscription();
  }

  window.subscribeMDCustomer = subscribeMDCustomer;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupMDNotificationBell, { once: true });
  } else {
    setupMDNotificationBell();
  }

  function notifyMDVisit() {
    const payload = {
      action: "visit",
      page: location.pathname,
      time: new Date().toLocaleString("ar-IQ", { timeZone: "Asia/Baghdad" })
    };
    fetch(PUSH_GATEWAY, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload)
    }).catch(error => console.warn("MD visit notification failed:", error));
  }

  notifyMDVisit();
  window.subscribeMDCustomer = subscribeMDCustomer;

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
    { id:"sample-01", title:"دفء التفاصيل", category:"interior", description:"مساحة معيشة بتفاصيل هادئة وخامات دافئة.", image:"p01.webp", code:"01 — INTERIOR", sample:true },
    { id:"sample-02", title:"لغة الخشب", category:"wood", description:"تفاصيل خشبية وتنفيذ حسب الطلب.", image:"in01.webp", code:"02 — MDF & WOOD", sample:true },
    { id:"sample-03", title:"حضور معماري", category:"exterior", description:"واجهة معاصرة بتوازن بين الكتلة والضوء.", image:"p02.webp", code:"03 — EXTERIOR", sample:true }
  ];

  const remoteImage = file => `https://raw.githubusercontent.com/thebestf4467-hub/Diwdecor/main/${file}`;
  const imageUrl = value => {
    if (!value) return "";
    if (/^(data:|https?:\/\/|blob:)/i.test(value)) return value;
    return remoteImage(value);
  };

  function updateScroll() {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle("scrolled", y > 40);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
  }
  window.addEventListener("scroll", updateScroll, { passive:true });
  updateScroll();

  if (menuBtn && mobileMenu) menuBtn.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    mobileMenu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
  });
  $$(".mobile-menu a").forEach(a => a.addEventListener("click", () => {
    mobileMenu.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    mobileMenu.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
  }));

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    }), { threshold:.12 });
    $$(".reveal").forEach(el => observer.observe(el));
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
  $("#mdRegisterAdmin")?.addEventListener("click", async () => {
    try {
      await registerMDAdminDevice();
    } catch (error) {
      alert(error.message || "تعذر تسجيل جهاز الإدارة.");
    }
  });

  $("#mdSendPromo")?.addEventListener("click", async () => {
    const title = $("#mdPromoTitle")?.value.trim();
    const body = $("#mdPromoBody")?.value.trim();
    if (!title || !body) {
      alert("اكتب عنوان العرض وتفاصيله أولاً.");
      return;
    }
    try {
      await postMDGateway({
        action: "sendPromo",
        password: ADMIN_PASSWORD,
        title,
        body
      });
      alert("تم إرسال طلب الحملة إلى بوابة الإشعارات. تعذر تأكيد عدد الأجهزة المستلمة من المتصفح.");
    } catch (error) {
      alert("تعذر إرسال طلب الحملة: " + (error.message || error));
    }
  });

  $("#adminClose")?.addEventListener("click", closeAdminPanel);
  backdrop?.addEventListener("click", closeAdminPanel);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && panel?.classList.contains("open")) closeAdminPanel();
  });

  $("#brandAdminTrigger")?.addEventListener("click", async event => {
    event.preventDefault();
    logoTapCount++;
    clearTimeout(logoTapTimer);
    if (logoTapCount >= 3) {
      logoTapCount = 0;
      const pass = window.prompt("MD STUDIO — كلمة مرور الإدارة");
      if (pass && await verifyMDAdminPassword(pass)) {
        ADMIN_PASSWORD = pass;
        adminEnabled = true;
        openAdminPanel();
      } else {
        window.alert("تعذر الدخول. تحقق من كلمة المرور.");
      }
    } else {
      logoTapTimer = setTimeout(() => { logoTapCount = 0; }, 900);
    }
  });

  async function dbRequest(path, method = "GET", payload) {
    const response = await fetch(`${DB_URL}${path}.json`, {
      method,
      headers: payload ? { "Content-Type":"application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined
    });
    if (!response.ok) throw new Error(`Firebase ${response.status}`);
    return response.status === 204 ? null : response.json();
  }

  function categoryName(category) {
    return ({ interior:"INTERIOR", exterior:"EXTERIOR", wood:"MDF & WOOD" })[category] || "MD STUDIO";
  }

  function renderWorks(filter = "all") {
    const visible = works.filter(item => filter === "all" || item.category === filter);
    grid.innerHTML = "";
    if (!visible.length) {
      grid.innerHTML = '<div class="works-empty">قريباً نضيف أعمالاً جديدة إلى هذا القسم.</div>';
      return;
    }
    visible.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = `project-card${index === 0 ? " large" : ""}`;
      card.dataset.category = item.category || "interior";
      const img = document.createElement("img");
      img.src = imageUrl(item.image);
      img.alt = item.title || "MD Studio project";
      img.loading = "lazy";
      const caption = document.createElement("div");
      caption.className = "project-caption";
      const meta = document.createElement("span");
      meta.textContent = `${String(index + 1).padStart(2,"0")} — ${categoryName(item.category)}`;
      const title = document.createElement("h3");
      title.textContent = item.title || "MD Studio";
      const arrow = document.createElement("b");
      arrow.className = "arrow-icon";
      arrow.setAttribute("aria-hidden","true");
      caption.append(meta,title,arrow);
      card.append(img,caption);
      if (item.description) card.setAttribute("aria-label", item.description);
      grid.appendChild(card);
    });
  }

  async function loadWorks() {
    try {
      const data = await dbRequest(WORKS_PATH);
      const records = data ? Object.entries(data).map(([id, value]) => ({ ...value, id, sample:false })) : [];
      works = records.length ? records.sort((a,b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)) : sampleWorks;
    } catch (error) {
      console.warn("Latest works could not be loaded; showing project placeholders.", error);
      works = sampleWorks;
    }
    renderWorks();
  }

  $$(".filter").forEach(button => button.addEventListener("click", () => {
    $$(".filter").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    renderWorks(button.dataset.filter);
  }));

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
      $("#adminPreview").innerHTML = `<img src="${selectedImageData}" alt="معاينة">`;
    } catch {
      alert("تعذرت قراءة الصورة.");
    }
  });

  $("#workImageUrl")?.addEventListener("input", () => {
    if (!selectedImageData && $("#workImageUrl").value.trim()) {
      $("#adminPreview").innerHTML = `<img src="${escapeAttr($("#workImageUrl").value.trim())}" alt="معاينة" onerror="this.parentElement.textContent='تعذر تحميل الصورة'">`;
    }
  });

  function compressImage(file, maxWidth, quality) {
    return new Promise((resolve,reject) => {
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
          canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
          resolve(canvas.toDataURL("image/jpeg",quality));
        };
        image.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function escapeAttr(value) {
    return String(value).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  }

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!adminEnabled) return;
    const id = $("#workId").value;
    const old = works.find(item => item.id === id);
    const title = $("#workTitle").value.trim();
    const category = $("#workCategory").value;
    const description = $("#workDescription").value.trim();
    const image = selectedImageData || $("#workImageUrl").value.trim() || old?.image;
    if (!title || !image) {
      alert("أدخل عنوان المشروع واختر صورة أو رابط صورة.");
      return;
    }
    const record = {
      title, category, description, image,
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
      alert("لم يتم الحفظ. تحقق من اتصال Firebase وقواعد Realtime Database.");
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
      list.innerHTML = '<p class="admin-empty">لا توجد مشاريع محفوظة بعد. أضف أول مشروع من النموذج أعلاه.</p>';
      return;
    }
    actual.forEach(item => {
      const row = document.createElement("div");
      row.className = "admin-work-row";
      const thumb = document.createElement("img");
      thumb.src = imageUrl(item.image);
      thumb.alt = "";
      const info = document.createElement("div");
      info.className = "admin-work-info";
      const title = document.createElement("b");
      title.textContent = item.title;
      const sub = document.createElement("small");
      sub.textContent = categoryName(item.category);
      info.append(title,sub);
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "تعديل";
      edit.addEventListener("click", () => {
        $("#workId").value = item.id;
        $("#workTitle").value = item.title || "";
        $("#workCategory").value = item.category || "interior";
        $("#workDescription").value = item.description || "";
        $("#workImageUrl").value = item.image?.startsWith("data:") ? "" : (item.image || "");
        selectedImageData = item.image?.startsWith("data:") ? item.image : "";
        $("#adminPreview").innerHTML = `<img src="${imageUrl(item.image)}" alt="معاينة">`;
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
      row.append(thumb,info,edit,remove);
      list.appendChild(row);
    });
  }


  // MD Prize Wheel — all prize decisions and customer records are handled server-side.
  const WHEEL_API = "https://us-central1-diwd-a7709.cloudfunctions.net/mdWheel";
  const wheel = $("#mdPrizeWheel"), spinButton = $("#mdWheelSpin");
  const wheelModal = $("#mdWheelModal"), claimForm = $("#mdWheelClaimForm");
  const wheelStatus = $("#mdWheelStatus");
  const wheelStoreKey = "md_wheel_device_v1", wheelUsedKey = "md_wheel_claimed_v1";
  let wheelDeviceId = localStorage.getItem(wheelStoreKey);
  if (!wheelDeviceId) {
    wheelDeviceId = crypto.randomUUID ? crypto.randomUUID() : "md-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    localStorage.setItem(wheelStoreKey, wheelDeviceId);
  }
  let pendingWheelReward = null;
  let pendingWheelSpinId = sessionStorage.getItem("md_wheel_spin_id_v1") || "";
  async function wheelRequest(payload) {
    const response = await fetch(WHEEL_API, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "تعذر إكمال الطلب.");
    return data;
  }
  function showWheelModal() {
    if (!wheelModal) return;
    wheelModal.classList.add("open");
    wheelModal.setAttribute("aria-hidden","false");
    $("#mdWheelSuccess").hidden = true;
    claimForm.hidden = false;
    $("#mdWheelPrize").textContent = pendingWheelReward?.label || "";
    document.body.classList.add("md-wheel-open");
  }
  function closeWheelModal() {
    wheelModal?.classList.remove("open");
    wheelModal?.setAttribute("aria-hidden","true");
    document.body.classList.remove("md-wheel-open");
  }
  $("#mdWheelClose")?.addEventListener("click", closeWheelModal);
  wheelModal?.addEventListener("click", e => { if (e.target === wheelModal) closeWheelModal(); });
  if (localStorage.getItem(wheelUsedKey) === "1") {
    spinButton.disabled = true;
    spinButton.textContent = "تم استخدام فرصتك";
    wheelStatus.textContent = "شكراً لمشاركتك. تم تسجيل جائزتك من هذا المتصفح.";
  } else if (pendingWheelSpinId) {
    spinButton.textContent = "أكمل استلام جائزتك";
    wheelStatus.textContent = "لديك جائزة بانتظار إكمال بيانات الاستلام.";
  }
  spinButton?.addEventListener("click", async () => {
    if (spinButton.disabled) return;
    if (pendingWheelSpinId && pendingWheelReward) { showWheelModal(); return; }
    spinButton.disabled = true;
    wheelStatus.textContent = "جارٍ تجهيز العجلة...";
    try {
      const result = await wheelRequest({action:"spin",deviceId:wheelDeviceId});
      if (result.alreadyClaimed) {
        localStorage.setItem(wheelUsedKey,"1");
        spinButton.textContent = "تم استخدام فرصتك";
        wheelStatus.textContent = "سبق تسجيل مشاركة من هذا المتصفح.";
        return;
      }
      pendingWheelSpinId = result.spinId;
      pendingWheelReward = {label:result.prize};
      sessionStorage.setItem("md_wheel_spin_id_v1",pendingWheelSpinId);
      sessionStorage.setItem("md_wheel_pending_v1",JSON.stringify(pendingWheelReward));
      const index = result.prizeIndex;
      wheel.style.transform = `rotate(${360 * 6 - (index * 45 + 22.5)}deg)`;
      window.setTimeout(() => {
        wheelStatus.textContent = "مبروك! أكمل بياناتك حتى نحفظ جائزتك.";
        spinButton.textContent = "أكمل استلام جائزتك";
        spinButton.disabled = false;
        showWheelModal();
      },5200);
    } catch(error) {
      spinButton.disabled = false;
      wheelStatus.textContent = "تعذر تشغيل العجلة حالياً. حاول مرة أخرى.";
      alert(error.message || "تعذر تشغيل العجلة.");
    }
  });
  try {
    const saved = JSON.parse(sessionStorage.getItem("md_wheel_pending_v1") || "null");
    if (saved && pendingWheelSpinId) {
      pendingWheelReward = saved;
      spinButton.textContent = "أكمل استلام جائزتك";
    }
  } catch {}
  claimForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!pendingWheelSpinId) return;
    const name = $("#mdWheelName").value.trim();
    const phone = $("#mdWheelPhone").value.replace(/[\\s-]/g,"");
    const normalizedPhone = phone.startsWith("+964") ? "0" + phone.slice(4) : phone;
    if (name.length < 2 || !/^07[0-9]{9}$/.test(normalizedPhone)) {
      alert("يرجى إدخال الاسم ورقم هاتف عراقي صحيح يبدأ بـ 07.");
      return;
    }
    const claimButton = $("#mdWheelClaim");
    claimButton.disabled = true;
    claimButton.textContent = "جارٍ حفظ جائزتك...";
    try {
      const result = await wheelRequest({
        action:"claim", spinId:pendingWheelSpinId, deviceId:wheelDeviceId,
        name, phone:normalizedPhone
      });
      localStorage.setItem(wheelUsedKey,"1");
      sessionStorage.removeItem("md_wheel_pending_v1");
      sessionStorage.removeItem("md_wheel_spin_id_v1");
      $("#mdWheelCode").textContent = result.code;
      claimForm.hidden = true;
      $("#mdWheelSuccess").hidden = false;
      $("#mdWheelStatus").textContent = "تم حفظ جائزتك. شكراً لمشاركتك!";
      spinButton.textContent = "تم استخدام فرصتك";
      spinButton.disabled = true;
    } catch(error) {
      alert(error.message || "تعذر حفظ بياناتك. حاول مرة أخرى.");
    } finally {
      claimButton.disabled = false;
      claimButton.textContent = "استلام جائزتي";
    }
  });
  async function loadWheelEntries() {
    const host = $("#mdWheelEntries");
    if (!host) return;
    host.innerHTML = '<p class="admin-empty">جارٍ تحميل الجوائز...</p>';
    try {
      const data = await wheelRequest({action:"list",password:ADMIN_PASSWORD});
      const rows = data.entries || [];
      $("#mdWheelCount").textContent = String(rows.length);
      host.innerHTML = "";
      if (!rows.length) { host.innerHTML = '<p class="admin-empty">لا توجد جوائز مسجلة بعد.</p>'; return; }
      rows.forEach(item => {
        const row = document.createElement("div");
        row.className = "md-wheel-entry";
        const info = document.createElement("div");
        const nameEl = document.createElement("b"); nameEl.textContent = item.name || "—";
        const detail = document.createElement("small");
        detail.textContent = `${item.phone || ""} · ${item.prize || ""} · ${item.code || ""}`;
        const status = document.createElement("span");
        status.textContent = item.status === "used" ? "مستخدمة" : "غير مستخدمة";
        info.append(nameEl,detail); row.append(info,status); host.append(row);
      });
    } catch(error) {
      host.innerHTML = '<p class="admin-empty">تعذر تحميل الأرشيف. تحقق من كلمة مرور الإدارة أو نشر وظائف Firebase.</p>';
    }
  }
  $("#mdWheelRefresh")?.addEventListener("click",loadWheelEntries);
  const originalOpenAdminPanel = openAdminPanel;
  openAdminPanel = function() { originalOpenAdminPanel(); loadWheelEntries(); };

  loadWorks();
})();