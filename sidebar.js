/* القائمة الجانبية الموحدة لكل الصفحات */
(function () {
  var P = [
    ['index.html', 'الرئيسية', '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'],
    ['mushrifat.html', 'الإشراف التربوي', '<path d="M12 6c-2-1.6-5-2-9-1v14c4-1 7-.6 9 1 2-1.6 5-2 9-1V5c-4-1-7-.6-9 1zM12 6v14"/>'],
    ['sighar.html', 'تحفيظ الصغار', '<circle cx="8" cy="6" r="3"/><path d="M3 20v-4c0-6 10-6 10 0v4"/><circle cx="17.5" cy="11" r="2.3"/><path d="M14.5 20v-1c0-5 6-5 6 0v1"/>'],
    ['idari.html', 'الإشراف الإداري', '<path d="M9 4h6v3H9zM9 5.5H6v15h12v-15h-3M9 13.5l2 2 4-4"/>'],
    ['affairs.html', 'شؤون الموظفات', '<path d="M3 5h18v14H3zM14 10h4M14 14h4M6 16c.6-2 5.4-2 6 0"/><circle cx="9" cy="10.5" r="2"/>'],
    ['teachers.html', 'المعلمات', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>'],
    ['centers.html', 'إدارة المراكز', '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-5h6v5"/>'],
    ['units.html', 'إدارة الوحدات', '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>']
    , ['admin.html', 'إدارة الموقع', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>']
  ];
  var here = location.pathname.split('/').pop() || 'index.html';
  var side = document.createElement('aside');
  side.className = 'hsd';
  side.innerHTML = '<img class="logo" src="furqan-logo.png" alt="شعار جمعية فرقان"><nav>' + P.map(function (p) {
    var cur = p[0] === here || p[0] === here + '.html';
    return '<a href="' + p[0] + '"' + (cur ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p[2] + '</svg>' + p[1] + '</a>';
  }).join('') + '<a href="https://furqan1448.github.io/adawat/" target="_blank" rel="noopener">الأدوات الإلكترونية</a></nav>';
  document.body.insertBefore(side, document.body.firstChild);
  document.body.classList.add('hsd-on');
})();
