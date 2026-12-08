const $ = id => document.getElementById(id);
let state = null, activePage = 'dashboard', chartRange = 'day', alertFilter = 'الكل';
let historyFilter = {from:'', to:''}, refreshTimer = null;
const titles = {dashboard:'لوحة التحكم',readings:'القراءات المباشرة',charts:'الرسوم البيانية',history:'سجل القراءات',alerts:'التنبيهات',devices:'الأجهزة والحساسات',settings:'إعدادات النظام'};
const safe = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = (v,d=1) => Number(v || 0).toFixed(d);
const dateText = v => v ? new Date(String(v).replace(' ','T')).toLocaleString('ar-SA',{dateStyle:'short',timeStyle:'short'}) : '—';
const api = async (action, method='GET', body=null) => {
  const options = {method,headers:{'Content-Type':'application/json'}};
  if (body !== null) options.body = JSON.stringify(body);
  const response = await fetch('api.php?action='+encodeURIComponent(action),options);
  const data = await response.json().catch(()=>({error:'تعذر قراءة استجابة الخادم'}));
  if (!response.ok) throw new Error(data.error || 'حدث خطأ في الطلب');
  return data;
};
function toast(message) {
  const el=$('toast'); el.textContent=message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2600);
}
function pageHead(title,sub) {
  return `<div class="page-head"><div><span class="eyebrow">نظرة عامة</span><h1>${title}</h1><p>${sub}</p></div></div>`;
}
function inRange(value,min,max) { return Number(value)>=Number(min) && Number(value)<=Number(max); }
function statusPill(ok) { return `<span class="pill ${ok?'':'alert'}">${ok?'طبيعي':'تنبيه'}</span>`; }
function metric(title,value,unit,icon,kind,note,ok) {
  return `<section class="metric"><div class="metric-top"><span>${title}</span><span class="metric-icon ${kind}">${icon}</span></div><div class="metric-value">${value} <small>${unit}</small></div><div class="metric-foot"><span class="${ok?'good':'bad'}">${note}</span><span>تحديث تلقائي</span></div></section>`;
}
function deviceRow(icon,name,desc,active) {
  return `<div class="device-row"><span class="device-icon">${icon}</span><div class="device-copy"><b>${safe(name)}</b><small>${safe(desc)}</small></div><span class="device-state" style="color:${active?'var(--green)':'var(--red)'}">${active?'● نشط':'● متوقف'}</span></div>`;
}
function readingsTable(rows) {
  if (!rows?.length) return '<div class="empty">لا توجد قراءات مسجلة حتى الآن</div>';
  let out='<div class="table-wrap"><table><thead><tr><th>التاريخ والوقت</th><th>درجة الحرارة</th><th>الرطوبة</th><th>مؤشر الدخان</th><th>الحالة</th><th>المصدر</th></tr></thead><tbody>';
  rows.forEach(r=>{
    const ok=inRange(r.temperature,state.settings.temp_min,state.settings.temp_max)&&inRange(r.humidity,state.settings.humidity_min,state.settings.humidity_max)&&Number(r.smoke_level)<=Number(state.settings.smoke_max);
    out+=`<tr><td>${dateText(r.recorded_at)}</td><td>${num(r.temperature)} °C</td><td>${num(r.humidity,0)} %</td><td>${num(r.smoke_level)} وحدة</td><td>${statusPill(ok)}</td><td>${safe(r.source||'حساس افتراضي')}</td></tr>`;
  });
  return out+'</tbody></table></div>';
}
function chartSvg(rows,key,color) {
  if (!rows?.length) return '<div class="empty">لا توجد بيانات كافية للرسم البياني</div>';
  const vals=rows.map(r=>Number(r[key])||0); let min=Math.min(...vals),max=Math.max(...vals);
  if(min===max){min-=2;max+=2;}
  const w=800,h=220,left=34,right=18,top=16,bottom=28,plotW=w-left-right,plotH=h-top-bottom;
  const points=vals.map((v,i)=>({x:left+(vals.length===1?plotW/2:i*plotW/(vals.length-1)),y:top+(max-v)/(max-min)*plotH}));
  const line=points.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
  const area=line+' L '+points.at(-1).x+' '+(top+plotH)+' L '+points[0].x+' '+(top+plotH)+' Z';
  const grid=[0,1,2,3].map(i=>{const y=top+i*plotH/3;return `<line class="chart-grid" x1="${left}" y1="${y}" x2="${w-right}" y2="${y}"/>`;}).join('');
  const dots=points.map(p=>`<circle class="chart-point" cx="${p.x}" cy="${p.y}" r="3.8"/>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="رسم بياني"><defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".22"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area" d="${area}"/><path class="chart-line" style="stroke:${color}" d="${line}"/>${dots}<text class="chart-label" x="${left}" y="${h-7}">${safe(dateText(rows[0].recorded_at))}</text><text class="chart-label" text-anchor="end" x="${w-right}" y="${h-7}">${safe(dateText(rows.at(-1).recorded_at))}</text></svg>`;
}
function gauge(title,value,unit,min,max) {
  const pct=Math.max(0,Math.min(1,(Number(value)-Number(min))/(Number(max)-Number(min)||1))),dash=(pct*251.3).toFixed(1),ok=inRange(value,min,max);
  return `<section class="panel gauge-card"><div class="gauge-title">${title}</div><svg class="gauge-svg" viewBox="0 0 200 120"><path class="gauge-bg" d="M20 105 A80 80 0 0 1 180 105"/><path class="gauge-progress" stroke-dasharray="${dash} 251.3" d="M20 105 A80 80 0 0 1 180 105"/><text class="gauge-number" x="100" y="91" text-anchor="middle">${num(value,title==='الرطوبة'?0:1)}</text><text class="gauge-unit" x="100" y="108" text-anchor="middle">${unit}</text></svg><div class="gauge-range"><span>${min}</span><span>النطاق الطبيعي</span><span>${max}</span></div><div class="gauge-state ${ok?'good':'bad'}">${ok?'ضمن النطاق الطبيعي':'خارج النطاق الطبيعي'}</div></section>`;
}
function dashboard() {
  const s=state.settings,l=state.latest||{},t=Number(l.temperature||0),h=Number(l.humidity||0),sm=Number(l.smoke_level||0);
  const ok=inRange(t,s.temp_min,s.temp_max)&&inRange(h,s.humidity_min,s.humidity_max)&&sm<=Number(s.smoke_max);
  const recent=(state.readings||[]).slice(0,8);
  return pageHead('لوحة التحكم الرئيسية','متابعة حالة غرفة الخوادم وأجهزة الشبكة المركزية.')+
  `<div class="metrics">${metric('درجة الحرارة',num(t),'°C','♨','',inRange(t,s.temp_min,s.temp_max)?'ضمن النطاق':'خارج النطاق',inRange(t,s.temp_min,s.temp_max))}${metric('الرطوبة',num(h,0),'%','◉','purple',inRange(h,s.humidity_min,s.humidity_max)?'ضمن النطاق':'خارج النطاق',inRange(h,s.humidity_min,s.humidity_max))}${metric('مؤشر الدخان',num(sm),'وحدة','≋','orange',sm<=s.smoke_max?'طبيعي':'يتجاوز الحد',sm<=s.smoke_max)}</div>
  <div class="two-col"><section class="panel"><div class="panel-head"><div><h2>حالة الغرفة</h2><div class="panel-sub">ملخص المؤشرات البيئية في غرفة الخوادم</div></div>${statusPill(ok)}</div><div class="room-status ${ok?'':'alert'}">${ok?'✓ جميع المؤشرات ضمن الحدود المحددة':'⚠ يوجد مؤشر خارج النطاق الطبيعي'}</div><div class="info-row"><span>آخر تحديث</span><b>${dateText(l.recorded_at)}</b></div><div class="info-row"><span>موقع الغرفة</span><b>${safe(s.room_name)}</b></div><div class="info-row"><span>متوسط الحرارة اليوم</span><b>${num(state.avgTemp)} °C</b></div><div class="info-row"><span>مصدر القراءات</span><b>حساسات افتراضية للمشروع</b></div></section>
  <section class="panel"><div class="panel-head"><div><h2>حالة الأجهزة</h2><div class="panel-sub">الأجهزة والحساسات المسجلة بالنظام</div></div><span class="pill info">تجريبي</span></div>${(state.devices||[]).slice(0,4).map(d=>deviceRow('▣',d.name,d.location,d.is_active==1)).join('')}</section></div>
  <section class="panel"><div class="panel-head"><div><h2>منحنى القراءات الأخيرة</h2><div class="panel-sub">تغير درجة الحرارة خلال آخر القراءات</div></div><button class="btn btn-light" data-go="charts">عرض الرسوم البيانية</button></div><div class="chart-wrap">${chartSvg(recent.slice().reverse(),'temperature','#c52d65')}</div></section>
  <section class="panel"><div class="panel-head"><div><h2>أحدث القراءات</h2><div class="panel-sub">آخر القراءات المحفوظة في قاعدة البيانات</div></div><button class="btn btn-light" data-go="history">عرض السجل</button></div>${readingsTable(recent.slice(0,5))}</section>`;
}
function readingsPage() {
  const l=state.latest||{},s=state.settings;
  return pageHead('القراءات المباشرة','عرض آخر قراءة لحساسات الحرارة والرطوبة ومؤشر الدخان.')+
  `<div class="gauge-grid">${gauge('درجة الحرارة',l.temperature||0,'°C',s.temp_min,s.temp_max)}${gauge('الرطوبة',l.humidity||0,'%',s.humidity_min,s.humidity_max)}</div>
  <section class="panel"><div class="panel-head"><div><h2>إضافة قراءة تجريبية</h2><div class="panel-sub">إضافة قراءة مولدة من الحساسات الافتراضية وحفظها في قاعدة البيانات</div></div></div><div class="reading-actions"><button class="btn btn-primary" id="randomReading">＋ إضافة قراءة تجريبية</button><button class="btn btn-light" id="toggleManual">إدخال قراءة يدوية</button></div>
  <form id="manualForm" class="hidden" style="margin-top:17px"><div class="manual-grid"><div class="field"><label>درجة الحرارة (°C)</label><input name="temperature" type="number" min="-10" max="80" step=".1" value="23.6" required></div><div class="field"><label>الرطوبة (%)</label><input name="humidity" type="number" min="0" max="100" step="1" value="45" required></div><div class="field"><label>مؤشر الدخان (وحدة)</label><input name="smoke_level" type="number" min="0" max="100" step=".1" value="2.5" required></div></div><button class="btn btn-primary" style="margin-top:12px" type="submit">حفظ القراءة</button></form></section>
  <section class="panel"><div class="panel-head"><div><h2>أحدث القراءات</h2><div class="panel-sub">يتم تحديث هذه البيانات تلقائياً</div></div></div>${readingsTable((state.readings||[]).slice(0,12))}</section>`;
}
function filteredReadings() {
  const days=chartRange==='day'?1:chartRange==='week'?7:30,now=Date.now();
  return (state.readings||[]).filter(r=>now-new Date(String(r.recorded_at).replace(' ','T')).getTime()<=days*86400000);
}
function chartsPage() {
  const rows=filteredReadings(),label=chartRange==='day'?'آخر 24 ساعة':chartRange==='week'?'آخر 7 أيام':'آخر 30 يوماً';
  return pageHead('الرسوم البيانية','تحليل تغير درجات الحرارة والرطوبة خلال فترات زمنية مختلفة.')+
  `<div class="tabs">${[['day','يوم'],['week','أسبوع'],['month','شهر']].map(x=>`<button class="tab ${chartRange===x[0]?'active':''}" data-range="${x[0]}">${x[1]}</button>`).join('')}</div>
  <section class="panel"><div class="panel-head"><div><h2>درجة الحرارة (°C)</h2><div class="panel-sub">${label}</div></div></div><div class="chart-wrap">${chartSvg(rows.slice().reverse(),'temperature','#c52d65')}</div></section>
  <section class="panel"><div class="panel-head"><div><h2>الرطوبة (%)</h2><div class="panel-sub">${label}</div></div></div><div class="chart-wrap">${chartSvg(rows.slice().reverse(),'humidity','#7958a8')}</div></section>`;
}
function historyTableHtml() {
  let rows=state.readings||[];
  if(historyFilter.from) rows=rows.filter(r=>String(r.recorded_at).slice(0,10)>=historyFilter.from);
  if(historyFilter.to) rows=rows.filter(r=>String(r.recorded_at).slice(0,10)<=historyFilter.to);
  return readingsTable(rows);
}
function historyPage() {
  return pageHead('سجل القراءات','استعراض القراءات السابقة والبحث حسب التاريخ.')+
  `<section class="panel"><div class="filters"><div class="field"><label>من تاريخ</label><input type="date" id="fromDate" value="${historyFilter.from}"></div><div class="field"><label>إلى تاريخ</label><input type="date" id="toDate" value="${historyFilter.to}"></div><button class="btn btn-primary" id="applyHistory">بحث</button><button class="btn btn-light" id="clearHistory">إعادة تعيين</button><button class="btn btn-soft" id="exportCsv">تصدير CSV</button></div><div id="historyResults">${historyTableHtml()}</div></section>`;
}
function alertsPage() {
  const all=state.alerts||[];
  const rows=alertFilter==='الكل'?all:all.filter(a=>alertFilter==='جديدة'?a.status==='جديد':alertFilter==='تحذيرات'?a.severity==='تحذير':a.severity==='معلومة');
  return pageHead('التنبيهات','متابعة التنبيهات الناتجة عن تجاوز الحدود المحددة.')+
  `<div class="tabs">${['الكل','جديدة','تحذيرات','معلومات'].map(x=>`<button class="tab ${alertFilter===x?'active':''}" data-alert-filter="${x}">${x}</button>`).join('')}</div>
  <section class="panel"><div class="panel-head"><div><h2>قائمة التنبيهات</h2><div class="panel-sub">عدد التنبيهات الجديدة: ${Number(state.alertCount||0)}</div></div><button class="btn btn-primary" id="markAllAlerts">تحديد الكل كمقروء</button></div>
  ${rows.length?rows.map(a=>`<article class="alert-item"><div class="alert-symbol ${a.severity==='تحذير'?'red':''}">${a.severity==='تحذير'?'!':'i'}</div><div class="alert-copy"><b>${safe(a.title)}　${a.status==='جديد'?'<span class="pill alert">جديد</span>':'<span class="pill">تمت المراجعة</span>'}</b><p>${safe(a.message)}</p><small>${dateText(a.created_at)}</small></div></article>`).join(''):'<div class="empty">لا توجد تنبيهات في هذا التصنيف</div>'}</section>`;
}
function devicesPage() {
  const ds=state.devices||[];
  return pageHead('الأجهزة والحساسات','تعريف مكونات النظام وحالة الاتصال التجريبية.')+
  `<section class="panel"><div class="panel-head"><div><h2>الأجهزة المسجلة</h2><div class="panel-sub">هذه المحاكاة تمثل الحساسات المقترحة للمشروع ولا تعني وجود أجهزة فعلية متصلة</div></div><span class="pill info">محاكاة برمجية</span></div>
  ${ds.map(d=>`<div class="device-row"><span class="device-icon">▣</span><div class="device-copy"><b>${safe(d.name)}</b><small>${safe(d.kind)} — ${safe(d.location)} — ${safe(d.source)}</small></div><span class="device-state">${Number(d.is_active)?'● نشط':'● متوقف'}</span></div>`).join('')}</section>
  <section class="panel"><h2>آلية عمل الحساسات الافتراضية</h2><div class="panel-sub" style="margin-top:8px;line-height:2">يقوم النظام بتوليد قراءات تجريبية لدرجة الحرارة والرطوبة ومؤشر الدخان وفق فترة التحديث المحددة، ثم يحفظها في قاعدة البيانات ويقارنها بحدود التنبيه. يمكن لاحقاً ربط حساس فعلي مثل DHT22 أو BME280 بوحدة ESP32 وإرسال القراءة إلى نقطة استقبال النظام.</div></section>`;
}
function settingsPage() {
  const s=state.settings;
  return pageHead('إعدادات النظام','تعديل بيانات الغرفة وحدود التشغيل والتنبيه.')+
  `<section class="panel"><form id="settingsForm"><div class="settings-grid">
  <div class="field full"><label>اسم الموقع</label><input name="room_name" maxlength="180" value="${safe(s.room_name)}" required></div>
  <div class="field"><label>الحد الأدنى لدرجة الحرارة (°C)</label><input name="temp_min" type="number" step=".1" value="${s.temp_min}" required></div>
  <div class="field"><label>الحد الأعلى لدرجة الحرارة (°C)</label><input name="temp_max" type="number" step=".1" value="${s.temp_max}" required></div>
  <div class="field"><label>الحد الأدنى للرطوبة (%)</label><input name="humidity_min" type="number" min="0" max="100" value="${s.humidity_min}" required></div>
  <div class="field"><label>الحد الأعلى للرطوبة (%)</label><input name="humidity_max" type="number" min="0" max="100" value="${s.humidity_max}" required></div>
  <div class="field"><label>حد التنبيه لمؤشر الدخان</label><input name="smoke_max" type="number" min="0" max="100" step=".1" value="${s.smoke_max}" required></div>
  <div class="field"><label>فترة تحديث القراءات</label><select name="refresh_seconds">${[5,10,15,30,60,120,300].map(v=>`<option value="${v}" ${Number(s.refresh_seconds)===v?'selected':''}>كل ${v} ثانية</option>`).join('')}</select></div>
  </div><div class="settings-actions"><button class="btn btn-primary" type="submit">حفظ الإعدادات</button><span id="settingsMessage" class="panel-sub"></span></div></form></section>`;
}
function render() {
  if(!state)return;
  const pages={dashboard,readings:readingsPage,charts:chartsPage,history:historyPage,alerts:alertsPage,devices:devicesPage,settings:settingsPage};
  $('crumb').textContent='الرئيسية / '+titles[activePage];
  document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===activePage));
  $('content').innerHTML=pages[activePage]();
}
async function loadState() {
  state=await api('state');
  render();
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(()=>loadState().catch(e=>toast(e.message)),Math.max(5,Number(state.settings.refresh_seconds)||15)*1000);
}
function go(page) {
  activePage=page;$('sidebar').classList.remove('open');$('overlay').classList.remove('show');render();
}
async function addRandom(btn) {
  if(btn){btn.disabled=true;btn.textContent='جارٍ إضافة القراءة...';}
  try{await api('reading','POST',{});await loadState();toast('تمت إضافة القراءة التجريبية وحفظها');}
  catch(e){toast(e.message);}
  finally{if(btn){btn.disabled=false;btn.textContent='＋ إضافة قراءة تجريبية';}}
}
function exportCsv() {
  let rows=state.readings||[];
  if(historyFilter.from)rows=rows.filter(r=>String(r.recorded_at).slice(0,10)>=historyFilter.from);
  if(historyFilter.to)rows=rows.filter(r=>String(r.recorded_at).slice(0,10)<=historyFilter.to);
  const lines=[['التاريخ والوقت','درجة الحرارة °C','الرطوبة %','مؤشر الدخان','المصدر'].join(','),
    ...rows.map(r=>[r.recorded_at,r.temperature,r.humidity,r.smoke_level,'"'+String(r.source||'').replace(/"/g,'""')+'"'].join(','))];
  const blob=new Blob(['\uFEFF'+lines.join('\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='server-room-readings.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
$('menuBtn').addEventListener('click',()=>{$('sidebar').classList.toggle('open');$('overlay').classList.toggle('show');});
$('overlay').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('overlay').classList.remove('show');});
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
$('content').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go){go(b.dataset.go);return;}
  if(b.id==='randomReading')await addRandom(b);
  if(b.id==='toggleManual')$('manualForm').classList.toggle('hidden');
  if(b.dataset.range){chartRange=b.dataset.range;render();}
  if(b.dataset.alertFilter){alertFilter=b.dataset.alertFilter;render();}
  if(b.id==='applyHistory'){historyFilter={from:$('fromDate').value,to:$('toDate').value};$('historyResults').innerHTML=historyTableHtml();}
  if(b.id==='clearHistory'){historyFilter={from:'',to:''};render();}
  if(b.id==='exportCsv')exportCsv();
  if(b.id==='markAllAlerts'){try{await api('read_alerts','POST',{});await loadState();toast('تم تحديث حالة التنبيهات');}catch(err){toast(err.message);}}
});
$('content').addEventListener('submit',async e=>{
  if(e.target.id==='manualForm'){
    e.preventDefault();const d=Object.fromEntries(new FormData(e.target).entries());
    try{await api('reading','POST',{temperature:Number(d.temperature),humidity:Number(d.humidity),smoke_level:Number(d.smoke_level),manual:true});await loadState();toast('تم حفظ القراءة اليدوية');}
    catch(err){toast(err.message);}
  }
  if(e.target.id==='settingsForm'){
    e.preventDefault();const d=Object.fromEntries(new FormData(e.target).entries());
    try{await api('settings','PUT',d);await loadState();toast('تم حفظ الإعدادات بنجاح');}
    catch(err){$('settingsMessage').textContent=err.message;toast(err.message);}
  }
});
setInterval(()=>$('clock').textContent=new Date().toLocaleString('ar-SA',{dateStyle:'medium',timeStyle:'short'}),1000);
loadState().catch(e=>{$('content').innerHTML=`<section class="panel"><h2>تعذر تحميل بيانات النظام</h2><div class="panel-sub">${safe(e.message)}</div><p class="panel-sub">تأكد من تشغيل XAMPP وتشغيل MySQL ثم افتح صفحة install.php مرة واحدة.</p><a class="btn btn-primary" href="install.php">تثبيت قاعدة البيانات</a></section>`;});
