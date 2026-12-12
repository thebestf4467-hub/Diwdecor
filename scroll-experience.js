(() => {
  const section = document.querySelector(".scroll-build");
  if (!section) return;
  const groups = [...section.querySelectorAll("[data-reveal]")];
  const progressBar = document.getElementById("buildProgress");
  const step = document.getElementById("buildStep");
  const caption = document.getElementById("buildCaption");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stages = [
    [0, "01 / THE EMPTY SPACE", "كل مشروع يبدأ بمساحة واحتمال."],
    [.18, "02 / THE STRUCTURE", "تتحدد الجدران والنوافذ وتفاصيل المكان."],
    [.38, "03 / THE SIGNATURE", "تظهر الخامات والجدار المصمم بهوية خاصة."],
    [.61, "04 / THE FURNITURE", "تدخل القطع والأثاث لتمنح المكان روحه."],
    [.82, "05 / THE FINAL TOUCH", "الإضاءة والتفاصيل تكمل الحكاية."]
  ];
  if (reduceMotion) {
    groups.forEach(group => { group.style.opacity = "1"; group.style.transform = "none"; });
    if (progressBar) progressBar.style.width = "100%";
    if (step) step.textContent = stages[4][1];
    if (caption) caption.textContent = stages[4][2];
    return;
  }
  let queued = false;
  const clamp = value => Math.max(0, Math.min(1, value));
  function update() {
    const rect = section.getBoundingClientRect();
    const distance = Math.max(1, section.offsetHeight - window.innerHeight);
    const progress = clamp(-rect.top / distance);
    groups.forEach(group => {
      const start = Number(group.dataset.reveal || 0);
      const local = clamp((progress - start) / .12);
      group.style.opacity = String(local);
      group.style.transform = `translateY(${(1-local)*24}px)`;
    });
    if (progressBar) progressBar.style.width = `${progress*100}%`;
    let active = stages[0];
    for (const item of stages) if (progress >= item[0]) active = item;
    if (step && step.textContent !== active[1]) step.textContent = active[1];
    if (caption && caption.textContent !== active[2]) caption.textContent = active[2];
  }
  function requestUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { update(); queued = false; });
  }
  window.addEventListener("scroll", requestUpdate, {passive:true});
  window.addEventListener("resize", requestUpdate, {passive:true});
  update();
})();