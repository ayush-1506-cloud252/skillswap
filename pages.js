// pages.js – injects the same top navbar on every inner page.
// Load it AFTER app.js. To add or rename a menu item, edit the PAGES list below (one place only).
(function () {
  const PAGES = [
    ['dashboard.html', 'bi-grid-1x2',  'Dashboard'],
    ['explore.html',   'bi-compass',   'Find Partners'],
    ['requests.html',  'bi-send',      'Requests'],
    ['sessions.html',  'bi-calendar3', 'Sessions'],
    ['profile.html',   'bi-person',    'Profile']
  ];
  const cur = location.pathname.split('/').pop() || 'dashboard.html';

  let pending = 0, name = '', av = '';
  try {
    pending = getReq().filter(r => r.status === 'pending' && r.dir === 'in').length;
    name = me.name.split(' ')[0];
    av = avatar(me.name);
  } catch (e) { /* app.js not ready: nav still renders */ }

  const links = PAGES.map(([href, icon, label]) => `
    <li class="nav-item"><a class="nav-link${href === cur ? ' active' : ''}" href="${href}">
      <i class="bi ${icon} me-1"></i>${label}${href === 'requests.html' && pending ? ` <span class="badge rounded-pill text-bg-warning">${pending}</span>` : ''}</a></li>`).join('');

  document.body.insertAdjacentHTML('afterbegin', `
  <nav class="navbar navbar-expand-lg fixed-top" id="nav">
    <div class="container-fluid dx-wrap">
      <a class="navbar-brand brand" href="index.html"><span class="brand-icon"><i class="bi bi-arrow-left-right"></i></span>SkillSwap</a>
      <button class="navbar-toggler border-0" data-bs-toggle="collapse" data-bs-target="#menu" aria-label="Toggle menu"><i class="bi bi-list fs-2"></i></button>
      <div class="collapse navbar-collapse" id="menu">
        <ul class="navbar-nav mx-auto gap-lg-1">${links}</ul>
        <a class="dx-user text-decoration-none text-dark" href="profile.html">${av}<span>${name}</span></a>
      </div>
    </div>
  </nav>`);
})();
