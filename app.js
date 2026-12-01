(() => {
"use strict";
const C = window.BAYAN_CONFIG || {};
const $ = id => document.getElementById(id);
const industries = ["مقاولات وإنشاءات","تطوير عقاري","هندسة واستشارات","تشطيبات وديكور","صيانة وتشغيل","تجارة عامة","تجارة إلكترونية","بيع بالتجزئة","بيع بالجملة","استيراد وتصدير","توزيع ومخازن","تصنيع وإنتاج","أغذية ومشروبات","مطاعم ومقاهي","فنادق وضيافة","نقل ولوجستيات","شحن وتوصيل","سيارات وورش","تقنية معلومات","برمجة وتطوير برمجيات","اتصالات","تسويق وإعلان","إعلام وإنتاج","تعليم وتدريب","رعاية صحية","صيدليات","خدمات مالية ومحاسبة","استشارات إدارية","موارد بشرية وتوظيف","محاماة وخدمات قانونية","سياحة وسفر","تنظيم فعاليات","زراعة ومزارع","طاقة ومرافق","أمن وحراسة","تنظيف وخدمات منزلية","عقارات ووساطة","تصميم وإبداع","خدمات هندسية","خدمات مهنية","منظمات غير ربحية","خدمات حكومية","رياضة ولياقة","تجميل وعناية","ملابس وأزياء","أثاث ومفروشات","مواد بناء","تعدين وصناعة ثقيلة","خدمات أعمال","أخرى"];
const db = window.supabase && C.SUPABASE_URL && C.SUPABASE_ANON_KEY ? window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY) : null;
let currentUser=null, profile=null, company=null, membership=null, isPlatformAdmin=false;
function toast(msg){$("toast").textContent=msg;$("toast").classList.remove("hidden");setTimeout(()=>$("toast").classList.add("hidden"),4000)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setAuthTab(tab){document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.auth===tab));$("loginForm").classList.toggle("hidden",tab!=="login");$("signupForm").classList.toggle("hidden",tab!=="signup")}
function showWorkspace(on){$("authView").classList.toggle("hidden",on);$("workspace").classList.toggle("hidden",!on);$("logoutBtn").classList.toggle("hidden",!on)}
function showContact(){window.open(C.ADMIN_CONTACT_URL||"https://ah13-ar.com","_blank","noopener")}
function fillIndustries(filter=""){const sel=$("industry");sel.innerHTML="";industries.filter(x=>x.includes(filter)).forEach(x=>{const o=document.createElement("option");o.value=x;o.textContent=x;sel.append(o)});if(!sel.options.length){const o=document.createElement("option");o.value="";o.textContent="لا توجد نتائج";sel.append(o)}}
function ownerMode(){const v=document.querySelector('[name="accountType"]:checked')?.value||"owner";$("ownerFields").classList.toggle("hidden",v!=="owner");$("employeeFields").classList.toggle("hidden",v!=="employee");$("ownerName").required=v==="owner";$("companyAddress").required=v==="owner";$("joinCode").required=v==="employee";$("employeeName").required=v==="employee"}
async function loadSession(){
 if(!db){showWorkspace(false);toast("أضف إعدادات Supabase الصحيحة في config.js ثم حدّث الصفحة.");return}
 const {data:{session}}=await db.auth.getSession(); if(!session){showWorkspace(false);return}
 currentUser=session.user;
 const {data:p,error}=await db.from("profiles").select("*").eq("id",currentUser.id).maybeSingle();
 if(error){toast(error.message);return}
 profile=p;isPlatformAdmin=(currentUser.email||"").toLowerCase()===(C.ADMIN_EMAIL||"").toLowerCase() || p?.role==="platform_admin";
 if(p?.company_id){const {data:c}=await db.from("companies").select("*").eq("id",p.company_id).maybeSingle();company=c}
 const {data:m}=await db.from("memberships").select("*").eq("user_id",currentUser.id).maybeSingle();membership=m;
 showWorkspace(true);$("logoutBtn").classList.remove("hidden");$("welcomeText").textContent=`مرحباً ${p?.full_name||currentUser.email}`;$("accountStatus").textContent=isPlatformAdmin?"مدير المنصة":p?.status==="active"?"حساب نشط":"بانتظار التفعيل";
 document.querySelectorAll(".platform-only").forEach(x=>x.classList.toggle("hidden",!isPlatformAdmin));
 if(p?.status!=="active"&&!isPlatformAdmin){$("pendingNotice").textContent="طلبك قيد المراجعة. سيتم تفعيل الحساب بعد موافقة الجهة المسؤولة."; $("pendingNotice").classList.remove("hidden")}else $("pendingNotice").classList.add("hidden");
 renderView("overview");
}
async function signup(e){
 e.preventDefault();if(!db)return toast("إعداد Supabase غير مكتمل.");
 const type=document.querySelector('[name="accountType"]:checked').value,email=$("signupEmail").value.trim(),password=$("signupPassword").value;
 const {data,error}=await db.auth.signUp({email,password,options:{data:{full_name:type==="owner"?$("ownerName").value.trim():$("employeeName").value.trim(),account_type:type}}});
 if(error)return toast(error.message);
 if(!data.user)return toast("لم يتم إنشاء المستخدم. تحقق من إعدادات المصادقة.");
 if(!data.session){toast("تم إنشاء الحساب. أكّد بريدك الإلكتروني ثم سجّل الدخول؛ في نسخة البداية عطّل تأكيد البريد مؤقتاً لاختبار إكمال طلب الشركة/الانضمام.");return;}
 // ملف المستخدم يُنشأ تلقائياً بواسطة trigger داخل قاعدة البيانات.
 if(type==="owner"){
  const {error:ce}=await db.from("companies").insert({owner_id:data.user.id,name:$("companyName").value.trim()||"شركة جديدة",logo_url:$("companyLogo").value.trim()||null,country:$("country").value,address:$("companyAddress").value.trim(),industry:$("industry").value==="أخرى"?$("otherIndustry").value:$("industry").value,has_supervisors:$("hasSupervisors").value==="yes",status:"pending"});
  if(ce)toast("تعذر إرسال طلب الشركة: "+ce.message);else toast("تم استلام طلب الشركة، انتظر موافقة الأدمن.");
 }else{
  const {error:je}=await db.rpc("request_employee_join",{p_join_code:$("joinCode").value,p_full_name:$("employeeName").value.trim(),p_job_role:$("employeeRole").value,p_country:$("employeeCountry").value,p_national_id:$("nationalId").value.trim(),p_phone_code:$("phoneCode").value,p_phone:$("employeePhone").value.trim(),p_whatsapp:$("employeeWhatsapp").value.trim()});
  if(je)toast("تم إنشاء الحساب لكن تعذر إرسال طلب الانضمام: "+je.message);else toast("تم إرسال طلب الانضمام لصاحب الشركة للموافقة.");
 }
 $("signupForm").reset();setAuthTab("login");
 if(!data.session)toast("قد تحتاج إلى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.");
}
async function login(e){e.preventDefault();if(!db)return toast("إعداد Supabase غير مكتمل.");const {error}=await db.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error)return toast(error.message);await loadSession()}
async function logout(){if(db)await db.auth.signOut();currentUser=profile=company=membership=null;showWorkspace(false);setAuthTab("login")}
function cardStat(label,value){return `<div class="stat-card"><span>${label}</span><strong>${value}</strong></div>`}
function panel(title,body,extra=""){return `<div class="panel"><div class="panel-head"><h3>${title}</h3>${extra}</div>${body}</div>`}
async function renderView(view){
 const titles={overview:"الرئيسية",employees:"الموظفون والفرق",tasks:"المهام والمشاريع",attendance:"الحضور والانصراف",leaves:"الإجازات والسلف",payroll:"الرواتب",reports:"التقارير",settings:"إعدادات الشركة",platform:"إدارة المنصة"};
 $("pageTitle").textContent=titles[view]||"الرئيسية";
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 if(view==="platform"&&!isPlatformAdmin){$("viewContent").innerHTML='<div class="notice">غير مصرح لك بالوصول.</div>';return}
 if(!profile?.company_id&&!isPlatformAdmin){$("viewContent").innerHTML=panel("حسابك",'<div class="empty">لا توجد شركة مرتبطة بحسابك حالياً. انتظر اعتماد طلب الشركة أو تواصل مع الأدمن.</div>');return}
 let html="";
 if(view==="overview"){
  html=`<div class="stats-grid">${cardStat("الشركة",esc(company?.name||"إدارة المنصة"))}${cardStat("الدولة",company?.country==="EG"?"مصر":"السعودية")}${cardStat("نوع النشاط",esc(company?.industry||"—"))}${cardStat("حالة الحساب",esc(profile?.status||"—"))}</div>`;
  html+=panel("مساحة العمل","<p class='muted'>من هنا تتابع فريقك والمهام والطلبات والعمليات اليومية. تتوفر الوحدات الأساسية بعد إعداد صلاحيات شركتك.</p><div class='action-row'><button class='btn btn-primary' data-go='employees'>إدارة الموظفين</button><button class='btn btn-outline' data-go='tasks'>عرض المهام</button></div>");
  html+=panel("تنبيه مهم","<p class='muted'>بيان يساعدك على تنظيم العمليات، لكنه لا يحل محل أنظمة الرواتب والضرائب الرسمية أو متطلبات الامتثال في بلدك.</p>");
 } else if(view==="employees"){
  html+=panel("فريق العمل",`<div class="action-row"><button class="btn btn-primary" id="generateCode">إنشاء / عرض كود الانضمام</button><button class="btn btn-outline" id="refreshEmployees">تحديث القائمة</button></div><p id="joinCodeDisplay" class="muted"></p><div id="employeeTable" class="empty">جار تحميل الموظفين…</div>`);
  setTimeout(loadEmployees,0);
 } else if(view==="tasks"){
  html+=panel("المهام والمشاريع",'<div class="empty">إدارة المهام، تعيين المسؤول، الأولوية، تاريخ الاستحقاق، ومتابعة الإنجاز — سيتم ربط العمليات بقاعدة البيانات في مرحلة التهيئة التالية.</div>');
 } else if(view==="attendance"){
  html+=panel("الحضور والانصراف",'<div class="empty">سجلات الحضور والانصراف، الورديات، التأخير، والعمل الإضافي. فعّل سياسات شركتك قبل الاعتماد على السجلات.</div>');
 } else if(view==="leaves"){
  html+=panel("الإجازات والسلف",'<div class="empty">طلبات الإجازة، أرصدة الإجازات، طلبات السلف، وجدول السداد مع سجل موافقات قابل للتدقيق.</div>');
 } else if(view==="payroll"){
  html+=panel("الرواتب",'<div class="notice">لا تُرسل تحويلات مالية من هذه النسخة. راجع بيانات الرواتب والخصومات والاستقطاعات واعتمدها وفق أنظمة بلدك.</div><div class="empty">إدارة مكونات الراتب، البدلات، الخصومات، مسيرات الرواتب، وكشوف الرواتب.</div>');
 } else if(view==="reports"){
  html+=panel("التقارير والتحليلات",'<div class="empty">تقارير القوى العاملة والتكاليف والحضور والإنتاجية والمهام.</div>');
 } else if(view==="settings"){
  html+=panel("بيانات الشركة",`<p><b>${esc(company?.name||"—")}</b></p><p class="muted">${esc(company?.address||"")}</p><p>الدولة: ${company?.country==="EG"?"مصر":"السعودية"}</p><p>النشاط: ${esc(company?.industry||"—")}</p><p class="muted tiny">كود الانضمام لا يظهر إلا لصاحب الشركة أو من فوّضه بصلاحية إدارة الفريق.</p>`);
 } else if(view==="platform"){
  html+=panel("طلبات الشركات",'<div id="companyRequests" class="empty">جار تحميل الطلبات…</div>');setTimeout(loadCompanyRequests,0);
 }
 $("viewContent").innerHTML=html;
 $("viewContent").querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>renderView(b.dataset.go));
 const gen=$("generateCode");if(gen)gen.onclick=generateJoinCode;const ref=$("refreshEmployees");if(ref)ref.onclick=loadEmployees;
}
async function generateJoinCode(){const {data,error}=await db.rpc("owner_get_join_code");if(error)return toast(error.message);$("joinCodeDisplay").textContent="كود الانضمام: "+data+" — شاركه مع الموظفين فقط."; }
async function loadEmployees(){
 const box=$("employeeTable");if(!box)return;
 const {data,error}=await db.from("memberships").select("id,user_id,job_role,status,created_at,profiles(full_name,email)").eq("company_id",profile.company_id);
 if(error){box.textContent=error.message;return}
 if(!data?.length){box.innerHTML='<div class="empty">لا يوجد موظفون مسجلون بعد.</div>';return}
 box.innerHTML=`<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>${data.map(x=>`<tr><td>${esc(x.profiles?.full_name||"—")}</td><td>${esc(x.profiles?.email||"")}</td><td>${esc(x.job_role||"موظف")}</td><td><span class="tag">${esc(x.status)}</span></td><td>${x.status==="pending"?`<button class="btn btn-outline" data-approve="${x.id}">موافقة</button>`:"—"}</td></tr>`).join("")}</tbody></table></div>`;
 box.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{const {error}=await db.rpc("owner_review_membership",{p_membership_id:b.dataset.approve,p_approve:true});if(error)toast(error.message);else{toast("تمت الموافقة");loadEmployees()}});
}
async function loadCompanyRequests(){const box=$("companyRequests");if(!box)return;const {data,error}=await db.from("companies").select("id,name,country,industry,status,created_at").eq("status","pending").order("created_at");if(error){box.textContent=error.message;return}if(!data?.length){box.innerHTML='<div class="empty">لا توجد طلبات معلقة حالياً.</div>';return}box.innerHTML=`<div class="table-wrap"><table><thead><tr><th>الشركة</th><th>الدولة</th><th>النشاط</th><th>إجراء</th></tr></thead><tbody>${data.map(c=>`<tr><td>${esc(c.name)}</td><td>${c.country==="EG"?"مصر":"السعودية"}</td><td>${esc(c.industry)}</td><td><button class="btn btn-primary" data-company="${c.id}">اعتماد</button></td></tr>`).join("")}</tbody></table></div>`;box.querySelectorAll("[data-company]").forEach(b=>b.onclick=async()=>{const {error}=await db.rpc("platform_review_company",{p_company_id:b.dataset.company,p_approve:true});if(error)toast(error.message);else{toast("تم اعتماد الشركة");loadCompanyRequests()}})}
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>setAuthTab(b.dataset.auth));
document.querySelectorAll("[data-eye]").forEach(b=>b.onclick=()=>{const i=$(b.dataset.eye);i.type=i.type==="password"?"text":"password"});
document.querySelectorAll('[name="accountType"]').forEach(x=>x.onchange=ownerMode);
$("industrySearch").oninput=e=>fillIndustries(e.target.value);$("industry").onchange=()=>{$("otherIndustryWrap").classList.toggle("hidden",$("industry").value!=="أخرى");$("otherIndustry").required=$("industry").value==="أخرى"};
$("signupForm").onsubmit=signup;$("loginForm").onsubmit=login;$("logoutBtn").onclick=logout;$("contactActivation").onclick=showContact;$("contactProblem").onclick=showContact;
$("menuBtn").onclick=()=>{$("sidebar").classList.toggle("open");$("drawerBackdrop").classList.toggle("hidden")};$("drawerBackdrop").onclick=()=>{$("sidebar").classList.remove("open");$("drawerBackdrop").classList.add("hidden")};
$("themeBtn").onclick=()=>{document.body.classList.toggle("dark");localStorage.setItem("bayan-theme",document.body.classList.contains("dark")?"dark":"light")};
if(localStorage.getItem("bayan-theme")==="dark")document.body.classList.add("dark");
$("notifyBtn").onclick=()=>toast("لا توجد إشعارات جديدة.");$("quickAdd").onclick=()=>renderView("employees");
document.querySelectorAll(".nav-item").forEach(b=>b.onclick=()=>{renderView(b.dataset.view);$("sidebar").classList.remove("open");$("drawerBackdrop").classList.add("hidden")});
fillIndustries();ownerMode();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
if(db){db.auth.onAuthStateChange(()=>setTimeout(loadSession,0));loadSession()}else showWorkspace(false);
})();
