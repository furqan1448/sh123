/* تسجيل المشرفة لبيانات المعلمة + دخولها بالمعرّف. يوضع ملفاً جديداً في نفس مشروع Code.gs */
const TRG_SHEET = 'دخول المعلمات';   // Teacher ID | كلمة المرور الجديدة | الإيميل | وقت التفعيل | وقت تسليم المعرّف
const TRG_DAYS = 7;                  // صلاحية المعرّف قبل أول دخول

function trgSheet_() {
  let sh = ss_().getSheetByName(TRG_SHEET);
  if (!sh) {
    sh = ss_().insertSheet(TRG_SHEET);
    sh.getRange(1, 1, 1, 5).setValues([['Teacher ID', 'كلمة المرور الجديدة', 'البريد الإلكتروني', 'وقت التفعيل', 'وقت تسليم المعرّف']]);
    styleHeader_(sh, 5); sh.setRightToLeft(true); sh.setColumnWidths(1, 5, 170);
  }
  return sh;
}
function trgRows_() {
  const sh = ss_().getSheetByName(TRG_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 6).getDisplayValues()
    .map((v, i) => ({ row: i + 2, id: v[0], pass: v[1], email: v[2], done: v[3], issued: v[4], sup: v[5] }));
}
function trgSet_(id, patch) {
  const sh = trgSheet_(), x = trgRows_().find(r => r.id === id) || { row: sh.getLastRow() + 1, pass: '', email: '', done: '', issued: '', sup: '' };
  const o = Object.assign({}, x, patch);
  sh.getRange(x.row, 1, 1, 6).setNumberFormat('@').setValues([[id, o.pass, o.email, o.done, o.issued, o.sup]]);
  sh.getRange(1, 6).setValue('سجلتها المشرفة');
  try { CacheService.getScriptCache().remove(CERT_CACHE_KEY + '_n'); } catch (e) {}
}
const trgLocked_ = id => trgRows_().some(r => r.id === id && r.sup === '1');   // بياناتها أدخلتها المشرفة
// كلمة المرور المغيّرة تحل محل القديمة (شيت الشهادات لا يُعدَّل)
function trgOverride_(rows) {
  const m = {}; trgRows_().forEach(r => { if (r.pass) m[r.id] = r.pass; });
  rows.forEach(t => { if (m[t.id]) t.pass = m[t.id]; });
  return rows;
}
// مطابقة الاسم: متطابق، أو أحدهما بداية الآخر (ثلاثة أسماء فأكثر)
function trgKey_(n) { return String(n || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/عبد\s+/g, 'عبد').trim().replace(/\s+/g, ' '); }
function trgByName_(name) {
  const k = trgKey_(name);
  if (k.split(' ').length < 2) return [];
  return certRows_(false).filter(t => {
    const x = trgKey_(t.name); if (x === k) return true;
    const s = x.length < k.length ? x : k, l = s === x ? k : x;
    return s.split(' ').length >= 3 && l.indexOf(s + ' ') === 0;
  });
}
function trgSupCheck_(r) { if (profileOf_(r.username).unit === IDARI_UNIT) throw new Error('هذه الخدمة للإشراف التربوي وتحفيظ الصغار'); }
// تسليم المعرّف: يفتح الدخول به لأول مرة لمدة محددة
function trgIssue_(t) {
  const x = trgRows_().find(y => y.id === t.id);
  const done = !!(x && x.done);
  if (!done) trgSet_(t.id, { issued: String(Date.now()) });
  return { id: t.id, name: t.name, phone: t.phone, activated: done };
}
function supFind_(r) {
  trgSupCheck_(r);
  let L = [];
  if (r.tid) L = certRows_(false).filter(t => t.id === String(r.tid));
  else if (r.phone && pPhone_(r.phone)) L = certRows_(false).filter(t => t.phone === pPhone_(r.phone));
  else L = trgByName_(r.name);
  if (L.length !== 1) return { ok: true, found: false, many: L.length > 1 };
  return { ok: true, found: true, teacher: { name: L[0].name, phone: L[0].phone }, data: Object.assign({}, tpGet_(L[0].id), { tid: '' }) };
}
function supSave_(r) {
  trgSupCheck_(r);
  const d = r.data || {}, phone = pPhone_(d.phone);
  if (!phone || phone.indexOf('05') !== 0) throw new Error('رقم الجوال غير صحيح');
  const rows = certRows_(true);
  let t = rows.find(x => x.phone === phone);
  if (!t) {
    const same = trgByName_(d.name);
    if (same.length) throw new Error('الاسم موجود مسبقاً برقم جوال آخر (ينتهي بـ ' + same[0].phone.slice(-4) + ')، تأكدي من الرقم');
  }
  const isNew = !t;
  if (isNew) t = { id: 'F-' + Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase(), phone: phone, cat: d.cat || '' };
  const mine = myCentersGet_(r.username).map(mycSplit_), pick = mycSplit_(d.center);
  const isMine = (name, period) => mine.some(m => tpMatch1_({ name: name, period: period }, m.name, m.period));
  if (!isMine(pick.name, d.period || pick.period)) throw new Error('اختاري مركزاً من المراكز المشرفة عليها');
  const old = tpGet_(t.id) || {}, data = Object.assign({}, old, d);
  // مركزها السابق عند مشرفة أخرى: يبقى هو الأساسي، ويضاف مركزكِ ضمن «مراكز أخرى»
  if (old.center && !isMine(old.center, old.period)) {
    Object.assign(data, { center: old.center, period: old.period, cat: old.cat });
    data.more = String(old.more || '').split('؛').map(x => x.trim()).filter(x => x && cKey_(tpItemSplit_(x).name) !== cKey_(pick.name))
      .concat(pick.name + ' - الفترة ' + d.period + (d.cat ? ' (فئة التدريس: ' + d.cat + ')' : '')).join('؛ ');
  }
  const saved = tpSave_(t, { data: data }, editorLabel_(r.username)).data;   // يتحقق من الخانات المطلوبة
  if (isNew) {
    const sh = taSheet_(), code = String(Math.floor(1000 + Math.random() * 9000));
    const row = [nowStr_(), phone, code, t.id, saved.name, saved.cat, saved.center, saved.period, TA_ST_CHECK, nowStr_()];
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
    CacheService.getScriptCache().remove(CERT_CACHE_KEY + '_n');
    t.name = saved.name;
  } else if (t.acct) {
    // كانت منشئة حسابها بنفسها: يُلغى دخولها السابق (كود جديد أول مرة فقط) وتُحدَّث بياناته
    const sh = taSheet_(), phones = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getDisplayValues();
    const at = phones.findIndex(v => pPhone_(v[0]) === t.phone) + 2;
    if (at > 1) {
      if (!trgLocked_(t.id)) {
        sh.getRange(at, 3).setNumberFormat('@').setValue(String(Math.floor(1000 + Math.random() * 9000)));
        trgSet_(t.id, { pass: '', email: '', done: '' });
      }
      sh.getRange(at, 5, 1, 6).setNumberFormat('@').setValues([[saved.name, saved.cat, saved.center, saved.period, TA_ST_CHECK, nowStr_()]]);
    }
    t.name = saved.name;
  }
  trgSet_(t.id, { sup: '1' });
  return { ok: true, teacher: trgIssue_(t) };
}
function supReopen_(r) {
  trgSupCheck_(r);
  trgSet_(String(r.tid), { done: '', issued: String(Date.now()) });
  return { ok: true };
}

