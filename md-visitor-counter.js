(() => {
  "use strict";
  const DB = "https://diwd-a7709-default-rtdb.firebaseio.com";
  const PATH = "/md_site_stats/total_visits.json";
  const output = document.getElementById("mdVisitorCount");
  if (!output) return;

  const show = value => {
    const count = Number(value);
    if (Number.isFinite(count) && count >= 0) output.textContent = Math.floor(count).toLocaleString("en-US");
  };

  async function readCount() {
    const response = await fetch(DB + PATH, {
      method: "GET",
      headers: { "X-Firebase-ETag": "true" },
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Counter read denied: " + response.status);
    const etag = response.headers.get("ETag");
    const value = await response.json();
    return { etag, value: Number(value) || 0 };
  }

  async function incrementOnce() {
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await readCount();
      const response = await fetch(DB + PATH, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "if-match": current.etag || "null"
        },
        body: JSON.stringify(current.value + 1)
      });
      if (response.status === 412) continue;
      if (!response.ok) throw new Error("Counter update denied: " + response.status);
      show(await response.json());
      return;
    }
    throw new Error("Counter update contention");
  }

  (async () => {
    try {
      const seen = sessionStorage.getItem("md_site_visit_counted_v1") === "1";
      if (seen) {
        const current = await readCount();
        show(current.value);
        return;
      }
      await incrementOnce();
      sessionStorage.setItem("md_site_visit_counted_v1", "1");
    } catch (error) {
      console.warn("[MD] Visitor counter unavailable. Check Firebase RTDB rules for /md_site_stats:", error);
      output.textContent = "—";
    }
  })();
})();