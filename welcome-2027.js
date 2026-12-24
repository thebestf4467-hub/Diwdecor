(()=>{"use strict";
const root=document.getElementById("mdWelcomeIntro");
if(!root)return;
const steps=[...root.querySelectorAll(".md-ny-step")];
const progress=[...root.querySelectorAll(".md-ny-progress span")];
const skip=document.getElementById("mdNYSkip");
const enter=document.getElementById("mdNYEnter");
let current=0,closed=false;
const close=()=>{if(closed)return;closed=true;root.classList.add("is-leaving");document.body.classList.remove("md-ny-lock");try{sessionStorage.setItem("md_ny_2027_seen","1")}catch(e){};window.setTimeout(()=>root.remove(),900)};
const show=n=>{current=Math.max(0,Math.min(2,n));steps.forEach((el,i)=>{const active=i===current;el.classList.toggle("is-active",active);el.setAttribute("aria-hidden",String(!active))});progress.forEach((el,i)=>el.classList.toggle("is-active",i<=current))};
root.querySelectorAll("[data-next]").forEach(btn=>btn.addEventListener("click",()=>show(current+1)));
skip.addEventListener("click",close);enter.addEventListener("click",close);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!closed)close()});
let seen=false;try{seen=sessionStorage.getItem("md_ny_2027_seen")==="1"}catch(e){}
if(seen){root.remove();return}
document.body.classList.add("md-ny-lock");show(0);
})();