/* ---------- جهة المعلمة (بدون دخول) ---------- */
function trgRate_(key, max) {
  const c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
  if (n >= max) throw new Error('المحاولات كثيرة، حاولي بعد قليل');
  c.put(key, String(n + 1), 600);
}
function trgById_(tid) {
  trgRate_('trg_id', 60);
  const id = String(tid || '').trim().toUpperCase();
  const t = certRows_(false).find(x => String(x.id).toUpperCase() === id);
  const x = t && trgRows_().find(y => y.id === t.id);
  if (x && x.done) throw new Error('سبق تفعيل هذا المعرّف، ادخلي برقم الجوال وكلمة المرور أو اضغطي «نسيت كلمة المرور»');
  if (!t || !x || Date.now() - Number(x.issued) > TRG_DAYS * 864e5) throw new Error('المعرّف غير صحيح أو انتهت صلاحيته، اطلبيه من مشرفتكِ');
  return t;
}
function actRoute_(r) {
  try {
    if (r.action === 'a_info') { const t = trgById_(r.tid); return { ok: true, name: t.name, phone: t.phone }; }
    if (r.action === 'a_confirm') return withLock_(() => {
      const t = trgById_(r.tid);
      if (!t.pass) throw new Error('لا توجد كلمة مرور مسجلة لكِ، تواصلي مع مشرفتكِ');
      trgSet_(t.id, { done: nowStr_() });
      return { ok: true, phone: t.phone, password: t.pass };
    });
    if (r.action === 'a_change') {
      const t = teacherAuth_(r), pw = norm_(r.newPassword).toUpperCase(), email = String(r.email || '').trim();
      if (!/^[A-Z0-9\u0621-\u064A]{4,20}$/.test(pw)) throw new Error('كلمة المرور من ٤ إلى ٢٠ حرفاً أو رقماً بدون مسافات');
      if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) throw new Error('اكتبي بريداً إلكترونياً صحيحاً');
      return withLock_(() => { trgSet_(t.id, { pass: pw, email: email }); return { ok: true, password: pw }; });
    }
    if (r.action === 'a_forgot') {
      const phone = pPhone_(r.phone);
      trgRate_('trg_fg_' + phone, 3); trgRate_('trg_fg', 30);
      const t = teacherByPhone_(phone), x = t && trgRows_().find(y => y.id === t.id);
      if (x && x.email) MailApp.sendEmail(x.email, 'كلمة مرور بوابة المعلمات', 'أهلاً ' + t.name + '\nكلمة المرور: ' + t.pass);
      return { ok: true };
    }
    throw new Error('إجراء غير معروف');
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
}
/* شغّليها مرة واحدة لمنح إذن إرسال البريد */
function trgAuthorize() { trgSheet_(); Logger.log('المتبقي من رسائل اليوم: ' + MailApp.getRemainingDailyQuota()); }

