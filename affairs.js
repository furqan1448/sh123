/* ===== وحدة شؤون الموظفات (affairs.html): عرض وتعديل بيانات المعلمات والموظفات ===== */
const HR = 'وحدة شؤون الموظفات';
const el = id => document.getElementById(id);
let HR_STAFF = [], HR_CENTERS = [];

function hrShow(id) { ['loginView', 'homeView', 'tpView', 'stView'].forEach(v => el(v).classList.toggle('hidden', v !== id)); window.scrollTo(0, 0); }
async function hrEnter() {
  const out = await api('getLists');
  if (!out.profile || out.profile.unit !== HR) throw new Error('هذا الحساب ليس من ' + HR);
  HR_CENTERS = (out.data && out.data.centers) || [];
  hrShow('homeView');
}
async function hrLogin(btn) {
  const u = el('un').value, p = el('pw').value.trim();
  if (!u || !p) return toast('اختاري الاسم واكتبي كلمة المرور', false);
  localStorage.setItem(USER_KEY, u); localStorage.setItem(PW_KEY, p);
  setBtnBusy(btn, true, 'جارِ التحقق...');
  try { await hrEnter(); }
  catch (e) { localStorage.removeItem(USER_KEY); localStorage.removeItem(PW_KEY); toast(e.message, false); }
  finally { setBtnBusy(btn, false); }
}
function hrLogout() {
  localStorage.removeItem(USER_KEY); localStorage.removeItem(PW_KEY);
  try { sessionStorage.clear(); } catch (e) {}
  cacheClear(); el('pw').value = ''; hrShow('loginView');
}
function hrTeachers() {
  hrShow('tpView');
  tpLoadView('tpBox', () => api('tchProfiles'), { title: 'بيانات المعلمات', who: getUser(), canEdit: true, noDel: true, byCenter: true });
}
async function hrStaff() {
  hrShow('stView');
  el('stCenter').innerHTML = centerOpts(HR_CENTERS, 'اختاري المركز');
  el('stBody').classList.add('hidden');
  el('stList').innerHTML = '<p class="empty">جارِ التحميل...</p>';
  try { HR_STAFF = (await api('getStaff')).data || []; hrList(); }
  catch (e) { el('stCenter').innerHTML = ''; el('stList').innerHTML = ''; toast(e.message, false); }   // بلا تحميل لا يُسمح بالحفظ
}
// كل المسجَّل لجميع المراكز
function hrList() {
  HR_STAFF.sort((a, b) => a.center.localeCompare(b.center, 'ar'));
  el('stList').innerHTML = HR_STAFF.map((r, i) => {
    const s = r.staff || {};
    const row = (t, L) => L.length ? '<div><b>' + t + ':</b> ' + L.map(esc).join('، ') + '</div>' : '';
    return '<div style="border-bottom:1px solid #eee;padding:10px 0;line-height:1.9"><b style="color:var(--primary)">' + esc(r.center) + (r.period ? ' (' + esc(r.period) + ')' : '') + '</b>' +
      row('الحارس', s.guard ? [s.guard] : []) + row('الإداريات', (s.adm || []).map(a => a.t + ' ' + a.n)) + row('العاملات', s.work || []) + row('المعلمات', s.tch || []) +
      (r.by ? '<small style="color:var(--muted)">آخر تعديل: ' + esc(r.by) + '</small><br>' : '') +
      '<button type="button" class="btn light" onclick="hrEdit(' + i + ')">تعديل</button></div>';
  }).join('') || '<p class="empty">لم تُسجَّل بيانات موظفات بعد.</p>';
}
function hrEdit(i) {
  el('stCenter').value = HR_STAFF[i].center; el('stPer').value = HR_STAFF[i].period; hrPick();
  el('stEdit').scrollIntoView({ behavior: 'smooth' });
}
function hrPick() {
  const c = el('stCenter').value;
  el('stBody').classList.toggle('hidden', !c);
  if (!c) return;
  const r = HR_STAFF.find(x => x.center === c && x.period === el('stPer').value), s = (r && r.staff) || {};
  el('stInfo').textContent = r ? (r.by ? 'آخر تعديل: ' + r.by + ' — ' + r.at : '') : 'لا توجد أسماء محفوظة بعد.';
  el('stGuard').value = s.guard || '';
  el('stAdm').value = (s.adm || []).map(a => a.t + ': ' + a.n).join('\n');
  el('stWork').value = (s.work || []).join('\n');
  el('stTch').value = (s.tch || []).join('\n');
}
async function hrSave(btn) {
  const lines = id => el(id).value.split('\n').map(x => x.trim()).filter(Boolean);
  const adm = lines('stAdm').map(l => { const i = l.indexOf(':'); return i < 0 ? { t: 'الإدارية', n: l } : { t: l.slice(0, i).trim(), n: l.slice(i + 1).trim() }; });
  setBtnBusy(btn, true, 'جارِ الحفظ...');
  try {
    const d = (await api('saveStaff', { center: el('stCenter').value, period: el('stPer').value, staff: { guard: el('stGuard').value.trim(), adm, work: lines('stWork'), tch: lines('stTch') } })).data;
    HR_STAFF = HR_STAFF.filter(x => !(x.center === d.center && x.period === d.period)).concat(d);
    hrList(); hrPick(); toast('تم الحفظ');
  } catch (e) { toast(e.message, false); }
  finally { setBtnBusy(btn, false); }
}
loadLoginNames('users', 'un', { unit: HR });
if (getUser() && getPw()) hrEnter().catch(() => {});
