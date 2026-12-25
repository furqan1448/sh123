/* «تسجيل معلمة» للمشرفة، و«الدخول بالمعرّف / نسيت كلمة المرور» للمعلمة */
const trgEl = id => document.getElementById(id);
function trgBox(title, html) {
  let o = trgEl('trgBox');
  if (!o) { o = document.createElement('div'); o.id = 'trgBox'; o.style.cssText = 'position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.45);overflow:auto;padding:16px'; document.body.appendChild(o); }
  o.innerHTML = '<div class="card" style="max-width:520px;margin:20px auto"><h2>' + title + '</h2>' + html + '<button class="btn light block" style="margin-top:10px" onclick="trgClose()">إغلاق</button></div>';
}
const trgClose = () => { const o = trgEl('trgBox'); if (o) o.remove(); };
const trgBtn = (label, fn, cls) => '<button type="button" class="btn ' + (cls || '') + ' block" style="margin-top:10px" onclick="' + fn + '">' + label + '</button>';
const trgIn = (id, label, extra) => '<label for="' + id + '">' + label + '</label><input id="' + id + '" ' + (extra || '') + '>';
const trgCopy = v => navigator.clipboard.writeText(v).then(() => toast('تم النسخ'), () => toast('انسخيه يدوياً', false));
async function trgRun(btn, fn) {
  if (btn) btn.disabled = true;
  try { await fn(); } catch (e) { toast(e.message, false); } finally { if (btn) btn.disabled = false; }
}

/* ---------- المشرفة ---------- */
let TRG_T = null;
async function trgOpen() {
  trgBox('تسجيل معلمة', '<p>جارِ التحميل...</p>');
  try {
    const [mine, dir] = await Promise.all([api('getMyCenters'), api('teacherDir')]);
    if (!mine.data.length) return trgBox('تسجيل معلمة', '<p>اختاري أولاً «المراكز المشرفة عليها» من الرئيسية.</p>');
    const skip = ['more', 'phone', 'name', 'center'];
    const fields = TP_F.filter(f => f.k && skip.indexOf(f.k) < 0).map(f => {
      const id = 'trg_' + f.k, opts = f.opts || f.list;
      return '<label for="' + id + '">' + f.l + (f.req ? ' *' : '') + '</label>' + (opts
        ? '<select id="' + id + '"><option value="">اختاري</option>' + opts.map(x => '<option>' + esc(x) + '</option>').join('') + '</select>'
        : '<input id="' + id + '"' + (f.type ? ' type="' + f.type + '"' : '') + '>');
    }).join('');
    trgBox('تسجيل معلمة',
      trgIn('trg_name', 'الاسم الرباعي *', 'list="trgNames" autocomplete="off" onchange="trgFind()"') +
      '<datalist id="trgNames">' + dir.data.map(t => '<option value="' + esc(t.name) + '">').join('') + '</datalist>' +
      '<div id="trgResult"></div>' +
      trgIn('trg_phone', 'رقم الجوال *', 'inputmode="tel" dir="ltr" onchange="trgFind(true)"') +
      '<label for="trg_center">المركز *</label><select id="trg_center" onchange="tpCenterPick(this, trgEl(\'trg_period\'))"><option value="">اختاري المركز</option>' +
      mine.data.map(c => '<option data-p="' + (/صباح/.test(c) ? (/مسائ/.test(c) ? 'both' : 'am') : /مسائ/.test(c) ? 'pm' : '') + '">' + esc(c) + '</option>').join('') + '</select>' +
      fields + trgBtn('حفظ وإظهار المعرّف', 'trgSave(this)'));
  } catch (e) { trgBox('تسجيل معلمة', '<p>' + esc(e.message) + '</p>'); }
}
function trgShowId(t) {
  TRG_T = t;
  trgEl('trgResult').innerHTML = '<div class="tp-note" style="margin-top:10px"><b>موجودة مسبقاً في السجل</b> — ' + esc(t.name) +
    '<br>المعرّف: <b dir="ltr" style="font-size:22px">' + esc(t.id) + '</b>' + trgBtn('نسخ المعرّف', 'trgCopy(TRG_T.id)') +
    (t.activated ? '<p>سبق أن فعّلت حسابها.</p>' + trgBtn('إعادة تفعيل المعرّف', 'trgReopen(this)', 'light') : '') + '</div>';
}
async function trgFind(byPhone) {
  const name = trgEl('trg_name').value.trim(), phone = trgEl('trg_phone').value.trim();
  if (!(byPhone ? phone : name)) return;
  try {
    const o = await api('supFind', byPhone ? { phone } : { name });
    if (!o.found) { trgEl('trgResult').innerHTML = o.many ? '<p>أكثر من معلمة بهذا الاسم، اكتبي رقم الجوال.</p>' : ''; return; }
    trgShowId(o.teacher);
    const d = Object.assign({}, o.data, { name: o.teacher.name, phone: o.teacher.phone });
    Object.keys(d).forEach(k => {
      const el = trgEl('trg_' + k); if (!el || !d[k]) return;
      let v = d[k];
      if (el.tagName === 'SELECT') {
        const list = [...el.options].map(x => x.value);
        if (k === 'center') v = list.find(c => c.indexOf(d.center) === 0 && (!d.period || c.indexOf(d.period) > -1)) || list.find(c => c.indexOf(d.center) === 0) || '';
        else if (list.indexOf(v) < 0) el.add(new Option(v, v));
      }
      el.value = v;
    });
  } catch (e) { toast(e.message, false); }
}
function trgSave(btn) {
  const data = {};
  document.querySelectorAll('#trgBox [id^="trg_"]').forEach(el => data[el.id.slice(4)] = el.value.trim());
  trgRun(btn, async () => {
    const o = await api('supSave', { data });
    if (typeof TI_CACHE !== 'undefined') Object.keys(TI_CACHE).forEach(k => delete TI_CACHE[k]);
    trgShowId(o.teacher); toast('تم الحفظ');
    trgEl('trgResult').scrollIntoView({ behavior: 'smooth' });
  });
}
const trgReopen = btn => trgRun(btn, async () => { await api('supReopen', { tid: TRG_T.id }); TRG_T.activated = false; trgShowId(TRG_T); toast('تم، تقدر تدخل بالمعرّف'); });

