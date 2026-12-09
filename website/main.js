(function () {
  var cfg = window.QOVRA_CONFIG || {};

  // Reuse the hero store buttons in the download section, and point them at the real stores once known.
  var heroStores = document.getElementById('hero-stores');
  var dlStores = document.getElementById('download-stores');
  if (heroStores && dlStores) dlStores.innerHTML = heroStores.innerHTML;
  document.querySelectorAll('.store').forEach(function (a) {
    var apple = a.getAttribute('aria-label').indexOf('App Store') > -1;
    var url = apple ? cfg.appStoreUrl : cfg.playStoreUrl;
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else if (cfg.appUrl) a.href = cfg.appUrl.replace(/\/$/, '') + '/';
  });

  // Point Sign Up and Download buttons at the web app when there is one.
  if (cfg.appUrl) {
    document.querySelectorAll('[data-app]').forEach(function (a) {
      a.href = cfg.appUrl.replace(/\/$/, '') + '/' + a.getAttribute('data-app');
    });
  }

  // Mobile menu
  var menuBtn = document.querySelector('.menu');
  var menu = document.getElementById('mobile-menu');
  menuBtn.addEventListener('click', function () {
    var open = menu.hasAttribute('hidden');
    if (open) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', '');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) { menu.setAttribute('hidden', ''); menuBtn.setAttribute('aria-expanded', 'false'); }
  });

  // Highlight the current section in the nav
  var links = document.querySelectorAll('.links a');
  var sections = ['top', 'features', 'how', 'why'].map(function (id) { return document.getElementById(id); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { if (s) io.observe(s); });
  }

  var validEmail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };

  function save(table, row) {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return Promise.resolve();
    return fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + table, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: 'Bearer ' + cfg.supabaseAnonKey,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    }).then(function (r) {
      // 409 means this email already signed up, which is fine.
      if (!r.ok && r.status !== 409) throw new Error('save failed');
    });
  }

  // Sign-up link form
  var form = document.getElementById('signup');
  var msg = form.querySelector('.form-msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.email.value.trim().toLowerCase();
    msg.className = 'form-msg';
    if (!validEmail(email)) { msg.textContent = 'Please enter a valid email address.'; msg.classList.add('err'); form.email.focus(); return; }
    var btn = form.querySelector('button');
    btn.disabled = true; btn.textContent = 'Sending…';
    save('signup_requests', { email: email, role: form.role.value, source: 'website' })
      .then(function () {
        msg.textContent = 'Thank you. We’ll send your secure sign‑up link to ' + email + '.';
        msg.classList.add('ok'); form.reset();
      })
      .catch(function () { msg.textContent = 'Something went wrong. Please try again in a moment.'; msg.classList.add('err'); })
      .finally(function () { btn.disabled = false; btn.textContent = 'Send link'; });
  });

  // Footer newsletter
  var sub = document.getElementById('subscribe');
  var subMsg = document.querySelector('.sub-msg');
  sub.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = document.getElementById('sub-email');
    var email = input.value.trim().toLowerCase();
    subMsg.className = 'sub-msg';
    if (!validEmail(email)) { subMsg.textContent = 'Please enter a valid email address.'; subMsg.classList.add('err'); return; }
    save('signup_requests', { email: email, role: 'Newsletter', source: 'footer' })
      .then(function () { subMsg.textContent = 'You’re subscribed. Thank you!'; input.value = ''; })
      .catch(function () { subMsg.textContent = 'Something went wrong. Please try again.'; subMsg.classList.add('err'); });
  });
})();
