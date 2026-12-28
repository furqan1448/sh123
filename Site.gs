// ===== إدارة الموقع: الجدول الزمني ومواعيد العداد =====
function siteRead_() {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty('SITE') || '{}');
}
function siteSave_(req) {
  const d = siteRead_();
  d.events = (req.events || []).slice(0, 60).map(e => ({ n: String(e.n).slice(0, 80), d: String(e.d).slice(0, 10) }));
  if (req.file) {
    if (['application/pdf', 'image/jpeg', 'image/png'].indexOf(req.file.type) < 0) return { ok: false, error: 'المسموح: PDF أو صورة' };
    const f = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(req.file.data), req.file.type, 'الجدول الزمني'));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    d.file = f.getUrl();
  }
  PropertiesService.getScriptProperties().setProperty('SITE', JSON.stringify(d));
  return { ok: true, data: d };
}
