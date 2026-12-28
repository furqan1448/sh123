// عرض الرؤية والعد التنازلي في الصفحة الرئيسية
var SITE_DEFAULT = [['عودة الموظفات','2027-01-17'],['بداية إجازة شهر رمضان','2027-02-03'],['العودة بعد إجازة رمضان','2027-03-14'],['بداية إجازة عيد الأضحى','2027-04-29'],['العودة بعد إجازة الأضحى','2027-05-23'],['بداية إجازة الموظفات','2027-06-24']].map(function (e) { return { n: e[0], d: e[1] }; });
(function () {
  var box = document.getElementById('cal'); if (!box) return;
  var data = { events: SITE_DEFAULT };
  try { data = JSON.parse(localStorage.getItem('site_cal')) || data; } catch (e) {}
  var num = function (n) { return n.toLocaleString('ar-SA-u-nu-arab', { useGrouping: false }); };
  var fmt = function (d, cal) { return new Intl.DateTimeFormat('ar-SA-u-nu-arab-ca-' + cal, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' }).format(d); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var target = 0, lit = 0;
  function draw() {
    var now = Date.now();
    var up = data.events.map(function (e) { return { n: esc(e.n), t: new Date(e.d + 'T00:00:00+03:00') }; })
      .filter(function (e) { return e.t > now; }).sort(function (a, b) { return a.t - b.t; });
    var left = up[0] ? up[0].t - now : 0;
    target = up[0] ? +up[0].t : 0;
    var file = /^https:\/\//.test(data.file || '') ? '<a class="file" href="' + esc(data.file) + '" target="_blank" rel="noopener">عرض الجدول الزمني</a>' : '';
    box.innerHTML = '<div class="count"><div>المتبقي على</div><h2>' + (up[0] ? up[0].n : 'لا توجد مواعيد قادمة') + '</h2>' + (up[0] ? '<p>' + fmt(up[0].t, 'islamic-umalqura') + ' الموافق ' + fmt(up[0].t, 'gregory') + '</p>' : '') + '<div class="nums">' +
      [[Math.floor(left / 864e5), 'يوم'], [Math.floor(left / 36e5) % 24, 'ساعة'], [Math.floor(left / 6e4) % 60, 'دقيقة'], [Math.floor(left / 1e3) % 60, 'ثانية']].map(function (x) { return '<div><b>' + num(x[0]) + '</b><span>' + x[1] + '</span></div>'; }).join('') +
      '</div>' + file + '</div><div class="list"><b>مواعيد قادمة</b>' + up.slice(0, 6).map(function (e) {
        return '<div class="row"><span>' + e.n + '</span><div><em>' + fmt(e.t, 'islamic-umalqura') + '</em><small>' + fmt(e.t, 'gregory') + '</small></div></div>';
      }).join('') + '</div>';
  }
  draw();
  setInterval(function () {
    if (!target) return;
    var left = target - Date.now();
    if (left <= 0) return draw();
    var v = [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60];
    [].forEach.call(box.querySelectorAll('.nums b'), function (b, i) { b.textContent = num(v[i]); });
  }, 1000);
  // يتنقل التظليل بين المواعيد
  setInterval(function () {
    var rows = box.querySelectorAll('.row'); if (!rows.length) return;
    lit = (lit + 1) % rows.length;
    [].forEach.call(rows, function (r, i) { r.classList.toggle('lit', i === lit); });
  }, 2500);
  fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'siteGet' }) })
    .then(function (r) { return r.json(); }).then(function (o) {
      if (!o.ok || !o.data) return;
      data = { events: o.data.events || SITE_DEFAULT, file: o.data.file };
      localStorage.setItem('site_cal', JSON.stringify(data)); draw();
    }).catch(function () {});
})();
