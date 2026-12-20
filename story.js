(() => {
  const canvas = document.getElementById('storyCanvas');
  const ctx = canvas.getContext('2d');
  const input = document.getElementById('photoInput');
  const share = document.getElementById('shareStory');
  const download = document.getElementById('saveStory');
  const reset = document.getElementById('resetPhoto');
  const hint = document.getElementById('previewHint');
  const feedback = document.getElementById('feedback');
  const W = 1080, H = 1920;
  let photo = null, objectUrl = null, preparedFile = null;
  const embedded = new URLSearchParams(location.search).has('embed');
  const closeButton = document.getElementById('closeStory');

  if (closeButton) closeButton.addEventListener('click', () => {
    if (embedded) parent.postMessage('md-story-close', location.origin);
    else location.href = 'index.html';
  });

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawCover(img) {
    const scale = Math.max(W / img.width, H / img.height);
    const sw = W / scale, sh = H / scale;
    const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  }

  function goldText(text, x, y, size, align = 'center', weight = 600) {
    ctx.textAlign = align;
    ctx.font = weight + ' ' + size + 'px Alexandria, sans-serif';
    const g = ctx.createLinearGradient(x - 180, y - size, x + 180, y);
    g.addColorStop(0, '#b88d4d'); g.addColorStop(.48, '#fff0c4'); g.addColorStop(1, '#bd9557');
    ctx.fillStyle = g;
    ctx.fillText(text, x, y);
  }

  function drawPill(x, y, w, h, text) {
    ctx.save();
    ctx.shadowColor = '#e2bd78'; ctx.shadowBlur = 18;
    ctx.strokeStyle = '#d8b675'; ctx.lineWidth = 3;
    roundedRect(x, y, w, h, h / 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff8e9'; ctx.font = '600 42px Manrope, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(text, x + w / 2, y + h / 2 + 15);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    if (photo) {
      drawCover(photo);
    } else {
      const base = ctx.createLinearGradient(0, 0, W, H);
      base.addColorStop(0, '#443321'); base.addColorStop(.55, '#201a14'); base.addColorStop(1, '#0b0a09');
      ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    }

    // Cinematic shading preserves the uploaded portrait while keeping the offer readable.
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, '#080706b8');
    shade.addColorStop(.22, '#08070618');
    shade.addColorStop(.48, '#08070610');
    shade.addColorStop(.67, '#08070666');
    shade.addColorStop(1, '#080706f2');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);

    const side = ctx.createLinearGradient(0, 0, W, 0);
    side.addColorStop(0, '#09080770'); side.addColorStop(.18, '#09080700');
    side.addColorStop(.82, '#09080700'); side.addColorStop(1, '#09080770');
    ctx.fillStyle = side; ctx.fillRect(0, 0, W, H);

    // Fine double gold frame.
    ctx.save();
    ctx.strokeStyle = '#d7b477'; ctx.lineWidth = 3;
    roundedRect(25, 28, W - 50, H - 56, 92); ctx.stroke();
    ctx.strokeStyle = '#d7b47766'; ctx.lineWidth = 1.5;
    roundedRect(39, 42, W - 78, H - 84, 82); ctx.stroke();
    ctx.restore();

    // MD signature at the upper-right.
    ctx.textAlign = 'right';
    ctx.shadowColor = '#d9b777'; ctx.shadowBlur = 20;
    ctx.fillStyle = '#e2bd7b'; ctx.font = '500 132px Manrope, sans-serif';
    ctx.fillText('MD', 1000, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f2dfb9'; ctx.font = '500  thirtypx Manrope, sans-serif';
    ctx.font = '500 31px Manrope, sans-serif';
    ctx.fillText('M D   S T U D I O', 1000, 218);
    ctx.fillStyle = '#cdbb9c'; ctx.font = '400 17px Manrope, sans-serif';
    ctx.fillText('MOHAMMAD AL-BAAJ', 1000, 252);

    // Instagram callout.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f0d39b'; ctx.font = '600 29px Alexandria, sans-serif';
    ctx.fillText('أشر إلى حسابنا', 985, 420);
    drawPill(690, 462, 300, 72, '@diwdecor');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5c17e'; ctx.font = '500 42px Manrope, sans-serif';
    ctx.fillText('◎', 958, 513);

    // Offer copy and discount panel.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f6ead2'; ctx.font = '600 54px Alexandria, sans-serif';
    ctx.fillText('شاركت هذه القصة', 540, 1160);
    ctx.fillText('للحصول على', 540, 1230);

    ctx.save();
    ctx.shadowColor = '#d7b477'; ctx.shadowBlur = 26;
    ctx.strokeStyle = '#d4b071'; ctx.lineWidth = 3;
    roundedRect(185, 1280, 710, 205, 38); ctx.stroke();
    ctx.restore();
    goldText('10%', 620, 1430, 150, 'center', 700);
    goldText('خصم', 355, 1410, 65, 'center', 600);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4e7cf'; ctx.font = '500 34px Alexandria, sans-serif';
    ctx.fillText('على أي من خدماتنا في التصميم والتنفيذ', 540, 1555);
    ctx.fillText('الداخلي والخارجي وأعمال MDF', 540, 1610);

    // Website action.
    ctx.save();
    ctx.shadowColor = '#d7b477'; ctx.shadowBlur = 24;
    ctx.strokeStyle = '#d7b477'; ctx.lineWidth = 3;
    roundedRect(190, 1690, 700, 112, 56); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff4df'; ctx.font = '600 49px Manrope, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('Iraqdecor.com', 540, 1762);
    ctx.fillStyle = '#e3c17f'; ctx.font = '400 34px Manrope, sans-serif';
    ctx.fillText('↗', 815, 1760);

    ctx.fillStyle = '#d9c49e'; ctx.font = '400 19px Manrope, sans-serif';
    ctx.fillText('DESIGN · DETAIL · DELIVERY', 540, 1850);
  }

  function prepare() {
    canvas.toBlob(blob => {
      if (!blob) {
        feedback.textContent = 'تعذر تجهيز الصورة. جرّب صورة أخرى.';
        return;
      }
      preparedFile = new File([blob], 'MD-Studio-Story.png', { type: 'image/png' });
      share.disabled = false;
      download.disabled = false;
      feedback.textContent = 'قصتك جاهزة — احفظها أو شاركها على إنستغرام.';
    }, 'image/png');
  }

  const previewUpload = document.getElementById('previewUpload');
  if (previewUpload) previewUpload.addEventListener('click', event => {
    event.stopPropagation(); input.click();
  });
  if (hint) hint.addEventListener('click', () => input.click());

  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      feedback.textContent = 'يرجى اختيار ملف صورة صالح.';
      return;
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      photo = img;
      document.body.classList.add('has-photo');
      if (hint) hint.classList.add('hidden');
      reset.disabled = false;
      share.disabled = true; download.disabled = true; preparedFile = null;
      render(); prepare();
    };
    img.onerror = () => { feedback.textContent = 'تعذر فتح الصورة. جرّب صورة أخرى.'; };
    img.src = objectUrl;
  });

  reset.addEventListener('click', () => {
    photo = null; preparedFile = null; input.value = '';
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    document.body.classList.remove('has-photo');
    if (hint) hint.classList.remove('hidden');
    render();
    share.disabled = true; download.disabled = true; reset.disabled = true;
    feedback.textContent = 'اختر صورة أخرى لتصميم قصتك.';
  });

  function downloadStory() {
    if (!preparedFile) return;
    const url = URL.createObjectURL(preparedFile);
    const a = document.createElement('a');
    a.href = url; a.download = 'MD-Studio-Story.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  share.addEventListener('click', async () => {
    if (!preparedFile) return;
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [preparedFile] })) {
      try {
        await navigator.share({ files: [preparedFile], title: 'MD Studio Story', text: 'قصتي مع MD Studio' });
        feedback.textContent = 'إذا ظهر Instagram في قائمة المشاركة، اختره لإكمال نشر القصة.';
      } catch (err) {
        if (err.name !== 'AbortError') feedback.textContent = 'لم تكتمل المشاركة. يمكنك حفظ الصورة ثم رفعها إلى إنستغرام.';
      }
    } else {
      downloadStory();
      feedback.textContent = 'تم تجهيز الصورة. افتح إنستغرام وارفعها إلى قصتك.';
    }
  });
  download.addEventListener('click', downloadStory);

  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
})();