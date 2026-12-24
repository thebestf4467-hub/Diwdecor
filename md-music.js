(() => {
  "use strict";
  const AUDIO_URL = "https://sheetsound.com/media/music/carol-of-the-bells-orchestral.mp3?v=9d56d1215334";
  const START_AT = 19;
  const audio = new Audio(AUDIO_URL);
  audio.preload = "auto";
  audio.volume = 0.24;
  audio.loop = false;
  let started = false;

  const startMusic = async () => {
    if (started || !audio.paused) return;
    try {
      if (audio.readyState === 0) audio.load();
      if (audio.readyState >= 1 && audio.currentTime < START_AT) audio.currentTime = START_AT;
      await audio.play();
      started = true;
      window.removeEventListener("pointerdown", startMusic);
      window.removeEventListener("touchstart", startMusic);
      window.removeEventListener("keydown", startMusic);
    } catch (_) {
      // Browsers, especially iOS Safari, may block audible autoplay.
      // Retry automatically on the visitor's first interaction.
    }
  };

  audio.addEventListener("loadedmetadata", () => {
    if (audio.currentTime < START_AT) audio.currentTime = START_AT;
  });
  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > START_AT && audio.currentTime >= audio.duration - 0.2) {
      audio.currentTime = START_AT;
      if (!audio.paused) audio.play().catch(() => {});
    }
  });
  audio.addEventListener("play", () => { started = true; });

  // Attempt immediately when the website opens.
  startMusic();

  // If autoplay is blocked, begin on the first natural interaction anywhere
  // on the page; no extra music button or player is displayed.
  window.addEventListener("pointerdown", startMusic, { passive: true });
  window.addEventListener("touchstart", startMusic, { passive: true });
  window.addEventListener("keydown", startMusic);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !started) startMusic();
  });
})();