/* ===== «بيانات الموظفات» (idari.html): أسماء منسوبات كل مركز، تُحفظ مرة وتظهر في الاستمارة الشهرية =====
   يُحمَّل قبل idari.js، ويستخدم صفوف الأسماء الموجودة فيه (imAddRow / imRowsSet / imRowsGet). */
let STF = cacheGet('staff') || [];
let stfSnap = '';   // آخر ما عُرض أو حُفظ، لمعرفة وجود تعديل لم يُحفظ
let stfSel = { center: '', period: '' };

async function stfLoad() {
  try { const out = await api('getStaff'); STF = out.data || []; cacheSet('staff', STF); return true; } catch (e) { return false; }
}
// بيانات المركز للفترة، وإلا المحفوظة بلا فترة
function stfFind(center, per) {
  const L = STF.filter(x => mcKey(x.center) === mcKey(center));
  return L.find(x => x.period === per) || L.find(x => !x.period) || (!per && L.length === 1 ? L[0] : null);
}
const stfGet = () => ({ guard: $('sfGuard').value.trim(), adm: imRowsGet('sfAdm', true), work: imRowsGet('sfWork'), tch: imRowsGet('sfTch') });
const stfDirty = () => !!stfSel.center && JSON.stringify(stfGet()) !== stfSnap;

function stfShow() {
  const { center, period } = stfSel;
  $('sfBody').classList.toggle('hidden', !center);
  $('sfStatus').textContent = '';
  if (!center) return;
  const rec = STF.find(x => mcKey(x.center) === mcKey(center) && x.period === period);
  const st = (rec && rec.staff) || {};
  $('sfGuard').value = st.guard || '';
  imRowsSet('sfAdm', st.adm, true, 5);
  imRowsSet('sfWork', st.work, false, 3);
  imRowsSet('sfTch', st.tch, false, 3);
  stfSnap = JSON.stringify(stfGet());
  $('sfStatus').textContent = rec ? '✔ توجد أسماء محفوظة، ويمكن تعديلها.' + (rec.by ? ' آخر تعديل: ' + rec.by : '') : 'لا توجد أسماء محفوظة بعد.';
}
function stfCenterChanged() {
  const center = $('sfCenter').value, period = periodGet('sfPeriod');
  if (stfDirty() && !confirm('توجد تعديلات لم تُحفظ. هل تريدين تجاهلها؟')) {
    $('sfCenter').value = stfSel.center; periodSet('sfPeriod', stfSel.period); return;
  }
  stfSel = { center, period };
  stfShow();
}
async function stfOpen() {
  show('stfView');
  stfSel = { center: '', period: '' };
  $('sfCenter').value = ''; periodSet('sfPeriod', '');
  stfShow();
  if (!await stfLoad()) toast('تعذّر تحميل الأسماء المحفوظة', false);
  else if (!stfDirty()) stfShow();
}
function stfBack() {
  if (stfDirty() && !confirm('توجد تعديلات لم تُحفظ. هل تريدين الخروج؟')) return;
  stfSel = { center: '', period: '' };
  show('homeView');
}
async function stfSave(btn) {
  const { center, period } = stfSel;
  if (!center) return toast('اختاري اسم المركز', false);
  const staff = stfGet();
  const exists = STF.some(x => mcKey(x.center) === mcKey(center) && x.period === period);
  if (!exists && !staff.guard && !staff.adm.length && !staff.work.length && !staff.tch.length) return toast('اكتبي اسماً واحداً على الأقل', false);
  setBtnBusy(btn, true, 'جارِ الحفظ...');
  try {
    const out = await api('saveStaff', { center, period, staff });
    STF = STF.filter(x => !(x.center === out.data.center && x.period === out.data.period)).concat(out.data);
    cacheSet('staff', STF);
    stfShow();
    toast('تم حفظ بيانات الموظفات');
  } catch (e) { toast(e.message, false); }
  finally { setBtnBusy(btn, false); }
}
document.getElementById('sfPeriod').addEventListener('change', e => {
  if (e.target.checked) document.querySelectorAll('#sfPeriod input').forEach(i => { if (i !== e.target) i.checked = false; });
  stfCenterChanged();
});
