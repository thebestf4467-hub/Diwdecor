(() => {
  "use strict";
  const ADMIN_UID = "hY0dakUGV8gcmDkn0yB0qCYW9s93";
  const DB_URL = "https://diwd-a7709-default-rtdb.firebaseio.com";
  const PUSH_GATEWAY = "https://md-customer-codes.thebestf4467.workers.dev/";
  const VAPID_KEY = "BL_cQd7DRtYCBhmcCC3PQ6lYF0vIVQPy-aCFuBbwuEgZ6LRXFTtRSYvmMfGzrzOGWb6rsTnqBHOs36lJ6Mv39kY";
  let messaging = null, adminPushToken = "";
  const CONFIG = {
    apiKey: "AIzaSyB_Rj089s8Pwh5hrZjzAcki-gN7VL8JhB0",
    authDomain: "diwd-a7709.firebaseapp.com",
    databaseURL: DB_URL,
    projectId: "diwd-a7709",
    storageBucket: "diwd-a7709.firebasestorage.app",
    messagingSenderId: "190314181686",
    appId: "1:190314181686:web:97b7f8674522bdbb4d5497"
  };
  if (!firebase.apps.length) firebase.initializeApp(CONFIG);
  const auth = firebase.auth();
  const $ = id => document.getElementById(id);
  const loginView = $("loginView"), dashboardView = $("dashboardView");
  let works = [], selectedImage = "";

  function message(id, text, type="") {
    const el = $(id); el.textContent = text; el.className = "message " + type;
  }
  function showLogin(text="") {
    loginView.hidden = false; dashboardView.hidden = true;
    message("loginMessage", text, text ? "error" : "");
  }
  function showDashboard() { loginView.hidden = true; dashboardView.hidden = false; }

  async function requireAdmin(user) {
    if (!user || user.uid !== ADMIN_UID) {
      await auth.signOut();
      throw new Error("هذا الحساب غير مخوّل لإدارة الموقع.");
    }
    return user;
  }
  async function request(path, method="GET", body) {
    const user = await requireAdmin(auth.currentUser);
    const token = await user.getIdToken();
    const response = await fetch(DB_URL + path + ".json?auth=" + encodeURIComponent(token), {
      method,
      headers: body === undefined ? {} : {"Content-Type":"application/json"},
      body: body === undefined ? undefined : JSON.stringify(body),
      cache:"no-store"
    });
    if (!response.ok) throw new Error("Firebase رفض العملية (" + response.status + "). تأكد من نشر قواعد صلاحيات المدير.");
    return response.status === 204 ? null : response.json();
  }
  const categoryLabel = value => ({interior:"تصميم داخلي",exterior:"واجهات خارجية",wood:"MDF وأعمال خشبية"})[value] || "MD STUDIO";
  const imageSource = value => value || "";
  function render() {
    $("worksCount").textContent = String(works.length);
    const list = $("worksList"); list.replaceChildren();
    if (!works.length) { list.innerHTML = '<p class="empty">لا توجد مشاريع محفوظة.</p>'; return; }
    works.forEach(item => {
      const row = document.createElement("article"); row.className = "work-row";
      const img = document.createElement("img"); img.src = imageSource(item.image); img.alt = "";
      const info = document.createElement("div"); info.className = "work-info";
      const title = document.createElement("strong"); title.textContent = item.title || "مشروع بلا عنوان";
      const cat = document.createElement("small"); cat.textContent = categoryLabel(item.category);
      info.append(title,cat);
      const actions = document.createElement("div"); actions.className = "row-actions";
      const edit = document.createElement("button"); edit.type="button"; edit.textContent="تعديل";
      edit.addEventListener("click", () => editWork(item));
      const del = document.createElement("button"); del.type="button"; del.className="delete"; del.textContent="حذف";
      del.addEventListener("click", async () => {
        if (!window.confirm("تأكيد حذف المشروع: " + (item.title || "") + "؟")) return;
        try { await request("/md_latest_works/" + encodeURIComponent(item.id), "DELETE"); await loadWorks(); }
        catch(error) { window.alert(error.message); }
      });
      actions.append(edit,del); row.append(img,info,actions); list.append(row);
    });
  }
  async function loadWorks() {
    $("worksList").innerHTML = '<p class="empty">جاري تحميل المشاريع…</p>';
    const data = await request("/md_latest_works");
    works = data ? Object.entries(data).map(([id,value]) => ({...value,id})).sort((a,b)=>(a.sortOrder??999)-(b.sortOrder??999)) : [];
    render();
  }
  function resetForm() {
    $("workForm").reset(); $("workId").value=""; selectedImage="";
    $("preview").textContent="معاينة الصورة"; $("formHeading").textContent="إضافة مشروع";
    $("saveButton").textContent="حفظ المشروع"; message("formMessage","");
  }
  function editWork(item) {
    $("workId").value=item.id; $("title").value=item.title||"";
    $("category").value=item.category||"interior"; $("description").value=item.description||"";
    $("imageUrl").value=/^https?:/i.test(item.image||"")?item.image:"";
    selectedImage=/^data:/i.test(item.image||"")?item.image:"";
    $("preview").replaceChildren();
    if(item.image){const img=document.createElement("img");img.src=item.image;$("preview").append(img);} else $("preview").textContent="لا توجد صورة";
    $("formHeading").textContent="تعديل المشروع"; $("saveButton").textContent="حفظ التعديلات";
    window.scrollTo({top:0,behavior:"smooth"});
  }
  $("imageFile").addEventListener("change", event => {
    const file=event.target.files && event.target.files[0]; if(!file)return;
    if(file.size>8*1024*1024){message("formMessage","حجم الصورة كبير. اختر صورة أقل من 8MB.","error");event.target.value="";return;}
    const reader=new FileReader();
    reader.onload=()=>{const img=new Image();img.onload=()=>{
      const scale=Math.min(1,1400/img.width),canvas=document.createElement("canvas");
      canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      selectedImage=canvas.toDataURL("image/jpeg",.78);
      $("preview").innerHTML="";const preview=document.createElement("img");preview.src=selectedImage;$("preview").append(preview);
    };img.src=reader.result;};
    reader.onerror=()=>message("formMessage","تعذرت قراءة الصورة.","error");reader.readAsDataURL(file);
  });
  $("imageUrl").addEventListener("input",()=>{if(selectedImage)return;const url=$("imageUrl").value.trim();$("preview").textContent=url?"سيتم استخدام رابط الصورة عند الحفظ":"معاينة الصورة";});
  $("workForm").addEventListener("submit",async event=>{
    event.preventDefault();const title=$("title").value.trim();
    const old=works.find(x=>x.id===$("workId").value);
    const image=selectedImage||$("imageUrl").value.trim()||old?.image;
    if(!title||!image){message("formMessage","أدخل عنوان المشروع واختر صورة أو رابطاً.","error");return;}
    const now=Date.now(),record={title,category:$("category").value,description:$("description").value.trim(),image,sortOrder:old?.sortOrder??now,createdAt:old?.createdAt??now,updatedAt:now};
    const id=$("workId").value;const button=$("saveButton");button.disabled=true;button.textContent="جاري الحفظ…";
    try{
      if(id) await request("/md_latest_works/"+encodeURIComponent(id),"PUT",record);
      else await request("/md_latest_works","POST",record);
      await loadWorks();resetForm();message("formMessage","تم حفظ المشروع بنجاح.","success");
    }catch(error){message("formMessage",error.message,"error");}
    finally{button.disabled=false;if(!$("workId").value)button.textContent="حفظ المشروع";else button.textContent="حفظ التعديلات";}
  });

  async function gateway(payload) {
    const response = await fetch(PUSH_GATEWAY, {method:"POST", mode:"cors", headers:{"Content-Type":"text/plain;charset=UTF-8"}, body:JSON.stringify(payload), cache:"no-store"});
    const raw = await response.text(); let data;
    try { data = JSON.parse(raw); } catch (_) { throw new Error("استجابة بوابة الإشعارات غير مفهومة."); }
    if (!response.ok || data.ok === false) throw new Error(data.error || ("فشل الطلب (" + response.status + ")."));
    return data;
  }
  async function registerAdminDevice(user) {
    const status = $("pushStatus");
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !firebase.messaging.isSupported()) {
      status.textContent = "هذا المتصفح لا يدعم إشعارات الإدارة."; return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") { status.textContent = "لم يتم السماح بالإشعارات."; return; }
    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {updateViaCache:"none"});
    messaging = firebase.messaging();
    adminPushToken = await messaging.getToken({vapidKey:VAPID_KEY, serviceWorkerRegistration:registration});
    if (!adminPushToken) throw new Error("تعذر إنشاء رمز إشعارات هذا الجهاز.");
    const idToken = await user.getIdToken();
    // The Worker must verify this Firebase ID token and the administrator UID.
    await gateway({action:"registerAdmin", idToken, token:adminPushToken, platform:/iPhone|iPad/i.test(navigator.userAgent)?"ios":/Android/i.test(navigator.userAgent)?"android":"web"});
    status.textContent = "تم تسجيل هذا الجهاز لاستقبال إشعارات الإدارة.";
  }
  $("sendPromoButton").addEventListener("click", async () => {
    const title=$("promoTitle").value.trim(), body=$("promoBody").value.trim();
    if(!title || !body){message("promoMessage","اكتب عنوان العرض وتفاصيله أولاً.","error");return;}
    const user=auth.currentUser; if(!user){message("promoMessage","انتهت جلسة الدخول. سجّل الدخول مجدداً.","error");return;}
    const button=$("sendPromoButton"); button.disabled=true; button.textContent="جاري الإرسال…";
    try { await gateway({action:"sendPromo",idToken:await user.getIdToken(),title,body}); message("promoMessage","تم إرسال طلب العرض للمشتركين.","success"); }
    catch(error){ message("promoMessage",error.message || "تعذر إرسال العرض.","error"); }
    finally {button.disabled=false;button.textContent="إرسال العرض للمشتركين";}
  });

  $("loginForm").addEventListener("submit",async event=>{
    event.preventDefault();const button=$("loginButton");button.disabled=true;button.textContent="جاري التحقق…";
    try{
      const credential=await auth.signInWithEmailAndPassword($("email").value.trim(),$("password").value);
      await requireAdmin(credential.user);showDashboard();await loadWorks();try{await registerAdminDevice(credential.user);}catch(pushError){$("pushStatus").textContent="تعذر تسجيل إشعارات الإدارة: "+pushError.message;}
    }catch(error){showLogin(error.code==="auth/invalid-credential"?"البريد أو كلمة المرور غير صحيحين.":(error.message||"تعذر تسجيل الدخول."));}
    finally{button.disabled=false;button.textContent="دخول إلى لوحة الإدارة";}
  });
  $("forgotPasswordButton").addEventListener("click",async()=>{
    const email=$("email").value.trim();
    if(!email){message("loginMessage","أدخل بريدك الإلكتروني أولاً.","error");return;}
    const button=$("forgotPasswordButton");button.disabled=true;button.textContent="جاري إرسال الرابط…";
    try{
      await auth.sendPasswordResetEmail(email);
      message("loginMessage","إذا كان البريد مسجلاً، سيصلك رابط إعادة تعيين كلمة المرور. افحص الوارد والرسائل غير المرغوب فيها.","success");
    }catch(error){
      message("loginMessage",error.code==="auth/invalid-email"?"صيغة البريد الإلكتروني غير صحيحة.":"تعذر إرسال الرابط حالياً. حاول مرة أخرى.","error");
    }finally{button.disabled=false;button.textContent="نسيت كلمة المرور؟ أرسل رابط إعادة التعيين";}
  });
  $("logoutButton").addEventListener("click",async()=>{await auth.signOut();showLogin();});
  $("resetButton").addEventListener("click",resetForm);
  $("refreshButton").addEventListener("click",()=>loadWorks().catch(e=>window.alert(e.message)));
  auth.onAuthStateChanged(async user=>{
    if(!user){showLogin();return;}
    try{await requireAdmin(user);showDashboard();await loadWorks();}
    catch(error){showLogin(error.message);}
  });
})();