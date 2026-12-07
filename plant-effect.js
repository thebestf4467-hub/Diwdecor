/* MD Studio — fixed date palm across the entire website */
(() => {
  'use strict';
  if (document.getElementById('md-global-palm')) return;

  const style = document.createElement('style');
  style.id = 'md-global-palm-style';
  style.textContent = `
    #md-global-palm {
      position: fixed;
      z-index: 4;
      left: 0;
      bottom: 0;
      width: min(76vw, 760px);
      height: 100vh;
      height: 100svh;
      pointer-events: none;
      overflow: visible;
      opacity: .82;
      isolation: isolate;
      contain: layout style;
    }
    #md-global-palm img {
      position: absolute;
      left: 0;
      bottom: -2vh;
      width: 100%;
      height: 108%;
      object-fit: contain;
      object-position: left bottom;
      filter: drop-shadow(10px 12px 16px rgba(20,16,9,.18));
      transform-origin: 8% 88%;
      animation: mdPalmBreath 16s ease-in-out infinite;
      will-change: transform;
    }
    @keyframes mdPalmBreath {
      0%,100% { transform: rotate(0deg) translate3d(0,0,0); }
      50% { transform: rotate(.32deg) translate3d(2px,-1px,0); }
    }
    /* Keep the palm atmospheric and out of the way of reading. */
    @media (max-width: 700px) {
      #md-global-palm { width: 88vw; height: 94svh; opacity: .70; }
      #md-global-palm img { height: 106%; bottom: -1vh; }
    }
    @media (prefers-reduced-motion: reduce) {
      #md-global-palm img { animation: none; }
    }
  `;
  document.head.appendChild(style);

  const layer = document.createElement('div');
  layer.id = 'md-global-palm';
  layer.setAttribute('aria-hidden', 'true');
  const palm = document.createElement('img');
  palm.src = 'assets/palm-global.png';
  palm.alt = '';
  palm.decoding = 'async';
  palm.draggable = false;
  layer.appendChild(palm);
  document.body.appendChild(layer);
})();
