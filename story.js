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
    const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#f2eadf');bg.addColorStop(.52,'#e6dccd');bg.addColorStop(1,'#d6c9b7');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(780,420,20,780,420,900);glow.addColorStop(0,'#fff8e9a8');glow.addColorStop(1,'#fff8e900');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    // Architectural timber fins
    for(let i=0;i<13;i++){const x=24+i*19;ctx.fillStyle=i%3===0?'#6b5140':'#98775a';ctx.globalAlpha=.55;ctx.fillRect(x,0,5,H);ctx.globalAlpha=1;ctx.fillStyle='#fff4df';ctx.globalAlpha=.24;ctx.fillRect(x+5,0,2,H);ctx.globalAlpha=1;}
    // Stone side panel
    ctx.fillStyle='#c8b9a5';ctx.globalAlpha=.34;ctx.fillRect(875,0,205,H);ctx.globalAlpha=1;
    for(let i=0;i<7;i++){ctx.strokeStyle='#fff8eb';ctx.globalAlpha=.18;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(890+i*28,0);ctx.lineTo(910+i*28,H);ctx.stroke();}ctx.globalAlpha=1;
    // Brand
    ctx.textAlign='center';ctx.fillStyle='#382a20';ctx.font='300 164px Manrope, sans-serif';ctx.fillText('MD',540,205);
    ctx.fillStyle='#493a2d';ctx.font='500 42px Manrope, sans-serif';ctx.letterSpacing='14px';ctx.fillText('MD STUDIO',540,270);
    ctx.fillStyle='#8d795f';ctx.font='400 22px Manrope, sans-serif';ctx.letterSpacing='8px';ctx.fillText('INTERIOR DESIGN',540,315);
    ctx.strokeStyle='#b69a70';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(290,345);ctx.lineTo(790,345);ctx.stroke();
    // Photo arch
    const px=150,py=395,pw=780,ph=1010;
    ctx.save();roundedRect(px,py,pw,ph,210);ctx.clip();
    ctx.fillStyle='#c7b8a7';ctx.fillRect(px,py,pw,ph);
    if(photo){drawCover(photo,px,py,pw,ph);const shade=ctx.createLinearGradient(0,py+ph*.55,0,py+ph);shade.addColorStop(0,'#2b211000');shade.addColorStop(1,'#2b211044');ctx.fillStyle=shade;ctx.fillRect(px,py,pw,ph);}
    else{
      const pgrad=ctx.createLinearGradient(px,py,px+pw,py+ph);pgrad.addColorStop(0,'#d5cabb');pgrad.addColorStop(1,'#bcae9d');ctx.fillStyle=pgrad;ctx.fillRect(px,py,pw,ph);
      ctx.strokeStyle='#f6efe5';ctx.lineWidth=3;ctx.setLineDash([13,13]);roundedRect(px+38,py+38,pw-76,ph-76,170);ctx.stroke();ctx.setLineDash([]);
    }
    ctx.restore();
    // Arch outline and light
    ctx.strokeStyle='#f8efdf';ctx.lineWidth=13;roundedRect(px,py,pw,ph,210);ctx.stroke();
    ctx.strokeStyle='#b69a70';ctx.lineWidth=3;roundedRect(px+17,py+17,pw-34,ph-34,195);ctx.stroke();
    // lower stone shelf
    ctx.fillStyle='#cbbba6';ctx.fillRect(0,1415,W,18);ctx.fillStyle='#f5eee3';ctx.fillRect(0,1415,W,5);
    // Olive arrangement at lower left
    ctx.fillStyle='#b7a58e';roundedRect(70,1310,120,160,26);ctx.fill();
    for(let i=0;i<7;i++){const a=-1.1+i*.34;drawLeaf(130+Math.cos(a)*62,1300-Math.sin(a)*105,a-.35,.9+(i%2)*.15);}
    // Discount plaque
    ctx.save();ctx.translate(725,1475);ctx.rotate(-.045);
    ctx.shadowColor='#58432c35';ctx.shadowBlur=28;ctx.shadowOffsetY=14;
    ctx.fillStyle='#3a2c22';roundedRect(-260,-108,520,220,38);ctx.fill();ctx.shadowColor='transparent';
    ctx.strokeStyle='#c2a578';ctx.lineWidth=4;roundedRect(-248,-96,496,196,30);ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#dfc69e';ctx.font='500 43px Alexandria, sans-serif';ctx.fillText('احصل على خصم',0,-28);
    ctx.fillStyle='#f0dfc0';ctx.font='600 112px Manrope, sans-serif';ctx.fillText('10%',0,83);
    ctx.restore();
    // Bottom signature
    ctx.textAlign='center';ctx.fillStyle='#49392c';ctx.font='500 39px Manrope, sans-serif';ctx.fillText('@diwdecor',540,1740);
    ctx.strokeStyle='#b69a70';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(260,1725);ctx.lineTo(390,1725);ctx.moveTo(690,1725);ctx.lineTo(820,1725);ctx.stroke();
    ctx.fillStyle='#887762';ctx.font='400 22px Manrope, sans-serif';ctx.letterSpacing='5px';ctx.fillText('DESIGN · DETAIL · DELIVERY',540,1800);
    ctx.fillStyle='#9b8b76';ctx.font='400 18px Manrope, sans-serif';ctx.fillText('MOHAMMAD AL-BAAJ  /  IRAQ',540,1850);
  }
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