// لمديرة المركز: المشرفات اللاتي اخترن مركزها (ومنهن الإدارية)
function centerSups_(acc) {
  const x = mycSplit_(acc.name), seen = {}, out = [];
  if (!ss_().getSheetByName(MYC_SHEET_)) return out;
  mycAll_(mycSheet_()).forEach(r => {
    const u = String(r[3]).trim().toLowerCase();
    if (!u || seen[u] || !tpMatch1_({ name: String(r[0]).trim(), period: String(r[1]).trim() }, x.name, x.period)) return;
    const p = profileOf_(u);
    seen[u] = 1;
    out.push({ name: p.name, title: p.unit === IDARI_UNIT ? 'المشرفة الإدارية' : p.unit === SGH_UNIT ? 'مشرفة تحفيظ الصغار' : 'المشرفة التعليمية' });
  });
  return out;
}

/* فحص: لماذا لا تظهر بيانات المعلمات؟ شغّليها من Apps Script وانظري «سجل التنفيذ» */
function checkTeacherData() {
  CacheService.getScriptCache().remove('tp_v2');
  const P = tpAll_();
  Logger.log('عدد المعلمات في ورقة «' + TP_SHEET + '»: ' + P.length);
  P.forEach(p => Logger.log('معلمة: ' + p.name + ' | ' + tpCenters_(p).map(c => c.name + ' / ' + c.period).join(' ، ')));
  if (ss_().getSheetByName(MYC_SHEET_)) mycAll_(mycSheet_()).forEach(r => {
    const n = P.filter(p => tpMatch_(p, r[0], r[1])).length;
    Logger.log('مشرفة ' + r[3] + ': ' + r[0] + ' / ' + r[1] + ' ← معلمات: ' + n);
  });
  centerAccounts_().forEach(a => {
    const n = tpForCenter_(a).length, x = mycSplit_(a.name);
    if (n || P.some(p => tpCenters_(p).some(c => cKey_(c.name) === cKey_(x.name)))) Logger.log('حساب مركز: ' + a.name + ' ← معلمات: ' + n);
  });
}
