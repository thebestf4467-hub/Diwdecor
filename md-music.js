(() => {
  "use strict";
  const AUDIO_URL = "https://sheetsound.com/media/music/carol-of-the-bells-orchestral.mp3?v=9d56d1215334";
  const START_AT = 19;
  const audio = new Audio(AUDIO_URL);
  audio.preload = "none";
  audio.volume = 0.24;
  audio.loop = false;

  const control = document.createElement("div");
  control.className = "md-music-control";
  control.innerHTML = '<button type="button" class="md-music-toggle" aria-label="تشغيل موسيقى الموقع" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg></button><span class="md-music-copy"><strong><i class="md-music-dot"></i>موسيقى MD</strong><small>CAROL OF THE BELLS</small></span>';
  document.body.appendChild(control);
  const button = control.querySelector("button");
  const label = control.querySelector("strong");

  const setState = playing => {
    control.classList.toggle("is-playing", playing);
    button.setAttribute("aria-pressed", String(playing));
    button.setAttribute("aria-label", playing ? "إيقاف موسيقى الموقع" : "تشغيل موسيقى الموقع");
    label.lastChild.textContent = playing ? "الموسيقى تعمل" : "موسيقى MD";
  };

  audio.addEventListener("loadedmetadata", () => {
    if (audio.currentTime < START_AT) audio.currentTime = START_AT;
  });
  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > START_AT && audio.currentTime >= audio.duration - 0.18) {
      audio.currentTime = START_AT;
      if (!audio.paused) audio.play().catch(() => setState(false));
    }
  });
  audio.addEventListener("play", () => setState(true));
  audio.addEventListener("pause", () => setState(false));
  audio.addEventListener("error", () => {
    button.setAttribute("aria-label", "تعذر تحميل الموسيقى");
    label.lastChild.textContent = "تعذر تحميل الموسيقى";
  });

  button.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      try { localStorage.setItem("md_music_preference", "off"); } catch (_) {}
      return;
    }
    try {
      if (audio.readyState === 0) audio.load();
      if (audio.currentTime < START_AT) {
        if (audio.readyState >= 1) audio.currentTime = START_AT;
        else audio.addEventListener("loadedmetadata", () => { audio.currentTime = START_AT; }, { once: true });
      }
      await audio.play();
      try { localStorage.setItem("md_music_preference", "on"); } catch (_) {}
    } catch (error) {
      setState(false);
      label.lastChild.textContent = "اضغط للتشغيل";
    }
  });

  try {
    if (localStorage.getItem("md_music_preference") === "on") {
      button.setAttribute("aria-label", "استئناف موسيقى الموقع");
      label.lastChild.textContent = "اضغط لاستئناف الموسيقى";
    }
  } catch (_) {}
})();