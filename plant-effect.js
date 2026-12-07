/* MD Studio — Botanical Scroll Motion
   Add this file as plant-effect.js in the repository root.
   Then add before </body> in index.html:
   <script src="plant-effect.js" defer></script>
*/
(() => {
  "use strict";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const style = document.createElement("style");
  style.textContent = `
    .md-botanical {
      position: fixed;
      z-index: 8;
      left: clamp(-42px, -1.8vw, -12px);
      top: 50%;
      width: clamp(150px, 22vw, 310px);
      height: min(76vh, 760px);
      transform: translateY(-50%);
      pointer-events: none;
      opacity: .82;
      overflow: visible;
      filter: drop-shadow(0 18px 24px rgba(0,0,0,.18));
      transition: opacity .35s ease;
    }
    .md-botanical svg { width:100%; height:100%; overflow:visible; }
    .md-botanical .stem {
      fill:none; stroke:#b99b68; stroke-width:2.1;
      stroke-linecap:round; opacity:.88;
    }
    .md-botanical .leaf {
      fill:url(#mdLeaf); stroke:rgba(199,174,126,.62);
      stroke-width:1; transform-box:fill-box; transform-origin:0% 50%;
    }
    .md-botanical .leaf:nth-of-type(odd) { transform-origin:100% 50%; }
    .md-botanical-shadow {
      position:fixed; z-index:7; inset:-12%;
      pointer-events:none; opacity:.13;
      background:
        radial-gradient(ellipse at 5% 48%, rgba(0,0,0,.44), transparent 33%),
        linear-gradient(108deg, transparent 0 8%, rgba(0,0,0,.12) 10%, transparent 25%);
      mix-blend-mode:multiply;
      transform:translate3d(0,0,0) skewX(-5deg);
      filter:blur(13px);
    }
    @media (max-width: 700px) {
      .md-botanical { left:-48px; width:clamp(132px, 31vw, 190px); height:62vh; opacity:.66; }
      .md-botanical-shadow { opacity:.09; }
    }
    @media (max-width: 380px) {
      .md-botanical { opacity:.48; }
    }
  `;
  document.head.appendChild(style);

  const shadow = document.createElement("div");
  shadow.className = "md-botanical-shadow";
  shadow.setAttribute("aria-hidden", "true");

  const plant = document.createElement("div");
  plant.className = "md-botanical";
  plant.setAttribute("aria-hidden", "true");
  plant.innerHTML = `
    <svg viewBox="0 0 260 720" role="presentation">
      <defs>
        <linearGradient id="mdLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#c9b487" stop-opacity=".82"/>
          <stop offset=".55" stop-color="#78806a" stop-opacity=".76"/>
          <stop offset="1" stop-color="#34483c" stop-opacity=".84"/>
        </linearGradient>
      </defs>
      <g class="plant-motion">
        <path class="stem" d="M28 710 C76 610 42 530 98 430 S112 230 176 20"/>
        <path class="stem" d="M91 448 C55 388 39 344 18 290 M100 390 C145 350 175 320 224 298 M119 300 C78 254 66 218 57 174 M139 224 C177 190 204 166 238 150 M157 145 C126 112 113 78 108 42"/>
        <path class="leaf" d="M19 290 C-2 240 4 196 57 174 C54 225 42 266 19 290Z"/>
        <path class="leaf" d="M224 298 C246 248 241 216 194 211 C197 251 207 279 224 298Z"/>
        <path class="leaf" d="M57 174 C28 126 38 91 108 42 C101 103 83 146 57 174Z"/>
        <path class="leaf" d="M238 150 C262 104 250 72 202 65 C206 105 218 132 238 150Z"/>
        <path class="leaf" d="M108 430 C75 388 78 354 133 329 C130 371 121 405 108 430Z"/>
        <path class="leaf" d="M176 20 C211 -9 242 0 251 42 C217 43 193 34 176 20Z"/>
        <path class="leaf" d="M18 290 C-7 282 -15 253 0 226 C20 246 25 269 18 290Z"/>
        <path class="leaf" d="M194 211 C209 169 239 157 260 180 C241 204 219 215 194 211Z"/>
      </g>
    </svg>`;
  document.body.append(shadow, plant);

  const motion = plant.querySelector(".plant-motion");
  const leaves = [...plant.querySelectorAll(".leaf")];
  let lastY = window.scrollY;
  let lastTime = performance.now();
  let velocity = 0;
  let target = 0;
  let angle = 0;
  let raf = 0;

  function measureScroll() {
    const now = performance.now();
    const y = window.scrollY;
    const dt = Math.max(16, now - lastTime);
    const raw = (y - lastY) / dt;
    velocity = Math.max(-2.8, Math.min(2.8, raw));
    target = Math.max(-13, Math.min(13, velocity * 7));
    lastY = y;
    lastTime = now;
    if (!raf) raf = requestAnimationFrame(animate);
  }

  function animate() {
    angle += (target - angle) * .16;
    const sway = Math.sin(performance.now() / 520) * .7;
    motion.style.transform = `rotate(${angle + sway}deg)`;
    leaves.forEach((leaf, i) => {
      const phase = Math.sin(performance.now() / 390 + i * .8);
      leaf.style.transform = `rotate(${phase * Math.min(5, Math.abs(velocity) * 3)}deg)`;
    });
    shadow.style.transform =
      `translate3d(${angle * 1.15}px, ${angle * -.35}px, 0) skewX(${-5 + angle * .22}deg)`;
    target *= .91;
    if (Math.abs(target) < .08 && Math.abs(angle) < .12) {
      angle = 0;
      motion.style.transform = "rotate(0deg)";
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(animate);
  }

  window.addEventListener("scroll", measureScroll, { passive:true });
  window.addEventListener("pagehide", () => {
    window.removeEventListener("scroll", measureScroll);
    if (raf) cancelAnimationFrame(raf);
  }, { once:true });
})();
