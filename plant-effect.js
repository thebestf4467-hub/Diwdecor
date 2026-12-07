/* MD Studio — Photographic Botanical Scroll Motion */
(() => {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const css = document.createElement("style");
  css.textContent = `
    .md-botanical {
      position:fixed; z-index:8; pointer-events:none;
      left:clamp(-55px,-2vw,-18px); top:50%;
      width:clamp(190px,30vw,390px); height:min(88vh,900px);
      transform:translate3d(0,-50%,0); transform-origin:22% 78%;
      opacity:.94; overflow:visible;
      filter:drop-shadow(13px 20px 19px rgba(0,0,0,.20));
      will-change:transform;
    }
    .md-botanical img {
      position:absolute; inset:0; width:100%; height:100%;
      object-fit:contain; object-position:left center;
    }
    .md-botanical .plant-sharp { z-index:2; }
    .md-botanical .plant-soft {
      z-index:3; filter:blur(7px);
      clip-path:inset(70% 0 0 0);
      opacity:.72; transform:translate(13px,9px) scale(1.025);
      -webkit-mask-image:linear-gradient(to bottom,transparent 65%,#000 82%);
      mask-image:linear-gradient(to bottom,transparent 65%,#000 82%);
    }
    .md-botanical-shadow {
      position:fixed; z-index:7; pointer-events:none;
      left:-8%; top:0; width:60vw; height:100vh;
      opacity:.15; filter:blur(19px);
      background:radial-gradient(ellipse at 12% 52%,rgba(25,20,13,.55),transparent 67%);
      mix-blend-mode:multiply; transform:translate3d(0,0,0);
      will-change:transform;
    }
    @media(max-width:700px) {
      .md-botanical { left:-65px; width:clamp(185px,43vw,270px); height:75vh; opacity:.88; }
      .md-botanical .plant-soft { filter:blur(9px); clip-path:inset(68% 0 0 0); }
      .md-botanical-shadow { width:75vw; opacity:.12; }
    }
    @media(max-width:380px) { .md-botanical { opacity:.78; } }
  `;
  document.head.appendChild(css);

  const shadow=document.createElement("div");
  shadow.className="md-botanical-shadow";
  shadow.setAttribute("aria-hidden","true");

  const plant=document.createElement("div");
  plant.className="md-botanical";
  plant.setAttribute("aria-hidden","true");
  const src="assets/plant-branch.png";
  plant.innerHTML='<img class="plant-sharp" alt=""><img class="plant-soft" alt="">';
  plant.querySelectorAll("img").forEach(img=>{ img.src=src; img.draggable=false; });
  document.body.append(shadow,plant);

  let lastY=window.scrollY, lastTime=performance.now();
  let velocity=0, target=0, angle=0, raf=0;
  function onScroll(){
    const now=performance.now(), y=window.scrollY;
    const dt=Math.max(16,now-lastTime);
    velocity=Math.max(-2.8,Math.min(2.8,(y-lastY)/dt));
    target=Math.max(-11,Math.min(11,velocity*6.5));
    lastY=y; lastTime=now;
    if(!raf) raf=requestAnimationFrame(frame);
  }
  function frame(){
    angle+=(target-angle)*.15;
    const breeze=Math.sin(performance.now()/760)*.45;
    plant.style.transform=`translate3d(${angle*.55}px,-50%,0) rotate(${angle+breeze}deg)`;
    shadow.style.transform=`translate3d(${angle*1.8}px,${angle*-.45}px,0)`;
    target*=.90;
    if(Math.abs(target)<.07 && Math.abs(angle)<.12){
      angle=0; plant.style.transform="translate3d(0,-50%,0)";
      raf=0; return;
    }
    raf=requestAnimationFrame(frame);
  }
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("pagehide",()=>{
    window.removeEventListener("scroll",onScroll);
    if(raf) cancelAnimationFrame(raf);
  },{once:true});
})();
