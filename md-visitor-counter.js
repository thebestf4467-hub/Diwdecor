(() => {
  "use strict";
  const output = document.getElementById("mdVisitorCount");
  const backToTop = document.getElementById("mdBackToTop");

  // Reliable iOS Safari back-to-top behavior.
  if (backToTop) {
    backToTop.addEventListener("click", event => {
      event.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      // Fallback for browsers that ignore smooth scrolling.
      window.setTimeout(() => {
        if (window.scrollY > 20) {
          document.documentElement.scrollTop = 0;
          document.body.scrollTop = 0;
        }
      }, 700);
    });
  }

  if (!output) return;
  const endpoint = "https://counterapi.com/api/iraqdecor.com/view/total-site-views";
  const sessionKey = "md_external_visit_counted_v3";

  function render(data) {
    const count = Number(data && data.value);
    if (!Number.isFinite(count) || count < 0) {
      output.textContent = "—";
      console.warn("[MD] CounterAPI returned an unexpected response:", data);
      return;
    }
    output.textContent = Math.floor(count).toLocaleString("en-US");
    try { sessionStorage.setItem(sessionKey, "1"); } catch (_) {}
  }

  function loadCounter() {
    let alreadyCounted = false;
    try { alreadyCounted = sessionStorage.getItem(sessionKey) === "1"; } catch (_) {}
    const callbackName = "__mdCounterResult";
    const previous = window[callbackName];
    window[callbackName] = data => {
      render(data);
      window[callbackName] = previous;
      script.remove();
    };
    const script = document.createElement("script");
    const params = new URLSearchParams({ callback: callbackName });
    if (alreadyCounted) params.set("readOnly", "true");
    script.src = endpoint + "?" + params.toString();
    script.async = true;
    script.onerror = () => {
      output.textContent = "—";
      console.error("[MD] CounterAPI request failed to load.");
      script.remove();
      window[callbackName] = previous;
    };
    document.head.appendChild(script);
    window.setTimeout(() => {
      if (script.isConnected) {
        output.textContent = "—";
        console.error("[MD] CounterAPI request timed out.");
        script.remove();
        window[callbackName] = previous;
      }
    }, 12000);
  }

  loadCounter();
})();
