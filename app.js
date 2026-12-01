(() => {
  "use strict";
  const SUPABASE_URL = "https://flucbiwdioqtjhpwrfuc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_1UGIDZ4VVLpffZ-Yebi1Aw_F8DJQImY";
  const ADMIN_EMAIL = "ah10med2013@gmail.com";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  let user = null, profile = null, company = null, signupKind = "owner", pendingEmail = "";
  let currentPage = "overview", recordsCache = [], employeesCache = [], requestsCache = [];
  const canManageTeam = () => ["owner","supervisor"].includes(profile?.role);
  const isAdmin = () => profile?.role === "admin";
  const countries = [
    {name:"السعودية",flag:"🇸🇦",dial:"+966",currency:"SAR",currencyLabel:"ريال سعودي"},
    {name:"مصر",flag:"🇪🇬",dial:"+20",currency:"EGP",currencyLabel:"جنيه مصري"}
  ];
  function updateCountryFields(){
    const selected=$("#countrySelect")?.value||"السعودية";
    const c=countries.find(x=>x.name===selected)||countries[0];
    $("#dialCode").innerHTML=`<option value="${c.dial}" selected>${c.flag} ${c.dial}</option>`;
    const showIqama=selected==="السعودية"&&signupKind==="employee";
    $("#iqamaWrap")?.classList.toggle("hidden",!showIqama);
    if($("#iqamaInput"))$("#iqamaInput").required=showIqama;
  }
  updateCountryFields();
  $("#countrySelect")?.addEventListener("change",updateCountryFields);
  $("#companyType")?.addEventListener("change",()=>{
    const other=$("#companyType").value==="أخرى";
    $("#companyTypeOtherWrap")?.classList.toggle("hidden",!other);
    if($("#companyTypeOther"))$("#companyTypeOther").required=other;
  });
  function currencyLabel(){
    return company?.country==="مصر"?"جنيه مصري":"ريال سعودي";
  }
  function money(value){
    const currency=company?.country==="مصر"?"EGP":"SAR";
    try{return new Intl.NumberFormat("ar",{style:"currency",currency,maximumFractionDigits:2}).format(Number(value||0))}
    catch(_){return `${Number(value||0).toLocaleString("ar-EG")} ${currencyLabel()}`}
  }
  $("#year").textContent = new Date().getFullYear();
  const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3500)}
  function message(msg,error=false){const el=$("#authMessage");el.textContent=msg;el.classList.remove("hidden","error");if(error)el.classList.add("error")}
  function showAuthPanel(name){["login","signup","verify","reset"].forEach(n=>$("#"+n+"Panel").classList.toggle("hidden",n!==name));$("#authMessage").classList.add("hidden");}
  function setView(view){["authView","pendingView","appView"].forEach(id=>$("#"+id).classList.toggle("hidden",id!==view));$("#logoutBtn").classList.toggle("hidden",view==="authView")}
  function statusName(s){return ({pending:"قيد المراجعة",approved:"مفعّل",rejected:"مرفوض",suspended:"موقوف"})[s]||s||"—"}
  function badge(s){return `<span class="badge ${s==="approved"?"good":s==="rejected"?"bad":""}">${statusName(s)}</span>`}
  function dateFmt(d){return d?new Date(d).toLocaleDateString("ar-EG"):"—"}
  function tab(name){$$(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));showAuthPanel(name==="signup"?"signup":"login")}
  $$(".tab").forEach(b=>b.addEventListener("click",()=>tab(b.dataset.tab)));
  $$(".choice").forEach(b=>b.addEventListener("click",()=>{signupKind=b.dataset.kind;$$(".choice").forEach(x=>x.classList.toggle("selected",x===b));$("#ownerFields").classList.toggle("hidden",signupKind!=="owner");$("#employeeFields").classList.toggle("hidden",signupKind!=="employee");updateCountryFields()}));
  $("#themeBtn").onclick=()=>{document.body.classList.toggle("dark");localStorage.setItem("bayaan-theme",document.body.classList.contains("dark")?"dark":"light")};
  if(localStorage.getItem("bayaan-theme")==="dark")document.body.classList.add("dark");
  $("#forgotBtn").onclick=()=>showAuthPanel("reset");
  $("#resetForm").onsubmit=async e=>{e.preventDefault();const email=new FormData(e.target).get("email");const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)return message(error.message,true);message("تم إرسال رابط استعادة كلمة المرور إلى بريدك.");};
  $("#signupForm").onsubmit=async e=>{
    e.preventDefault();const f=new FormData(e.target),email=String(f.get("email")).trim().toLowerCase();
    if(signupKind==="owner"&&!String(f.get("company")||"").trim())return message("اكتب اسم الشركة.",true);
    if(signupKind==="employee"&&!String(f.get("joinCode")||"").trim())return message("أدخل كود الشركة.",true);
    if(signupKind==="owner"&&f.get("companyType")==="أخرى"&&!String(f.get("companyTypeOther")||"").trim())return message("اكتب نوع النشاط الآخر.",true);
    if(signupKind==="employee"&&f.get("country")==="السعودية"&&!String(f.get("iqama")||"").trim())return message("رقم الإقامة مطلوب للعامل في السعودية.",true);
    const phone=String(f.get("dial"))+String(f.get("phone")).replace(/\s/g,"");
    const {data,error}=await sb.auth.signUp({email,password:f.get("password"),options:{data:{full_name:f.get("name"),phone,country:f.get("country"),iqama_number:f.get("iqama")||""}}});
    if(error)return message(error.message,true);
    pendingEmail=email;
    sessionStorage.setItem("bayaan-signup",JSON.stringify({kind:signupKind,name:f.get("name"),phone,email,country:f.get("country"),iqama:f.get("iqama")||"",company:f.get("company"),companyType:f.get("companyType")==="أخرى"?f.get("companyTypeOther"):f.get("companyType"),address:f.get("address"),supervisors:f.get("supervisors")==="on",joinCode:f.get("joinCode"),jobTitle:f.get("jobTitle")}));
    if(data.session){user=data.user;await finishSignup();return;}
    showAuthPanel("verify");message("أرسلنا رمز التحقق إلى بريدك الإلكتروني.");
  };
  $("#verifyForm").onsubmit=async e=>{e.preventDefault();const token=String(new FormData(e.target).get("token")).trim();const {data,error}=await sb.auth.verifyOtp({email:pendingEmail||JSON.parse(sessionStorage.getItem("bayaan-signup")||"{}").email,token,type:"signup"});if(error)return message(error.message,true);user=data.user;await finishSignup()};
  $("#resendBtn").onclick=async()=>{const saved=JSON.parse(sessionStorage.getItem("bayaan-signup")||"{}");const {error}=await sb.auth.resend({type:"signup",email:pendingEmail||saved.email});if(error)return message(error.message,true);message("تم إرسال رمز جديد.")};
  async function finishSignup(){
    const data=JSON.parse(sessionStorage.getItem("bayaan-signup")||"{}");
    if(!data.kind){await loadSession();return}
    let result;
    if(data.kind==="owner"){
      result=await sb.rpc("request_company_account",{p_name:data.company,p_type:data.companyType,p_address:data.address||"",p_phone:data.phone,p_contact_email:data.email,p_has_supervisors:data.supervisors,p_country:data.country||"السعودية"});
    }else{
      result=await sb.rpc("request_employee_join",{p_join_code:data.joinCode,p_name:data.name,p_phone:data.phone,p_job_title:data.jobTitle||"",p_iqama_number:data.iqama||""});
    }
    if(result.error){message(result.error.message,true);return}
    sessionStorage.removeItem("bayaan-signup");await loadSession();toast("تم إرسال طلبك بنجاح.");
  }
  $("#loginForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {data,error}=await sb.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error)return message(error.message,true);user=data.user;await loadSession()};
  $("#logoutBtn").onclick=async()=>{await sb.auth.signOut();user=null;profile=null;company=null;setView("authView");tab("login")};
  $("#pendingRefresh").onclick=loadSession;
  async function loadSession(){
    const {data:{session}}=await sb.auth.getSession();user=session?.user||null;
    if(!user){setView("authView");return}
    const {data:p,error}=await sb.from("profiles").select("*").eq("id",user.id).maybeSingle();
    if(error){toast("تعذر تحميل بيانات الحساب: "+error.message);setView("authView");return}
    profile=p;
    if(!profile){setView("pendingView");return}
    if(profile.role==="admin"){company=null;setView("appView");$("#adminNav").classList.remove("hidden");$("#mainNav").classList.add("admin-only");$("#welcomeTitle").textContent="لوحة إدارة بيان";$("#roleLabel").textContent="مدير المنصة";$("#companySubtitle").textContent="مراجعة الشركات وإدارة طلبات الانضمام";await renderPage("admin");return}
    if(profile.role==="owner_pending"||profile.role==="employee_pending"||profile.role==="pending"){
      if(profile.role==="owner_pending"&&profile.company_id){
        const {data:pendingCompany}=await sb.from("companies").select("status").eq("id",profile.company_id).maybeSingle();
        $("#pendingText").textContent=pendingCompany?.status==="suspended"?"تم إيقاف الشركة مؤقتاً بواسطة إدارة بيان. تواصل مع الإدارة لمعرفة التفاصيل.":"طلب إنشاء شركتك قيد مراجعة إدارة بيان. ستتمكن من الدخول بعد التفعيل.";
      }else{
        $("#pendingText").textContent=profile.role==="employee_pending"?"طلب انضمامك إلى الشركة قيد مراجعة صاحب العمل. ستظهر لك مساحة العمل بعد الموافقة.":"طلب إنشاء شركتك قيد مراجعة إدارة بيان. ستتمكن من الدخول بعد التفعيل.";
      }
      setView("pendingView");return;
    }
    if(["owner","supervisor","employee"].includes(profile.role)){
      if(profile.company_id){const {data:c}=await sb.from("companies").select("*").eq("id",profile.company_id).maybeSingle();company=c}
      if(!company||company.status!=="approved"){
        $("#pendingText").textContent=company?.status==="suspended"?"تم إيقاف الشركة مؤقتاً بواسطة إدارة بيان. تواصل مع الإدارة لمعرفة التفاصيل.":"حسابك مرتبط بشركة لم يتم تفعيلها حالياً.";
        setView("pendingView");return;
      }
      setView("appView");$("#adminNav").classList.add("hidden");$("#mainNav").classList.remove("admin-only");$("#welcomeTitle").textContent=`أهلاً ${profile.full_name||"بك"}`;$("#roleLabel").textContent=({owner:"صاحب الشركة",supervisor:"مشرف الشركة",employee:"مساحة الموظف"})[profile.role]||"مساحة العمل";$("#companySubtitle").textContent=company?`${company.name} • ${company.country||"السعودية"} • ${company.currency==="EGP"?"جنيه مصري":"ريال سعودي"}`:"مساحة عملك";$("#companyLogo").innerHTML=company?.logo_url?`<img src="${escapeHTML(company.logo_url)}" alt="شعار الشركة">`:escapeHTML((company?.name||"ب").slice(0,1));await renderPage("overview");return;
    }
    setView("pendingView");
  }
  async function renderPage(page){
    currentPage=page;$$(".nav-pills button").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    if(page==="admin")return renderAdmin();
    if(page==="team")return renderTeam();
    if(page==="records")return renderRecords();
    if(page==="loans")return renderLoans();
    if(page==="tasks")return renderTasks();
    if(page==="announcements")return renderAnnouncements();
    if(page==="organization")return renderOrganization();
    if(page==="payroll")return renderPayroll();
    if(page==="profile")return renderProfile();
    if(page==="reports")return renderReports();
    if(page==="settings")return renderSettings();
    if(page==="contactGuide")return renderContactGuide();
    return renderOverview();
  }
  $$(".nav-pills button").forEach(b=>b.addEventListener("click",()=>renderPage(b.dataset.page)));
  function renderContactGuide(){
    $("#pageContent").innerHTML=`<div class="card"><h2>طريقة التواصل مع الإدارة</h2>
      <ol class="contact-steps"><li>ادخل إلى موقع الإدارة: <a href="https://ah13-ar.com/" target="_blank" rel="noopener noreferrer">ah13-ar.com</a></li>
      <li>انزل إلى أسفل الصفحة.</li><li>اختر وسيلة التواصل عبر واتساب.</li><li>أرسل رسالتك إلى الإدارة وسيتم مساعدتك.</li></ol>
      <a class="btn btn-primary" href="https://ah13-ar.com/" target="_blank" rel="noopener noreferrer">فتح موقع الإدارة</a></div>`;
  }
  $("#footerContactGuide")?.addEventListener("click",e=>{e.preventDefault();$("#contactGuideModal")?.classList.remove("hidden")});
  $("#closeContactGuide")?.addEventListener("click",()=>$("#contactGuideModal")?.classList.add("hidden"));
  $("#contactGuideModal")?.addEventListener("click",e=>{if(e.target.id==="contactGuideModal")e.currentTarget.classList.add("hidden")});
  async function getRecords(){
    let q=sb.from("work_records").select("*,profiles:employee_id(full_name)").order("work_date",{ascending:false}).limit(300);
    const {data,error}=await q; if(error)throw error;recordsCache=data||[];return recordsCache;
  }
  async function renderOverview(){
    const isOwner=canManageTeam();let records=[];try{records=await getRecords()}catch(e){console.warn(e)}
    let employees=0,pending=0;
    if(isOwner){const a=await sb.from("profiles").select("id",{count:"exact",head:true}).eq("company_id",company.id).in("role",["employee","supervisor"]);employees=a.count||0;const b=await sb.from("employee_requests").select("id",{count:"exact",head:true}).eq("company_id",company.id).eq("status","pending");pending=b.count||0}
    const advances=records.filter(r=>r.record_type==="advance").reduce((s,r)=>s+Number(r.amount||0),0);
    $("#pageContent").innerHTML=`<div class="grid">
      <div class="card"><div class="stat-label">${isOwner?"عدد العاملين":"سجلاتي"}</div><div class="stat-value">${isOwner?employees:records.length}</div></div>
      <div class="card"><div class="stat-label">طلبات معلقة</div><div class="stat-value">${isOwner?pending:"—"}</div></div>
      <div class="card"><div class="stat-label">إجمالي السلف المسجلة</div><div class="stat-value">${money(advances)}</div></div>
      <div class="card"><div class="stat-label">حالة الشركة</div><div class="stat-value" style="font-size:18px">${badge(company?.status||"approved")}</div></div>
    </div>
    <div class="card"><div class="section-head"><h2>آخر النشاطات</h2><button class="btn btn-outline" data-go="records">عرض السجلات</button></div>${records.length?tableRecords(records.slice(0,8)):empty("لا توجد سجلات بعد. ابدأ بإضافة حضور أو سلفة أو إجازة.")}</div>
    ${isOwner?`<div class="card"><h2>كود انضمام الموظفين</h2><p class="muted">شارك هذا الكود مع فريقك ليتمكنوا من إرسال طلب انضمام إلى شركتك.</p><div class="inline-form"><input id="joinCodeShow" readonly value="${escapeHTML(company?.join_code||"غير متاح")}"><button class="btn btn-primary" id="copyJoin">نسخ الكود</button></div></div>`:""}`;
    $$("[data-go]").forEach(b=>b.onclick=()=>renderPage(b.dataset.go));
    if(isOwner&&$("#copyJoin"))$("#copyJoin").onclick=()=>{navigator.clipboard?.writeText(company.join_code);toast("تم نسخ كود الشركة")};
  }
  function empty(s){return `<div class="empty">${escapeHTML(s)}</div>`}
  function tableRecords(rows){return `<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الموظف</th><th>النوع</th><th>القيمة</th><th>التفاصيل</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${dateFmt(r.work_date)}</td><td>${escapeHTML(r.profiles?.full_name||r.employee_name||"—")}</td><td>${escapeHTML(r.record_type)}</td><td>${r.amount?money(r.amount):"—"}</td><td>${escapeHTML(r.note||"—")}</td></tr>`).join("")}</tbody></table></div>`}
  async function renderTeam(){
    if(!canManageTeam()){$("#pageContent").innerHTML=empty("إدارة الفريق متاحة لصاحب الشركة والمشرفين.");return}
    const [emp,req]=await Promise.all([
      sb.from("profiles").select("id,full_name,email,phone,iqama_number,job_title,role,avatar_url,created_at").eq("company_id",company.id).in("role",["employee","supervisor"]).order("created_at",{ascending:false}),
      sb.from("employee_requests").select("*").eq("company_id",company.id).order("created_at",{ascending:false})
    ]);
    if(emp.error||req.error){$("#pageContent").innerHTML=empty(emp.error?.message||req.error?.message);return}
    employeesCache=emp.data||[];requestsCache=req.data||[];
    const isOwner=profile.role==="owner";
    $("#pageContent").innerHTML=`<div class="card"><div class="section-head"><h2>كود دعوة العمال والموظفين</h2><span class="badge good">مشاركة آمنة</span></div><p class="muted">شارك الكود مع العامل أو الموظف. بعد التسجيل سيظهر طلبه هنا للموافقة. لا تشارك الكود علناً.</p><div class="inline-form"><input id="teamJoinCode" readonly value="${escapeHTML(company.join_code)}"><button class="btn btn-primary" id="copyTeamCode">نسخ الكود</button></div></div>
    <div class="card"><div class="section-head"><h2>طلبات الانضمام</h2><span class="badge">${requestsCache.filter(x=>x.status==="pending").length} طلب معلق</span></div>${requestsCache.length?`<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>البريد</th><th>الهاتف</th>${company?.country==="السعودية"?"<th>رقم الإقامة</th>":""}<th>المسمى</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>${requestsCache.map(r=>`<tr><td>${escapeHTML(r.full_name)}</td><td>${escapeHTML(r.email)}</td><td>${escapeHTML(r.phone||"—")}</td>${company?.country==="السعودية"?`<td>${escapeHTML(r.iqama_number||"—")}</td>`:""}<td>${escapeHTML(r.job_title||"—")}</td><td>${badge(r.status)}</td><td>${r.status==="pending"?`<button class="btn btn-primary" data-approve="${r.id}">قبول</button><button class="btn btn-outline" data-reject="${r.id}">رفض</button>`:"—"}</td></tr>`).join("")}</tbody></table></div>`:empty("لا توجد طلبات انضمام.")}</div>
    <div class="card"><h2>فريق العمل (${employeesCache.length})</h2>${employeesCache.length?`<div class="table-wrap"><table><thead><tr><th>الصورة</th><th>الاسم</th><th>البريد</th><th>الهاتف</th>${company?.country==="السعودية"?"<th>رقم الإقامة</th>":""}<th>المسمى</th><th>الدور</th><th>إجراء</th></tr></thead><tbody>${employeesCache.map(e=>`<tr><td>${e.avatar_url?`<img class="avatar-mini" src="${escapeHTML(e.avatar_url)}" alt="صورة الموظف">`:"—"}</td><td>${escapeHTML(e.full_name)}</td><td>${escapeHTML(e.email)}</td><td>${escapeHTML(e.phone||"—")}</td>${company?.country==="السعودية"?`<td>${escapeHTML(e.iqama_number||"—")}</td>`:""}<td>${escapeHTML(e.job_title||"—")}</td><td>${e.role==="supervisor"?"مشرف":"موظف"}</td><td>${isOwner?(e.role==="employee"?`<button class="btn btn-outline" data-promote="${e.id}">ترقية لمشرف</button>`:`<button class="btn btn-outline" data-demote="${e.id}">إلغاء الإشراف</button>`):"عرض فقط"}</td></tr>`).join("")}</tbody></table></div>`:empty("لم ينضم أي موظف حتى الآن.")}</div>`;
    $("#copyTeamCode").onclick=()=>{navigator.clipboard?.writeText(company.join_code);toast("تم نسخ كود الدعوة")};
    $$('[data-approve]').forEach(b=>b.onclick=()=>decideEmployee(b.dataset.approve,true));$$('[data-reject]').forEach(b=>b.onclick=()=>decideEmployee(b.dataset.reject,false));
    $$('[data-promote]').forEach(b=>b.onclick=()=>changeMemberRole(b.dataset.promote,"supervisor"));$$('[data-demote]').forEach(b=>b.onclick=()=>changeMemberRole(b.dataset.demote,"employee"));
  }
  async function changeMemberRole(id,role){const {error}=await sb.rpc("set_member_role",{p_user_id:id,p_role:role});if(error)return toast(error.message);toast("تم تحديث صلاحية العضو");renderTeam()}
  async function decideEmployee(id,approve){const {error}=await sb.rpc("decide_employee_request",{p_request_id:id,p_approve:approve});if(error)return toast(error.message);toast(approve?"تم قبول الموظف":"تم رفض الطلب");renderTeam()}
  async function renderRecords(){
    let rows=[];try{rows=await getRecords()}catch(e){$("#pageContent").innerHTML=empty(e.message);return}
    const manager=canManageTeam();
    let employeeOptions=manager?employeesCache.map(e=>`<option value="${e.id}">${escapeHTML(e.full_name)}</option>`).join(""):`<option value="${user.id}">${escapeHTML(profile.full_name)}</option>`;
    if(manager&&!employeesCache.length){const {data}=await sb.from("profiles").select("id,full_name").eq("company_id",company.id).in("role",["employee","supervisor"]);employeesCache=data||[];employeeOptions=employeesCache.map(e=>`<option value="${e.id}">${escapeHTML(e.full_name)}</option>`).join("")}
    $("#pageContent").innerHTML=`<div class="card"><h2>إضافة سجل جديد</h2><form id="recordForm"><div class="field-grid">
      ${manager?`<label>الموظف<select name="employee" required>${employeeOptions}</select></label>`:""}
      <label>نوع السجل<select name="type"><option value="attendance">حضور</option><option value="absence">غياب</option><option value="leave">إجازة</option><option value="advance">سلفة</option><option value="note">ملاحظة</option></select></label>
      <label>التاريخ<input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></label>
      <label>القيمة (${currencyLabel()} - اختياري)<input name="amount" type="number" min="0" step=".01" placeholder="مثلاً قيمة السلفة"></label>
      <label style="grid-column:1/-1">التفاصيل<textarea name="note" rows="2" placeholder="أضف توضيحاً..."></textarea></label></div><button class="btn btn-primary">حفظ السجل</button></form></div>
      <div class="card"><div class="section-head"><h2>سجل النشاط</h2><button id="exportRecords" class="btn btn-outline">تصدير Excel / CSV</button></div>${rows.length?tableRecords(rows):empty("لا توجد سجلات حتى الآن.")}</div>`;
    $("#recordForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const payload={company_id:company.id,employee_id:manager?f.get("employee"):user.id,record_type:f.get("type"),work_date:f.get("date"),amount:f.get("amount")||null,note:f.get("note")||""};const {error}=await sb.from("work_records").insert(payload);if(error)return toast(error.message);toast("تم حفظ السجل");renderRecords()};
    $("#exportRecords").onclick=()=>downloadCSV("bayaan-records.csv",[["التاريخ","الموظف","النوع","القيمة","التفاصيل"],...rows.map(r=>[r.work_date,r.profiles?.full_name||"",r.record_type,r.amount||"",r.note||""])]);
  }
  async function renderLoans(){
    const manager=canManageTeam();
    const {data:loans,error}=await sb.from("loan_requests").select("*,employee:employee_id(full_name)").order("created_at",{ascending:false}).limit(300);
    if(error){$("#pageContent").innerHTML=empty(error.message);return}
    $("#pageContent").innerHTML=`${!manager?`<div class="card"><h2>طلب سلفة جديدة</h2><form id="loanForm"><div class="field-grid"><label>المبلغ المطلوب (${currencyLabel()})<input name="amount" type="number" min="1" step="0.01" required></label><label>تاريخ الطلب<input name="requested" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><label>تاريخ السداد المقترح<input name="due" type="date"></label></div><label>سبب طلب السلفة<textarea name="reason" rows="3" required maxlength="1000"></textarea></label><button class="btn btn-primary">إرسال طلب السلفة</button></form></div>`:""}
    <div class="card"><div class="section-head"><h2>${manager?"طلبات سلف الفريق":"طلباتي والسلف الخاصة بي"}</h2><button id="loanExport" class="btn btn-outline">تصدير السلف</button></div>${loans.length?`<div class="table-wrap"><table><thead><tr><th>الموظف</th><th>المبلغ</th><th>تاريخ الطلب</th><th>السداد المقترح</th><th>السبب</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>${loans.map(l=>`<tr><td>${escapeHTML(l.employee?.full_name||"—")}</td><td>${money(l.amount)}</td><td>${dateFmt(l.requested_date)}</td><td>${dateFmt(l.due_date)}</td><td>${escapeHTML(l.reason)}</td><td>${loanStatus(l.status)}</td><td>${manager&&l.status==="pending"?`<button class="btn btn-primary" data-loan-ok="${l.id}">موافقة</button><button class="btn btn-outline" data-loan-no="${l.id}">رفض</button>`:manager&&l.status==="approved"?`<button class="btn btn-outline" data-loan-paid="${l.id}">تم السداد</button>`:"—"}</td></tr>`).join("")}</tbody></table></div>`:empty("لا توجد طلبات سلف حتى الآن.")}</div>`;
    if($("#loanForm"))$("#loanForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.from("loan_requests").insert({company_id:company.id,employee_id:user.id,amount:f.get("amount"),requested_date:f.get("requested"),due_date:f.get("due")||null,reason:f.get("reason")});if(error)return toast(error.message);toast("تم إرسال طلب السلفة للمراجعة");renderLoans()};
    $$('[data-loan-ok]').forEach(b=>b.onclick=()=>decideLoan(b.dataset.loanOk,"approved"));$$('[data-loan-no]').forEach(b=>b.onclick=()=>decideLoan(b.dataset.loanNo,"rejected"));$$('[data-loan-paid]').forEach(b=>b.onclick=()=>decideLoan(b.dataset.loanPaid,"paid"));
    $("#loanExport").onclick=()=>downloadCSV("bayaan-loans.csv",[["الموظف","المبلغ","تاريخ الطلب","تاريخ السداد","السبب","الحالة"],...loans.map(l=>[l.employee?.full_name,l.amount,l.requested_date,l.due_date,l.reason,l.status])]);
  }
  function loanStatus(s){return ({pending:"قيد المراجعة",approved:"موافق عليها",rejected:"مرفوضة",paid:"تم السداد"})[s]||s}
  async function decideLoan(id,status){const {error}=await sb.rpc("decide_loan_request",{p_loan_id:id,p_status:status});if(error)return toast(error.message);toast("تم تحديث طلب السلفة");renderLoans()}

  async function renderTasks(){
    const {data:tasks,error}=await sb.from("tasks").select("*,assignee:assigned_to(full_name)").order("created_at",{ascending:false}).limit(300);
    if(error){$("#pageContent").innerHTML=empty(error.message);return}
    let staff=[];if(canManageTeam()){const r=await sb.from("profiles").select("id,full_name").eq("company_id",company.id).in("role",["employee","supervisor"]);staff=r.data||[]}
    $("#pageContent").innerHTML=`${canManageTeam()?`<div class="card"><h2>إسناد مهمة جديدة</h2><form id="taskForm"><label>عنوان المهمة<input name="title" required maxlength="160"></label><div class="field-grid"><label>المسؤول<select name="assigned" required>${staff.map(x=>`<option value="${x.id}">${escapeHTML(x.full_name)}</option>`).join("")}</select></label><label>تاريخ التسليم<input name="due" type="date"></label><label>الأولوية<select name="priority"><option value="normal">عادية</option><option value="high">عالية</option><option value="urgent">عاجلة</option></select></label></div><label>تفاصيل المهمة<textarea name="description" rows="2"></textarea></label><button class="btn btn-primary">إسناد المهمة</button></form></div>`:""}<div class="card"><h2>المهام</h2>${tasks.length?`<div class="table-wrap"><table><thead><tr><th>المهمة</th><th>المسؤول</th><th>تاريخ التسليم</th><th>الأولوية</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>${tasks.map(t=>`<tr><td>${escapeHTML(t.title)}<br><small>${escapeHTML(t.description||"")}</small></td><td>${escapeHTML(t.assignee?.full_name||"—")}</td><td>${dateFmt(t.due_date)}</td><td>${({normal:"عادية",high:"عالية",urgent:"عاجلة"})[t.priority]}</td><td>${({pending:"جديدة",in_progress:"قيد التنفيذ",completed:"مكتملة"})[t.status]}</td><td>${t.assigned_to===user.id&&t.status!=="completed"?`<button class="btn btn-primary" data-task-start="${t.id}">بدء</button><button class="btn btn-outline" data-task-done="${t.id}">إنجاز</button>`:"—"}</td></tr>`).join("")}</tbody></table></div>`:empty("لا توجد مهام حالياً.")}</div>`;
    if($("#taskForm"))$("#taskForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.from("tasks").insert({company_id:company.id,title:f.get("title"),description:f.get("description"),assigned_to:f.get("assigned"),due_date:f.get("due")||null,priority:f.get("priority"),created_by:user.id});if(error)return toast(error.message);toast("تم إسناد المهمة");renderTasks()};
    $$('[data-task-start]').forEach(b=>b.onclick=()=>updateTask(b.dataset.taskStart,"in_progress"));$$('[data-task-done]').forEach(b=>b.onclick=()=>updateTask(b.dataset.taskDone,"completed"));
  }
  async function updateTask(id,status){const {error}=await sb.rpc("update_task_status",{p_task_id:id,p_status:status});if(error)return toast(error.message);renderTasks()}

  async function renderAnnouncements(){
    const {data:items,error}=await sb.from("announcements").select("*,author:created_by(full_name)").order("created_at",{ascending:false}).limit(200);
    if(error){$("#pageContent").innerHTML=empty(error.message);return}
    $("#pageContent").innerHTML=`${canManageTeam()?`<div class="card"><h2>إضافة تعميم جديد</h2><form id="announcementForm"><label>عنوان التعميم<input name="title" required maxlength="180"></label><label>نص التعميم<textarea name="body" rows="4" required maxlength="5000"></textarea></label><button class="btn btn-primary">نشر التعميم</button></form></div>`:""}<div class="card"><h2>تعميمات الشركة</h2>${items.length?items.map(x=>`<article class="announcement-item"><h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(x.body).replace(/\n/g,"<br>")}</p><small>${escapeHTML(x.author?.full_name||"إدارة الشركة")} • ${dateFmt(x.created_at)}</small></article>`).join(""):empty("لا توجد تعميمات حتى الآن.")}</div>`;
    if($("#announcementForm"))$("#announcementForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.from("announcements").insert({company_id:company.id,title:f.get("title"),body:f.get("body"),created_by:user.id});if(error)return toast(error.message);toast("تم نشر التعميم");renderAnnouncements()};
  }
  async function renderOrganization(){
    if(!canManageTeam()){$("#pageContent").innerHTML=empty("عرض وإدارة الفروع والأقسام متاحان لصاحب الشركة والمشرف.");return}
    const [br,de]=await Promise.all([
      sb.from("branches").select("*").eq("company_id",company.id).order("created_at",{ascending:false}),
      sb.from("departments").select("*").eq("company_id",company.id).order("created_at",{ascending:false})
    ]);
    if(br.error||de.error){$("#pageContent").innerHTML=empty(br.error?.message||de.error?.message);return}
    $("#pageContent").innerHTML=`<div class="grid org-grid"><div class="card"><h2>إضافة فرع</h2><form id="branchForm"><label>اسم الفرع<input name="name" required maxlength="140"></label><label>العنوان<input name="address" maxlength="300"></label><button class="btn btn-primary">إضافة الفرع</button></form><h3>الفروع المسجلة</h3>${br.data?.length?br.data.map(x=>`<div class="simple-row"><span><b>${escapeHTML(x.name)}</b><small>${escapeHTML(x.address||"")}</small></span><button class="btn btn-outline" data-delete-branch="${x.id}">حذف</button></div>`).join(""):empty("لا توجد فروع.")}</div>
    <div class="card"><h2>إضافة قسم</h2><form id="departmentForm"><label>اسم القسم<input name="name" required maxlength="140"></label><button class="btn btn-primary">إضافة القسم</button></form><h3>الأقسام المسجلة</h3>${de.data?.length?de.data.map(x=>`<div class="simple-row"><b>${escapeHTML(x.name)}</b><button class="btn btn-outline" data-delete-department="${x.id}">حذف</button></div>`).join(""):empty("لا توجد أقسام.")}</div></div>`;
    $("#branchForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.from("branches").insert({company_id:company.id,name:f.get("name"),address:f.get("address")||""});if(error)return toast(error.message);toast("تمت إضافة الفرع");renderOrganization()};
    $("#departmentForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.from("departments").insert({company_id:company.id,name:f.get("name")});if(error)return toast(error.message);toast("تمت إضافة القسم");renderOrganization()};
    $$("[data-delete-branch]").forEach(b=>b.onclick=async()=>{if(!confirm("حذف هذا الفرع؟"))return;const {error}=await sb.from("branches").delete().eq("id",b.dataset.deleteBranch);if(error)return toast(error.message);renderOrganization()});
    $$("[data-delete-department]").forEach(b=>b.onclick=async()=>{if(!confirm("حذف هذا القسم؟"))return;const {error}=await sb.from("departments").delete().eq("id",b.dataset.deleteDepartment);if(error)return toast(error.message);renderOrganization()});
  }

  async function renderPayroll(){
    if(!canManageTeam()){$("#pageContent").innerHTML=empty("كشوف الرواتب متاحة لصاحب الشركة والمشرف المخوّل.");return}
    const [pr,st]=await Promise.all([sb.from("payroll").select("*,employee:employee_id(full_name)").order("period_start",{ascending:false}),sb.from("profiles").select("id,full_name").eq("company_id",company.id).in("role",["employee","supervisor"])]);
    if(pr.error||st.error){$("#pageContent").innerHTML=empty(pr.error?.message||st.error?.message);return}const rows=pr.data||[];
    $("#pageContent").innerHTML=`<div class="card"><h2>إضافة كشف راتب</h2><form id="payrollForm"><div class="field-grid"><label>الموظف<select name="employee">${(st.data||[]).map(x=>`<option value="${x.id}">${escapeHTML(x.full_name)}</option>`).join("")}</select></label><label>بداية الفترة<input type="date" name="start" required></label><label>نهاية الفترة<input type="date" name="end" required></label><label>الراتب الأساسي (${currencyLabel()})<input type="number" min="0" step=".01" name="base" required></label><label>إضافات (${currencyLabel()})<input type="number" min="0" step=".01" name="adds" value="0"></label><label>خصومات (${currencyLabel()})<input type="number" min="0" step=".01" name="deduct" value="0"></label></div><label>ملاحظات<textarea name="note"></textarea></label><button class="btn btn-primary">حفظ الكشف</button></form></div><div class="card"><div class="section-head"><h2>كشوف الرواتب</h2><button id="payExport" class="btn btn-outline">تصدير Excel / CSV</button></div>${rows.length?`<div class="table-wrap"><table><thead><tr><th>الموظف</th><th>الفترة</th><th>الأساسي</th><th>الإضافات</th><th>الخصومات</th><th>الصافي</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHTML(r.employee?.full_name||"—")}</td><td>${dateFmt(r.period_start)} - ${dateFmt(r.period_end)}</td><td>${money(r.base_salary)}</td><td>${money(r.additions)}</td><td>${money(r.deductions)}</td><td><b>${money(Number(r.base_salary)+Number(r.additions)-Number(r.deductions))}</b></td></tr>`).join("")}</tbody></table></div>`:empty("لا توجد كشوف رواتب.")}</div>`;
    $("#payrollForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.from("payroll").insert({company_id:company.id,employee_id:f.get("employee"),period_start:f.get("start"),period_end:f.get("end"),base_salary:f.get("base"),additions:f.get("adds")||0,deductions:f.get("deduct")||0,note:f.get("note")||"",created_by:user.id});if(error)return toast(error.message);toast("تم حفظ كشف الراتب");renderPayroll()};
    $("#payExport").onclick=()=>downloadCSV("bayaan-payroll.csv",[["الموظف","بداية الفترة","نهاية الفترة","أساسي","إضافات","خصومات","صافي"],...rows.map(r=>[r.employee?.full_name,r.period_start,r.period_end,r.base_salary,r.additions,r.deductions,Number(r.base_salary)+Number(r.additions)-Number(r.deductions)])]);
  }

  async function renderProfile(){
    const {data:p}=await sb.from("profiles").select("*").eq("id",user.id).single();if(p)profile=p;
    $("#pageContent").innerHTML=`<div class="card"><h2>ملفي الشخصي</h2><div class="profile-photo-wrap">${profile.avatar_url?`<img class="profile-photo" src="${escapeHTML(profile.avatar_url)}" alt="صورتي">`:`<div class="profile-photo placeholder">${escapeHTML((profile.full_name||"ب").slice(0,1))}</div>`}</div><form id="profileForm"><label>الاسم بالكامل<input name="name" required value="${escapeHTML(profile.full_name||"")}"></label><label>رقم الهاتف<input name="phone" value="${escapeHTML(profile.phone||"")}"></label>${company?.country==="السعودية"?`<label>رقم الإقامة<input name="iqama" value="${escapeHTML(profile.iqama_number||"")}" inputmode="numeric"></label>`:""}<label>المسمى الوظيفي<input name="job" value="${escapeHTML(profile.job_title||"")}"></label><label>الصورة الشخصية (اختيارية)<input type="file" name="photo" accept="image/png,image/jpeg,image/webp"></label><p class="tiny">الصورة اختيارية، PNG أو JPG أو WebP، بحد أقصى 3 ميجابايت. لا يدعم الموقع رفع التسجيلات الصوتية.</p><button class="btn btn-primary">حفظ الملف الشخصي</button></form></div>`;
    $("#profileForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);let avatar_url=profile.avatar_url;const file=f.get("photo");if(file&&file.size){if(file.size>3*1024*1024)return toast("حجم الصورة أكبر من 3 ميجابايت");if(!["image/png","image/jpeg","image/webp"].includes(file.type))return toast("صيغة الصورة غير مدعومة");const ext=file.type.split("/")[1].replace("jpeg","jpg");const path=`${company.id}/${user.id}/avatar-${Date.now()}.${ext}`;const up=await sb.storage.from("employee-photos").upload(path,file,{upsert:true,contentType:file.type});if(up.error)return toast(up.error.message);avatar_url=sb.storage.from("employee-photos").getPublicUrl(path).data.publicUrl}
      const {error}=await sb.from("profiles").update({full_name:f.get("name"),phone:f.get("phone"),job_title:f.get("job"),iqama_number:f.get("iqama")||profile.iqama_number||null,avatar_url}).eq("id",user.id);if(error)return toast(error.message);profile={...profile,full_name:f.get("name"),phone:f.get("phone"),job_title:f.get("job"),iqama_number:f.get("iqama")||profile.iqama_number,avatar_url};toast("تم تحديث ملفك الشخصي");renderProfile()};
  }

  async function renderReports(){
    let rows=[];try{rows=await getRecords()}catch(e){}
    const sums={attendance:0,absence:0,leave:0,advance:0,note:0};rows.forEach(r=>sums[r.record_type]=(sums[r.record_type]||0)+1);
    $("#pageContent").innerHTML=`<div class="grid">${Object.entries({حضور:sums.attendance,غياب:sums.absence,إجازات:sums.leave,سلف:sums.advance}).map(([k,v])=>`<div class="card"><div class="stat-label">${k}</div><div class="stat-value">${v||0}</div></div>`).join("")}</div><div class="card"><h2>تقرير الشركة</h2><p class="muted">يمكنك تنزيل السجلات بصيغة CSV وفتحها مباشرة في Excel.</p><button id="reportExport" class="btn btn-primary">تنزيل التقرير</button></div>`;
    $("#reportExport").onclick=()=>downloadCSV("bayaan-report.csv",[["التاريخ","النوع","القيمة","التفاصيل"],...rows.map(r=>[r.work_date,r.record_type,r.amount||"",r.note||""])]);
  }
  async function renderSettings(){
    if(profile.role!=="owner"){$("#pageContent").innerHTML=empty("إعدادات الشركة متاحة لصاحب العمل فقط.");return}
    $("#pageContent").innerHTML=`<div class="card"><h2>ملف الشركة</h2><p class="muted">الدولة: ${escapeHTML(company.country||"السعودية")} — العملة: ${company.country==="مصر"?"الجنيه المصري (EGP)":"الريال السعودي (SAR)"}</p><form id="companyForm"><label>اسم الشركة<input name="name" required value="${escapeHTML(company.name)}"></label><div class="field-grid"><label>نوع النشاط<input name="type" value="${escapeHTML(company.company_type||"")}"></label><label>البريد الرسمي<input name="email" type="email" value="${escapeHTML(company.contact_email||"")}"></label><label>الهاتف<input name="phone" value="${escapeHTML(company.phone||"")}"></label><label>العنوان<input name="address" value="${escapeHTML(company.address||"")}"></label></div><label>شعار الشركة (PNG/JPG/WebP)<input type="file" name="logo" accept="image/png,image/jpeg,image/webp"></label><button class="btn btn-primary">حفظ التعديلات</button></form></div>
    <div class="card"><h2>بيانات الانضمام</h2><p class="muted">كود شركتك الخاص:</p><div class="inline-form"><input readonly value="${escapeHTML(company.join_code)}"><button class="btn btn-outline" id="copyCodeSettings">نسخ الكود</button></div></div>`;
    $("#copyCodeSettings").onclick=()=>{navigator.clipboard?.writeText(company.join_code);toast("تم نسخ الكود")};
    $("#companyForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);let logo_url=company.logo_url;const file=f.get("logo");if(file&&file.size){if(file.size>2*1024*1024)return toast("حجم الشعار يجب ألا يتجاوز 2 ميجابايت");const ext=file.name.split(".").pop().toLowerCase();const path=`${company.id}/logo-${Date.now()}.${ext}`;const up=await sb.storage.from("company-logos").upload(path,file,{upsert:true,contentType:file.type});if(up.error)return toast(up.error.message);logo_url=sb.storage.from("company-logos").getPublicUrl(path).data.publicUrl}
      const {error}=await sb.from("companies").update({name:f.get("name"),company_type:f.get("type"),contact_email:f.get("email"),phone:f.get("phone"),address:f.get("address"),logo_url}).eq("id",company.id);if(error)return toast(error.message);const {data}=await sb.from("companies").select("*").eq("id",company.id).single();company=data;toast("تم تحديث بيانات الشركة");renderSettings()};
  }
  async function renderAdmin(){
    const {data:companies,error}=await sb.from("companies").select("*,profiles:owner_id(full_name,email)").order("created_at",{ascending:false});
    if(error){$("#pageContent").innerHTML=empty(error.message);return}
    $("#pageContent").innerHTML=`<div class="grid"><div class="card"><div class="stat-label">إجمالي الشركات</div><div class="stat-value">${companies.length}</div></div><div class="card"><div class="stat-label">طلبات قيد المراجعة</div><div class="stat-value">${companies.filter(c=>c.status==="pending").length}</div></div><div class="card"><div class="stat-label">شركات مفعلة</div><div class="stat-value">${companies.filter(c=>c.status==="approved").length}</div></div><div class="card"><div class="stat-label">طلبات مرفوضة</div><div class="stat-value">${companies.filter(c=>c.status==="rejected").length}</div></div></div>
    <div class="card"><h2>طلبات تسجيل الشركات</h2>${companies.length?`<div class="table-wrap"><table><thead><tr><th>الشركة</th><th>الدولة</th><th>العملة</th><th>صاحب العمل</th><th>النشاط</th><th>التواصل</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>${companies.map(c=>`<tr><td>${escapeHTML(c.name)}</td><td>${escapeHTML(c.country||"السعودية")}</td><td>${c.currency==="EGP"?"جنيه مصري":"ريال سعودي"}</td><td>${escapeHTML(c.profiles?.full_name||c.profiles?.email||"—")}</td><td>${escapeHTML(c.company_type||"—")}</td><td>${escapeHTML(c.contact_email||"—")}</td><td>${badge(c.status)}</td><td>${c.status==="pending"?`<button class="btn btn-primary" data-company-approve="${c.id}">تفعيل</button><button class="btn btn-outline" data-company-reject="${c.id}">رفض</button>`:c.status==="approved"?`<button class="btn btn-outline" data-company-suspend="${c.id}">إيقاف الشركة</button>`:c.status==="suspended"?`<button class="btn btn-primary" data-company-restore="${c.id}">إعادة التفعيل</button>`:""} <button class="btn btn-outline" data-company-delete="${c.id}">حذف</button></td></tr>`).join("")}</tbody></table></div>`:empty("لا توجد شركات مسجلة.")}</div>
    <div class="card"><h2>إدارة حسابات المستخدمين</h2><p class="muted">يمكنك إزالة الموظف أو المشرف من الشركة. سيظل حسابه موجوداً ويمكنه طلب الانضمام مجدداً.</p><div id="adminUsersList" class="empty">جارٍ تحميل المستخدمين...</div></div>`;
    const usersResult=await sb.from("profiles").select("id,full_name,email,phone,role,company_id,companies:company_id(name)").order("created_at",{ascending:false}).limit(500);
    const adminUsers=(usersResult.data||[]).filter(x=>["employee","supervisor"].includes(x.role));
    $("#adminUsersList").innerHTML=adminUsers.length?`<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>البريد</th><th>الشركة</th><th>الدور</th><th>الإجراء</th></tr></thead><tbody>${adminUsers.map(x=>`<tr><td>${escapeHTML(x.full_name||"—")}</td><td>${escapeHTML(x.email||"—")}</td><td>${escapeHTML(x.companies?.name||"—")}</td><td>${x.role==="supervisor"?"مشرف":"موظف"}</td><td><button class="btn btn-outline" data-admin-remove-user="${x.id}">إزالة من الشركة</button></td></tr>`).join("")}</tbody></table></div>`:empty("لا توجد حسابات موظفين أو مشرفين حالياً.");
    $$("[data-admin-remove-user]").forEach(b=>b.onclick=()=>{if(confirm("إزالة هذا المستخدم من شركته؟"))adminRemoveUser(b.dataset.adminRemoveUser)});
    $$("[data-company-approve]").forEach(b=>b.onclick=()=>decideCompany(b.dataset.companyApprove,true));$$("[data-company-reject]").forEach(b=>b.onclick=()=>decideCompany(b.dataset.companyReject,false));
    $$("[data-company-suspend]").forEach(b=>b.onclick=()=>adminSetCompanyStatus(b.dataset.companySuspend,"suspended"));
    $$("[data-company-restore]").forEach(b=>b.onclick=()=>adminSetCompanyStatus(b.dataset.companyRestore,"approved"));
    $$("[data-company-delete]").forEach(b=>b.onclick=()=>{if(confirm("هل أنت متأكد من حذف الشركة نهائياً؟ سيتم حذف بياناتها المرتبطة."))adminDeleteCompany(b.dataset.companyDelete)});
  }
  async function adminRemoveUser(id){const {error}=await sb.rpc("admin_remove_member",{p_user_id:id});if(error)return toast(error.message);toast("تمت إزالة المستخدم من الشركة");renderAdmin()}
  async function adminSetCompanyStatus(id,status){const {error}=await sb.rpc("admin_set_company_status",{p_company_id:id,p_status:status});if(error)return toast(error.message);toast("تم تحديث حالة الشركة");renderAdmin()}
  async function adminDeleteCompany(id){const {error}=await sb.rpc("admin_delete_company",{p_company_id:id});if(error)return toast(error.message);toast("تم حذف الشركة");renderAdmin()}
  async function decideCompany(id,approve){const {error}=await sb.rpc("decide_company_account",{p_company_id:id,p_approve:approve});if(error)return toast(error.message);toast(approve?"تم تفعيل الشركة":"تم رفض الطلب");renderAdmin()}
  function downloadCSV(filename,rows){const csv="\uFEFF"+rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));a.download=filename;a.click();URL.revokeObjectURL(a.href)}
  sb.auth.onAuthStateChange((_event,session)=>{if(session?.user&&!user){user=session.user;setTimeout(loadSession,0)}else if(!session){user=null;setView("authView")}});
  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
  loadSession();
})();
