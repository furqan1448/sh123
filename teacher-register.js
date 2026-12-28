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
document.head.insertAdjacentHTML('beforeend', '<style>#toast,.toast{z-index:1000!important}' +
  '.trg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0 14px;align-items:end}.trg-grid .wide{grid-column:1/-1}' +
  '.trg-bad{border:2px solid #b3261e!important}.trg-err{background:#fdecea;color:#b3261e;border-radius:10px;padding:10px 14px;margin-top:12px;font-weight:700}</style>');
async function trgOpen() {
  trgBox('تسجيل معلمة', '<p>جارِ التحميل...</p>');
  try {
    const [mine, dir] = await Promise.all([api('getMyCenters'), api('teacherDir')]);
    if (!mine.data.length) return trgBox('تسجيل معلمة', '<p>اختاري أولاً «المراكز المشرفة عليها» من الرئيسية.</p>');
    const cell = (html, wide) => '<div' + (wide ? ' class="wide"' : '') + '>' + html + '</div>';
    const fields = TP_F.filter(f => f.k && ['more', 'phone', 'name', 'center'].indexOf(f.k) < 0).map(f => {
      const id = 'trg_' + f.k, opts = f.opts || f.list;
      return cell('<label for="' + id + '">' + f.l + (f.req ? ' *' : '') + '</label>' + (opts
        ? '<select id="' + id + '"><option value="">اختاري</option>' + opts.map(x => '<option>' + esc(x) + '</option>').join('') + '</select>'
        : f.area ? '<textarea id="' + id + '" rows="2"></textarea>' : '<input id="' + id + '"' + (f.type ? ' type="' + f.type + '"' : '') + '>'), f.area);
    }).join('');
    trgBox('تسجيل معلمة', '<div class="trg-grid">' +
      cell(trgIn('trg_name', 'الاسم الرباعي *', 'list="trgNames" autocomplete="off" onchange="trgFind()"')) +
      cell(trgIn('trg_phone', 'رقم الجوال *', 'inputmode="tel" dir="ltr" onchange="trgFind(true)"')) +
      cell('<label for="trg_center">المركز *</label><select id="trg_center" onchange="tpCenterPick(this, trgEl(\'trg_period\'))"><option value="">اختاري المركز</option>' +
        mine.data.map(c => '<option data-p="' + (/صباح/.test(c) ? (/مسائ/.test(c) ? 'both' : 'am') : /مسائ/.test(c) ? 'pm' : '') + '">' + esc(c) + '</option>').join('') + '</select>') +
      fields + '</div><datalist id="trgNames">' + dir.data.map(t => '<option value="' + esc(t.name) + '">').join('') + '</datalist>' +
      '<div id="trgResult"></div>' + trgBtn('حفظ', 'trgSave(this)'));
    trgEl('trgBox').firstChild.style.maxWidth = '980px';
  } catch (e) { trgBox('تسجيل معلمة', '<p>' + esc(e.message) + '</p>'); }
}
const trgMsg = (text, bad) => { trgEl('trgResult').innerHTML = '<div class="' + (bad ? 'trg-err' : 'tp-note') + '">' + esc(text) + '</div>'; trgEl('trgResult').scrollIntoView({ block: 'center', behavior: 'smooth' }); };
async function trgFind(byPhone) {
  const name = trgEl('trg_name').value.trim(), phone = trgEl('trg_phone').value.trim();
  if (!(byPhone ? phone : name)) return;
  try {
    const o = await api('supFind', byPhone ? { phone } : { name });
    if (!o.found) { trgEl('trgResult').innerHTML = o.many ? '<p>أكثر من معلمة بهذا الاسم، اكتبي رقم الجوال.</p>' : ''; return; }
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
    trgEl('trgResult').innerHTML = '<div class="tp-note">موجودة مسبقاً في السجل. أكملي بياناتها ثم اضغطي «حفظ» ليظهر المعرّف.</div>';
  } catch (e) { toast(e.message, false); }
}
function trgSave(btn) {
  const data = {};
  document.querySelectorAll('#trgBox [id^="trg_"]').forEach(el => { data[el.id.slice(4)] = el.value.trim(); el.classList.remove('trg-bad'); });
  const req = [['name', 'الاسم الرباعي'], ['phone', 'رقم الجوال'], ['center', 'المركز']].concat(TP_F.filter(f => f.req && ['name', 'center'].indexOf(f.k) < 0).map(f => [f.k, f.l]));
  const miss = req.filter(r => !data[r[0]]);
  if (miss.length) {
    miss.forEach(r => trgEl('trg_' + r[0]).classList.add('trg-bad'));
    return trgMsg('الناقص: ' + miss.map(r => r[1]).join('، '), true);
  }
  trgRun(btn, async () => {
    try {
      const o = await api('supSave', { data });
      if (typeof TI_CACHE !== 'undefined') Object.keys(TI_CACHE).forEach(k => delete TI_CACHE[k]);
      TRG_T = o.teacher; trgDone();
    } catch (e) { trgMsg(e.message, true); }
  });
}
function trgDone() {
  const t = TRG_T;
  trgBox('تم حفظ البيانات', '<p>' + esc(t.name) + '</p><p style="text-align:center">المعرّف: <b dir="ltr" style="font-size:24px">' + esc(t.id) + '</b></p>' +
    trgBtn('نسخ المعرّف', 'trgCopy(TRG_T.id)') + trgBtn('💬 إرسال بالواتساب', 'trgWa()', 'light') +
    (t.activated ? '<p>سبق أن فعّلت حسابها.</p>' + trgBtn('إعادة تفعيل المعرّف', 'trgReopen(this)', 'light') : '') + trgBtn('تسجيل معلمة أخرى', 'trgOpen()', 'light'));
}
function trgWa() {
  const t = TRG_T, msg = 'السلام عليكم أستاذة ' + t.name + '\nمعرّف دخولكِ: ' + t.id + '\nرابط الدخول: ' + new URL('teachers.html', location.href).href;
  trgBox('رسالة واتساب', '<p>إلى: <b dir="ltr">' + esc(t.phone) + '</b></p><label for="trgMsgText">الرسالة</label><textarea id="trgMsgText" rows="6">' + esc(msg) + '</textarea>' +
    trgBtn('إرسال', 'trgWaSend()') + trgBtn('رجوع', 'trgDone()', 'light'));
}
const trgWaSend = () => window.open('https://wa.me/966' + TRG_T.phone.replace(/^0/, '') + '?text=' + encodeURIComponent(trgEl('trgMsgText').value), '_blank');
const trgReopen = btn => trgRun(btn, async () => { await api('supReopen', { tid: TRG_T.id }); TRG_T.activated = false; trgDone(); toast('تم، تقدر تدخل بالمعرّف'); });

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
function trgEnter() { sessionStorage.setItem('tch_phone', TRG_A.phone); sessionStorage.setItem('tch_pw', TRG_A.password); location.reload(); }
function trgForgot() { trgBox('نسيت كلمة المرور', trgIn('trgFp', 'رقم الجوال', 'inputmode="tel" dir="ltr"') + trgBtn('إرسال على الإيميل', 'trgSend(this)')); }
const trgSend = btn => trgRun(btn, async () => {
  await trgPost({ action: 'a_forgot', phone: trgEl('trgFp').value });
  trgBox('نسيت كلمة المرور', '<p>إذا كان لكِ بريد مسجل فستصلكِ كلمة المرور عليه. وإن لم يصل، تواصلي مع مشرفتكِ.</p>');
});
