(() => {
  "use strict";
  const output = document.getElementById("mdVisitorCount");
  if (!output) return;

  const endpoint = "https://counterapi.com/api/iraqdecor.com/view/total-site-views";
  const sessionKey = "md_external_visit_counted_v2";

  const show = value => {
    const count = Number(value);
    if (Number.isFinite(count) && count >= 0) {
      output.textContent = Math.floor(count).toLocaleString("en-US");
    }
  };

  async function updateCounter() {
    const alreadyCounted = sessionStorage.getItem(sessionKey) === "1";
    const url = alreadyCounted ? endpoint + "?readOnly=true" : endpoint;
    const response = await fetch(url, { method: "GET", cache: "no-store" });
    if (!response.ok) throw new Error("External counter returned " + response.status);
    const data = await response.json();
    if (data && Number.isFinite(Number(data.value))) {
      show(data.value);
      if (!alreadyCounted) sessionStorage.setItem(sessionKey, "1");
      return;
    }
    throw new Error("Unexpected external counter response");
  }

  updateCounter().catch(error => {
    console.warn("[MD] External visitor counter unavailable:", error);
    output.textContent = "—";
  });
})();
