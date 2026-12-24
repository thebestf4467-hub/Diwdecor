(() => {
  "use strict";
  const backToTop = document.getElementById("mdBackToTop");
  if (!backToTop) return;

  backToTop.addEventListener("click", event => {
    event.preventDefault();
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    } catch (_) {
      window.scrollTo(0, 0);
    }
    window.setTimeout(() => {
      if (window.pageYOffset > 10) {
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
    }, 800);
  });
})();
