/* MD Studio — one fixed palm across every section; identical image on all screens */
(() => {
  'use strict';
  if (document.getElementById('md-global-palm')) return;

  const style = document.createElement('style');
  style.id = 'md-global-palm-style';
  style.textContent = `
    #md-global-palm{
      position:fixed;
      left:0;
      bottom:0;
      width:min(72vw,900px);
      height:82svh;
      max-height:900px;
      pointer-events:none;
      overflow:hidden;
      opacity:.78;
      isolation:isolate;
    }
    #md-global-palm img{
      position:absolute;
      left:0;
      bottom:0;
      height:100%;
      width:auto;
      max-width:none;
      object-fit:contain;
      object-position:left bottom;
      filter:drop-shadow(12px 14px 20px rgba(20,16,9,.16));
      transform:none;
      animation:none;
      user-select:none;
    }
    @media(max-width:900px){
      #md-global-palm{width:78vw;height:66svh;max-height:720px;opacity:.68}
    }
    @media(max-width:420px){
      #md-global-palm{width:82vw;height:58svh;opacity:.62}
    }
    @media(prefers-reduced-motion:reduce){
      #md-global-palm img{animation:none;transform:none}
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
