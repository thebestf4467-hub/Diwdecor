(() => {
  const canvas = document.getElementById('storyCanvas');
  const ctx = canvas.getContext('2d');
  const input = document.getElementById('photoInput');
  const save = document.getElementById('shareStory');
  const download = document.getElementById('saveStory');
  const reset = document.getElementById('resetPhoto');
  const hint = document.getElementById('previewHint');
  const feedback = document.getElementById('feedback');
  let photo = null;
  let objectUrl = null;
  let preparedFile = null;
  const W = 1080, H = 1920;
  const embedded = new URLSearchParams(location.search).has('embed');
  const closeButton = document.getElementById('closeStory');
  if (closeButton) closeButton.addEventListener('click', () => { if (embedded) parent.postMessage('md-story-close', '*'); else location.href='index.html'; });

  function roundedRect(x,y,w,h,r){
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
  }
  function drawCover(img,x,y,w,h){
    const scale=Math.max(w/img.width,h/img.height);
    const sw=w/scale, sh=h/scale;
    const sx=(img.width-sw)/2, sy=(img.height-sh)/2;
    ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
  }
  function drawLeaf(x,y,angle,scale){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
    ctx.fillStyle='#7f866d';
    ctx.beginPath();ctx.ellipse(0,0,17,43,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d8d0bb';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,34);ctx.lineTo(0,-34);ctx.stroke();
    ctx.restore();
  }
  function render(){
    ctx.clearRect(0,0,W,H);
    // Quiet editorial layout: warm paper, a generous photo window and a clear offer.
    const bg=ctx.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,'#242019');bg.addColorStop(.58,'#171512');bg.addColorStop(1,'#100f0d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#c8a66a';ctx.fillRect(0,0,W,12);
    ctx.textAlign='center';
    ctx.fillStyle='#eee9df';ctx.font='500 132px Manrope, sans-serif';ctx.fillText('MD',540,190);
    ctx.fillStyle='#c8a66a';ctx.font='500 30px Manrope, sans-serif';ctx.letterSpacing='12px';ctx.fillText('MD STUDIO',540,248);
    ctx.fillStyle='#bdb6a9';ctx.font='400 20px Manrope, sans-serif';ctx.letterSpacing='7px';ctx.fillText('YOUR SPACE · YOUR STORY',540,310);
    ctx.strokeStyle='#c8a66a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(170,355);ctx.lineTo(910,355);ctx.stroke();

    // Large, simple photo frame.
    const px=105,py=405,pw=870,ph=1010;
    ctx.save();roundedRect(px,py,pw,ph,28);ctx.clip();
    ctx.fillStyle='#242019';ctx.fillRect(px,py,pw,ph);
    if(photo){drawCover(photo,px,py,pw,ph);const shade=ctx.createLinearGradient(0,py+ph*.65,0,py+ph);shade.addColorStop(0,'#241b1400');shade.addColorStop(1,'#241b1430');ctx.fillStyle=shade;ctx.fillRect(px,py,pw,ph);}
    else{
      const g=ctx.createLinearGradient(px,py,px+pw,py+ph);g.addColorStop(0,'#30291f');g.addColorStop(1,'#171512');ctx.fillStyle=g;ctx.fillRect(px,py,pw,ph);
    }
    ctx.restore();
    ctx.strokeStyle='#c8a66a';ctx.lineWidth=8;roundedRect(px,py,pw,ph,28);ctx.stroke();

    // Distinct discount strip, never covering the photo.
    ctx.fillStyle='#c8a66a';roundedRect(105,1470,870,190,18);ctx.fill();
    ctx.fillStyle='#171512';ctx.font='500 42px Alexandria, sans-serif';ctx.fillText('احصل على خصم',540,1535);
    ctx.fillStyle='#171512';ctx.font='600 112px Manrope, sans-serif';ctx.fillText('10%',540,1635);

    ctx.fillStyle='#eee9df';ctx.font='500 36px Manrope, sans-serif';ctx.letterSpacing='5px';ctx.fillText('@diwdecor',540,1750);
    ctx.strokeStyle='#b69a70';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(260,1785);ctx.lineTo(820,1785);ctx.stroke();
    ctx.fillStyle='#c8a66a';ctx.font='400 21px Manrope, sans-serif';ctx.letterSpacing='4px';ctx.fillText('DESIGN · DETAIL · DELIVERY',540,1840);
    ctx.fillStyle='#aaa092';ctx.font='400 17px Manrope, sans-serif';ctx.letterSpacing='2px';ctx.fillText('MOHAMMAD AL-BAAJ  /  IRAQ',540,1880);
  }
  const previewUpload=document.getElementById('previewUpload');
  if(previewUpload) previewUpload.addEventListener('click',()=>input.click());
  hint.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    const file=input.files&&input.files[0];if(!file)return;
    if(!file.type.startsWith('image/')){feedback.textContent='يرجى اختيار ملف صورة صالح.';return;}
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{photo=img;render();hint.classList.add('hidden');reset.disabled=false;document.body.classList.add('has-photo');feedback.textContent='صورتك جاهزة. اضغط «انشر على إنستغرام».';canvas.toBlob(blob=>{if(!blob){feedback.textContent='تعذر تجهيز الصورة. جرّب صورة أخرى.';return;}preparedFile=new File([blob],'MD-Studio-Story.png',{type:'image/png'});save.disabled=false;download.disabled=false;},'image/png');};
    img.onerror=()=>{feedback.textContent='تعذر فتح الصورة. جرّب صورة أخرى.';};
    img.src=objectUrl;
  });
  reset.addEventListener('click',()=>{photo=null;preparedFile=null;document.body.classList.remove('has-photo');input.value='';if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;render();hint.classList.remove('hidden');save.disabled=true;download.disabled=true;reset.disabled=true;feedback.textContent='تمت إزالة الصورة.';});
  save.addEventListener('click',async()=>{
    if(!preparedFile)return;
    if(navigator.canShare&&navigator.canShare({files:[preparedFile]})&&navigator.share){
      try{
        await navigator.share({files:[preparedFile],title:'MD Studio Story',text:'قصتي مع MD Studio'});
        feedback.textContent='إذا ظهر Instagram في قائمة المشاركة، اختره ثم أكمل نشر القصة.';
      }catch(err){
        if(err.name!=='AbortError')feedback.textContent='لم تكتمل المشاركة. يمكنك حفظ الصورة ثم رفعها إلى قصة إنستغرام.';
      }
    }else{
      downloadStory();
      feedback.textContent='تم حفظ الصورة. افتح إنستغرام واختر القصة لرفعها.';
    }
  });
  function downloadStory(){
    if(!preparedFile)return;
    const url=URL.createObjectURL(preparedFile);
    const a=document.createElement('a');a.href=url;a.download='MD-Studio-Story.png';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  download.addEventListener('click',downloadStory);
  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
})();