/* ---------- المعلمة ---------- */
let TRG_A = {};
async function trgPost(body) {
  const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const o = await res.json();
  if (!o.ok) throw new Error(o.error);
  return o;
}
function trgStart() { trgBox('الدخول بالمعرّف', trgIn('trgId', 'المعرّف', 'dir="ltr" autocomplete="off"') + trgBtn('متابعة', 'trgInfo(this)')); }
const trgInfo = btn => trgRun(btn, async () => {
  const tid = trgEl('trgId').value.trim(), o = await trgPost({ action: 'a_info', tid });
  TRG_A = { tid };
  trgBox('تأكيد البيانات', '<p>الاسم: <b>' + esc(o.name) + '</b></p><p>رقم الجوال: <b dir="ltr">' + esc(o.phone) + '</b></p>' + trgBtn('تأكيد', 'trgConfirm(this)'));
});
const trgConfirm = btn => trgRun(btn, async () => { Object.assign(TRG_A, await trgPost({ action: 'a_confirm', tid: TRG_A.tid })); trgPassView(); });
function trgPassView() {
  trgBox('كلمة المرور', '<p style="font-size:24px;text-align:center"><b dir="ltr">' + esc(TRG_A.password) + '</b></p>' +
    trgBtn('نسخ', 'trgCopy(TRG_A.password)') + trgBtn('تغيير كلمة المرور', 'trgChangeView()', 'light') + trgBtn('دخول', 'trgEnter()'));
}
function trgChangeView() {
  trgBox('تغيير كلمة المرور', trgIn('trgPw', 'كلمة المرور الجديدة', 'dir="ltr" maxlength="20"') +
    trgIn('trgMail', 'البريد الإلكتروني (لاسترجاع كلمة المرور)', 'type="email" dir="ltr"') + trgBtn('حفظ', 'trgChange(this)') + trgBtn('رجوع', 'trgPassView()', 'light'));
}
const trgChange = btn => trgRun(btn, async () => {
  const o = await trgPost({ action: 'a_change', phone: TRG_A.phone, password: TRG_A.password, newPassword: trgEl('trgPw').value, email: trgEl('trgMail').value });
  TRG_A.password = o.password; toast('تم تغيير كلمة المرور'); trgPassView();
});
function trgEnter() { localStorage.setItem('tch_phone', TRG_A.phone); localStorage.setItem('tch_pw', TRG_A.password); location.reload(); }
function trgForgot() { trgBox('نسيت كلمة المرور', trgIn('trgFp', 'رقم الجوال', 'inputmode="tel" dir="ltr"') + trgBtn('إرسال على الإيميل', 'trgSend(this)')); }
const trgSend = btn => trgRun(btn, async () => {
  await trgPost({ action: 'a_forgot', phone: trgEl('trgFp').value });
  trgBox('نسيت كلمة المرور', '<p>إذا كان لكِ بريد مسجل فستصلكِ كلمة المرور عليه. وإن لم يصل، تواصلي مع مشرفتكِ.</p>');
});
