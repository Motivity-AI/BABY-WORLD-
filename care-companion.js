/* Baby World — Care Companion: offline caregiver handoff and private notes. */
(function () {
  'use strict';
  if (typeof state === 'undefined' || typeof save !== 'function') return;
  const tr = (ar,en) => (typeof lang !== 'undefined' && lang === 'en') ? en : ar;
  const escText = v => typeof esc === 'function' ? esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dayKey = () => typeof todayKey === 'function' ? todayKey() : new Date().toISOString().slice(0,10);
  const ensureNotes = () => {
    if (!Array.isArray(state.careNotes)) state.careNotes=[];
    if (!Array.isArray(state.logs)) state.logs=[];
    if (!Array.isArray(state.sleeps)) state.sleeps=[];
    if (!Array.isArray(state.vaccines)) state.vaccines=[];
    if (!Array.isArray(state.allergies)) state.allergies=[];
    if (!Array.isArray(state.meds)) state.meds=[];
  };
  document.head.insertAdjacentHTML('beforeend',
    '<style>.care-card{margin-top:14px}.care-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}.care-head p{font-size:12px;color:var(--muted);line-height:1.8;margin:4px 0 0}.care-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:15px 0}.care-metric{background:#f5f8f3;border:1px solid var(--line);border-radius:15px;padding:12px;min-width:0}.care-metric span{display:block;color:var(--muted);font-size:11px}.care-metric strong{display:block;font-size:19px;margin-top:5px;overflow-wrap:anywhere}.care-actions{display:flex;gap:8px;flex-wrap:wrap}.care-note-form{display:grid;gap:9px;margin-top:12px}.care-note-form textarea{width:100%;min-height:76px;resize:vertical;border:1px solid var(--line);border-radius:13px;padding:11px;background:var(--paper);color:var(--ink)}.care-note{display:flex;gap:10px;align-items:flex-start;padding:11px 0;border-bottom:1px solid var(--line)}.care-note:last-child{border-bottom:0}.care-note .grow{flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:1.8}.care-note small{display:block;color:var(--muted);font-size:10px}.care-foot{font-size:11px;color:var(--muted);line-height:1.8;margin-top:12px}body.dark .care-metric{background:#243229;border-color:var(--line)}@media(max-width:650px){.care-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.care-head .care-actions{width:100%}.care-head .care-actions button{flex:1}}</style>'
  );
  function ensureCard() {
    let card=document.getElementById('careCompanion');
    if(card)return card;
    const anchor=document.getElementById('homeX')||document.getElementById('qlog');
    if(!anchor)return null;
    anchor.insertAdjacentHTML('afterend',
      '<section class="card care-card" id="careCompanion">'+
      '<div class="care-head"><div><h3 style="margin:0">🤝 <span id="careTitle"></span></h3><p id="careIntro"></p></div>'+
      '<div class="care-actions"><button class="btn small" id="careShare"></button><button class="btn light small" id="careCopy"></button></div></div>'+
      '<div class="care-grid" id="careMetrics"></div><div class="info" id="careNext"></div><div class="care-foot" id="carePrivacy"></div>'+
      '<div class="section-head" style="margin-top:20px"><h3 id="careNotesTitle"></h3><span id="careNotesCount"></span></div>'+
      '<div class="care-note-form"><textarea id="careNoteInput" maxlength="600" aria-label="Care note"></textarea><div class="care-actions"><button class="btn small" id="careNoteSave"></button></div></div><div id="careNotesList"></div></section>'
    );
    card=document.getElementById('careCompanion');
    card.querySelector('#careShare').addEventListener('click',shareSummary);
    card.querySelector('#careCopy').addEventListener('click',copySummary);
    card.querySelector('#careNoteSave').addEventListener('click',addNote);
    return card;
  }
  function todayData() {
    ensureNotes();
    const today=dayKey();
    const logs=state.logs.filter(x=>{
      const d=new Date(x.time);
      return !Number.isNaN(d.getTime()) && (d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))===today;
    });
    const count=k=>logs.filter(x=>x.k===k).length;
    const sleepMinutes=state.sleeps.reduce((sum,x)=>{
      if(!x.start||!x.end||String(x.end).slice(0,10)!==today)return sum;
      const mins=(new Date(x.end)-new Date(x.start))/60000;
      return sum+(Number.isFinite(mins)&&mins>0?mins:0);
    },0);
    const temps=logs.filter(x=>x.k==='temp').map(x=>Number(x.v)).filter(Number.isFinite);
    const next=state.vaccines.filter(x=>x.date&&x.date>=today).slice().sort((a,b)=>a.date.localeCompare(b.date))[0];
    const sleepNow=state.sleepTimer?Math.max(0,(Date.now()-new Date(state.sleepTimer))/60000):0;
    return {feeds:count('feed'),wet:count('wet'),dirty:count('dirty'),sleepMinutes:sleepMinutes+sleepNow,temps,next,today};
  }
  function summaryText() {
    const d=todayData(), name=state.profile&&state.profile.name?state.profile.name:tr('الطفل','Baby');
    const lines=[
      tr('بطاقة تسليم الرعاية — عالم طفلي','Care handoff — Baby World'),
      tr('الطفل: ','Child: ')+name,
      tr('العمر: ','Age: ')+(typeof ageText==='function'?ageText():'—'),
      tr('التاريخ: ','Date: ')+d.today,'',
      tr('ملخص اليوم','Today’s summary'),
      tr('الرضعات المسجلة: ','Feeds logged: ')+d.feeds,
      tr('الحفاضات المبللة: ','Wet diapers: ')+d.wet,
      tr('الحفاضات المتسخة: ','Dirty diapers: ')+d.dirty,
      tr('النوم المسجل: ','Sleep logged: ')+Math.floor(d.sleepMinutes/60)+tr(' ساعة و','h ')+Math.round(d.sleepMinutes%60)+tr(' دقيقة','m'),
      tr('قراءات الحرارة: ','Temperature readings: ')+(d.temps.length?d.temps.join('، ')+' °C':tr('لا توجد قراءات مسجلة اليوم','No readings logged today'))
    ];
    if(d.next)lines.push('',tr('الموعد القادم: ','Next appointment: ')+d.next.name+' — '+d.next.date);
    if(state.allergies.length)lines.push(tr('الحساسيات المسجلة: ','Recorded allergies: ')+state.allergies.map(x=>x.a).join('، '));
    if(state.meds.length)lines.push(tr('الأدوية المسجلة: ','Recorded medicines: ')+state.meds.map(x=>x.a+(x.b?' ('+x.b+')':'')).join('، '));
    lines.push('',tr('هذه بيانات أدخلها مقدم الرعاية، وليست تقييماً طبياً.','These are caregiver-entered records, not a medical assessment.'));
    return lines.join('\n');
  }
  function render() {
    const card=ensureCard(); if(!card)return;
    const d=todayData();
    card.querySelector('#careTitle').textContent=tr('بطاقة تسليم الرعاية','Care handoff card');
    card.querySelector('#careIntro').textContent=tr('ملخص سريع يمكن مشاركته مع الشخص الذي سيتولى رعاية الطفل.','A quick summary to share with the person caring for your child next.');
    card.querySelector('#careShare').textContent=tr('مشاركة البطاقة','Share handoff');
    card.querySelector('#careCopy').textContent=tr('نسخ الملخص','Copy summary');
    const metrics=[
      ['🍼',tr('الرضعات','Feeds'),d.feeds],['💧',tr('حفاضات مبللة','Wet diapers'),d.wet],
      ['🧷',tr('حفاضات متسخة','Dirty diapers'),d.dirty],
      ['🌙',tr('النوم المسجل','Sleep logged'),Math.floor(d.sleepMinutes/60)+':'+String(Math.round(d.sleepMinutes%60)).padStart(2,'0')]
    ];
    card.querySelector('#careMetrics').innerHTML=metrics.map(x=>'<div class="care-metric"><span>'+x[0]+' '+x[1]+'</span><strong>'+x[2]+'</strong></div>').join('');
    const tempLine=d.temps.length?tr('قراءات الحرارة اليوم: ','Temperature readings today: ')+d.temps.join('، ')+' °C':tr('لا توجد قراءات حرارة مسجلة اليوم.','No temperature readings logged today.');
    const nextLine=d.next?tr('الموعد القادم: ','Next appointment: ')+escText(d.next.name)+' · '+escText(d.next.date):tr('لا يوجد موعد قادم مسجل.','No upcoming appointment saved.');
    card.querySelector('#careNext').textContent=tempLine+'  ·  '+nextLine;
    card.querySelector('#carePrivacy').textContent=tr('تُنشأ البطاقة من السجلات الموجودة على هذا الجهاز فقط. راجع محتواها قبل مشاركتها، خاصةً المعلومات الصحية.','This card is generated only from records on this device. Review it before sharing, especially health information.');
    card.querySelector('#careNotesTitle').textContent=tr('ملاحظات لمقدم الرعاية','Notes for the caregiver');
    card.querySelector('#careNotesCount').textContent=state.careNotes.length?String(state.careNotes.length):'';
    card.querySelector('#careNoteInput').placeholder=tr('مثال: موعد الرضعة التالية، ما يهدئ الطفل، أو غرض يجب إحضاره…','E.g. next feed, what helps soothe the baby, or something to bring…');
    card.querySelector('#careNoteSave').textContent=tr('حفظ الملاحظة','Save note');
    const list=card.querySelector('#careNotesList');
    const notes=state.careNotes.slice().sort((a,b)=>String(b.time).localeCompare(String(a.time))).slice(0,8);
    list.innerHTML=notes.length?notes.map(n=>'<div class="care-note"><div class="grow">'+escText(n.text)+'<small>'+escText(new Date(n.time).toLocaleString(lang==='en'?'en':'ar'))+'</small></div><button class="btn light small" data-care-delete="'+escText(n.id)+'" aria-label="'+tr('حذف الملاحظة','Delete note')+'">×</button></div>').join(''):'<div class="empty">'+tr('لا توجد ملاحظات بعد.','No notes yet.')+'</div>';
    list.querySelectorAll('[data-care-delete]').forEach(btn=>btn.addEventListener('click',()=>{
      const id=btn.getAttribute('data-care-delete');
      state.careNotes=state.careNotes.filter(n=>n.id!==id); save(); render();
    }));
  }
  function addNote() {
    const input=document.getElementById('careNoteInput'), text=input&&input.value.trim();
    if(!text)return;
    ensureNotes();
    state.careNotes.push({id:uid(),text:text.slice(0,600),time:new Date().toISOString()});
    save(); render();
    const field=document.getElementById('careNoteInput'); if(field)field.value='';
  }
  async function copyText(text) {
    try { if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true;} } catch(_){}
    const area=document.createElement('textarea'); area.value=text; area.setAttribute('readonly','');
    area.style.position='fixed'; area.style.opacity='0'; document.body.appendChild(area); area.select();
    let ok=false; try{ok=document.execCommand('copy');}catch(_){}
    area.remove(); return ok;
  }
  async function copySummary() {
    const ok=await copyText(summaryText());
    if(typeof uiAlert==='function')uiAlert(ok?tr('تم نسخ ملخص الرعاية.','Care summary copied.'):tr('تعذر النسخ تلقائياً؛ استخدم زر المشاركة.','Could not copy automatically; use Share instead.'));
  }
  async function shareSummary() {
    const text=summaryText();
    if(navigator.share) {
      try { await navigator.share({title:tr('بطاقة تسليم الرعاية','Care handoff'),text}); return; }
      catch(err){if(err&&err.name==='AbortError')return;}
    }
    const ok=await copyText(text);
    if(typeof uiAlert==='function')uiAlert(ok?tr('نسخنا الملخص؛ يمكنك لصقه في رسالة.','Summary copied; you can paste it into a message.'):tr('تعذرت المشاركة أو النسخ في هذا المتصفح.','Sharing or copying is unavailable in this browser.'));
  }
  const oldRenderHome=renderHome;
  renderHome=function(){oldRenderHome();render();};
  const oldGo=go;
  go=function(page){oldGo(page);if(page==='home')render();};
  if(typeof setLanguage==='function'){
    const oldSetLanguage=setLanguage;
    setLanguage=function(next){oldSetLanguage(next);render();};
  }
  ['qlog','homeX','miniAllergies','miniMeds'].forEach(id=>{
    const el=document.getElementById(id);
    if(el)el.addEventListener('click',()=>Promise.resolve().then(render));
  });
  if(typeof window.qLog==='function'){
    const oldQuickLog=window.qLog;
    window.qLog=async function(k){await oldQuickLog(k);render();};
  }
  if(typeof window.qDel==='function'){
    const oldQuickDelete=window.qDel;
    window.qDel=function(id){oldQuickDelete(id);render();};
  }
  render();
})();