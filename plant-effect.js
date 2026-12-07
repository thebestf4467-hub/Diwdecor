/* MD Studio — Natural Botanical Motion
   Keep the main branch fixed. Only the fine upper foliage moves slowly.
   Place plant-branch.png in /assets/ and this file in the repository root.
*/
(() => {
  "use strict";
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.querySelector('.md-botanical-scene')) return;

  const css = document.createElement('style');
  css.textContent = `
    .md-botanical-scene{
      position:fixed; z-index:6; pointer-events:none;
      left:clamp(-118px,-7vw,-34px); top:48%;
      width:clamp(285px,43vw,510px); height:min(94vh,980px);
      transform:translateY(-50%); overflow:visible;
      opacity:.96; isolation:isolate;
    }
    .md-botanical-scene img{
      position:absolute; inset:0; width:100%; height:100%;
      object-fit:contain; object-position:left center;
      user-select:none; -webkit-user-drag:none;
    }
    .md-botanical-base{
      filter:drop-shadow(9px 16px 13px rgba(28,22,13,.22))
             drop-shadow(2px 3px 3px rgba(30,24,16,.16));
    }
    .md-botanical-canopy{
      clip-path:polygon(0 0,100% 0,100% 49%,0 49%);
      transform-origin:24% 47%;
      filter:drop-shadow(8px 12px 9px rgba(24,20,13,.20));
      will-change:transform;
    }
    .md-botanical-cast-shadow{
      position:fixed; z-index:5; pointer-events:none; inset:0;
      opacity:.16; mix-blend-mode:multiply;
      background:linear-gradient(108deg,rgba(38,31,20,.22),transparent 27% 100%);
      -webkit-mask-image:linear-gradient(90deg,#000 0%,rgba(0,0,0,.55) 18%,transparent 46%);
      mask-image:linear-gradient(90deg,#000 0%,rgba(0,0,0,.55) 18%,transparent 46%);
    }
    @media(max-width:700px){
      .md-botanical-scene{left:-112px;width:clamp(300px,61vw,410px);height:88vh;top:49%;opacity:.9}
      .md-botanical-cast-shadow{opacity:.12}
    }
    @media(max-width:380px){.md-botanical-scene{left:-128px;width:330px;opacity:.86}}
  `;
  document.head.appendChild(css);

  const shadow = document.createElement('div');
  shadow.className = 'md-botanical-cast-shadow';
  shadow.setAttribute('aria-hidden','true');
  const scene = document.createElement('div');
  scene.className = 'md-botanical-scene';
  scene.setAttribute('aria-hidden','true');
  const source = '/assets/plant-branch.png';
  scene.innerHTML = `<img class="md-botanical-base" src="${source}" alt=""/><img class="md-botanical-canopy" src="${source}" alt=""/>`;
  document.body.append(shadow,scene);

  const canopy = scene.querySelector('.md-botanical-canopy');
  let scrollImpulse = 0;
  let lastY = window.scrollY;
  let lastTime = performance.now();
  let raf = 0;
  let current = 0;

  function onScroll(){
    const now = performance.now();
    const dt = Math.max(16,now-lastTime);
    const speed = (window.scrollY-lastY)/dt;
    scrollImpulse = Math.max(-.55,Math.min(.55,speed*.22));
    lastY = window.scrollY; lastTime = now;
    if(!raf) raf = requestAnimationFrame(tick);
  }
  function tick(now){
    // Extremely restrained slow-motion leaf sway; the trunk and main branch stay still.
    const breeze = Math.sin(now/1850)*.34 + Math.sin(now/3100)*.16;
    const wanted = breeze + scrollImpulse;
    current += (wanted-current)*.025;
    canopy.style.transform = `rotate(${current.toFixed(3)}deg) translate3d(0,0,0)`;
    scrollImpulse *= .965;
    if(Math.abs(scrollImpulse)>.008 || Math.abs(current-breeze)>.012){
      raf = requestAnimationFrame(tick);
    } else {
      canopy.style.transform = `rotate(${breeze.toFixed(3)}deg)`;
      raf = 0;
    }
  }
  // Gentle continuous breeze, independent of scrolling.
  function breezeLoop(now){
    if(!document.hidden){
      const breeze = Math.sin(now/1850)*.34 + Math.sin(now/3100)*.16;
      current += (breeze + scrollImpulse-current)*.018;
      canopy.style.transform = `rotate(${current.toFixed(3)}deg)`;
    }
    requestAnimationFrame(breezeLoop);
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  requestAnimationFrame(breezeLoop);
})();
