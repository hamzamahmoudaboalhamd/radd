(function () {
  'use strict';
  var R = window.R, el = R.el, sb = R.sb;
  var D = { ov: null, st: null }, cur = { name: 'overview', param: null };
  var STAT = { trial: ['تجربة', 'brand'], active: ['شغالة', 'ok'], past_due: ['منتهية', 'bad'], paused: ['موقوفة', 'warn'] };
  var PN = { trial: 'تجربة', pro: 'اشتراك رَدّ' };
  var WS = { requested: ['جديد', 'warn'], linking: ['بنربط', 'brand'], connected: ['اتربط', 'ok'], failed: ['فشل', 'bad'] };
  var PS = { pending: ['بانتظار التأكيد', 'warn'], confirmed: ['اتأكد', 'ok'], rejected: ['مرفوض', 'bad'] };

  async function rpc(n, a) { var r = await sb.rpc(n, a || {}); if (r.error) throw r.error; return r.data; }
  function badge(t, k) { return el('span', 'badge ' + (k || ''), t); }
  function panel(t, right) { var p = el('section', 'panel'), h = el('div', 'panel-h'); h.appendChild(el('h2', null, t)); if (right) h.appendChild(right); p.appendChild(h); return p; }
  function empty(t) { var e = el('div', 'empty'); e.appendChild(el('b', null, t)); return e; }
  function pageH(t, s) { var h = el('div', 'page-h'), d = el('div'); d.appendChild(el('h1', null, t)); if (s) d.appendChild(el('p', null, s)); h.appendChild(d); return h; }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ج'; }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  function daysLeft(iso) { return iso ? Math.ceil((new Date(iso) - Date.now()) / 864e5) : null; }
  function btn(text, fn, cls, done) {
    var b = el('button', 'btn sm ' + (cls || 'soft'), text); b.type = 'button';
    b.addEventListener('click', async function () {
      b.disabled = true;
      try { await fn(); R.toast(done || 'تم.'); await reload(); } catch (e) { if (e && e.message !== 'cancel') R.toast(e && e.message && /[؀-ۿ]/.test(e.message) ? e.message : R.err(e)); b.disabled = false; }
    });
    return b;
  }

  function exportCsv(name, rows, cols) {
    var esc = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var txt = '\ufeff' + [cols.map(function (c) { return c[1]; }).join(',')].concat(rows.map(function (r) { return cols.map(function (c) { return esc(r[c[0]]); }).join(','); })).join('\n');
    var u = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); var a = document.createElement('a'); a.href = u; a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  function exportBtn(name, rows, cols) { var b = el('button', 'btn ghost sm', 'تصدير CSV'); b.type = 'button'; b.addEventListener('click', function () { exportCsv(name, rows, cols); }); return b; }
  // ---------- auth ----------
  function showLogin(msgText) {
    var root = R.clear(R.$('root')); var a = el('div', 'auth'); root.appendChild(a);
    var main = el('div', 'auth-main'); a.appendChild(main);
    main.appendChild(el('span', 'logo', 'رَدّ')); main.appendChild(el('h1', null, 'لوحة الإدارة')); main.appendChild(el('p', 'muted', 'للمسؤولين فقط.'));
    var brand = el('aside', 'auth-brand'); a.appendChild(brand); brand.appendChild(el('span', 'logo', 'رَدّ')); var m = el('div'); brand.appendChild(m); m.appendChild(el('h2', null, 'كل العيادات في مكان واحد.')); m.appendChild(el('p', null, 'الاشتراكات، طلبات الربط، والمدفوعات.')); brand.appendChild(el('div'));
    var f = el('form'); f.style.marginTop = '22px'; main.appendChild(f);
    function fld(l, id, type) { var d = el('div', 'field'), lb = el('label', null, l), i = el('input'); i.id = id; i.type = type; i.dir = 'ltr'; i.required = true; lb.htmlFor = id; d.appendChild(lb); d.appendChild(i); f.appendChild(d); return i; }
    var em = fld('الإيميل', 'em', 'email'), pw = fld('كلمة السر', 'pw', 'password');
    var b = el('button', 'btn block', 'دخول'); b.type = 'submit'; f.appendChild(b); var ms = el('p', 'msg'); f.appendChild(ms); if (msgText) R.setMsg(ms, msgText, 'err');
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); b.disabled = true; R.setMsg(ms, '');
      var r = await sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value });
      if (r.error) { R.setMsg(ms, R.err(r.error), 'err'); b.disabled = false; return; }
      start();
    });
  }
  async function start() {
    try {
      var ok = await sb.rpc('is_admin');
      if (ok.data !== true) { await sb.auth.signOut(); showLogin('الحساب ده مش حساب إدارة.'); return; }
      await reload(true); buildShell(); window.addEventListener('hashchange', route); route();
      setInterval(function () { if (!document.hidden) reload(); }, 60000);
    } catch (e) { showLogin(R.err(e)); }
  }
  async function reload(first) {
    var r = await Promise.all([rpc('admin_overview'), rpc('admin_stats')]); D.ov = r[0]; D.st = r[1];
    if (!first) { updPips(); var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; paint(); }
  }

  // ---------- shell ----------
  var NAV = [['overview', 'نظرة عامة', 'chart'], ['clinics', 'العيادات', 'clinic'], ['requests', 'طلبات الربط', 'link'], ['payments', 'المدفوعات', 'card'], ['reports', 'التقارير', 'chart']];
  function buildShell() {
    var root = R.clear(R.$('root')), shell = el('div', 'shell'); root.appendChild(shell);
    var side = el('aside', 'side'); shell.appendChild(side); side.appendChild(el('div', 'logo', 'رَدّ — إدارة'));
    var nav = el('nav'); side.appendChild(nav);
    function mk(host) { NAV.forEach(function (n) { var a = el('a'); a.href = '#/' + n[0]; a.dataset.r = n[0]; a.appendChild(R.icon(n[2])); a.appendChild(el('span', null, n[1])); if (n[0] === 'requests' || n[0] === 'payments') { var p = el('span', 'pip'); p.hidden = true; p.dataset.pip = n[0]; a.appendChild(p); } host.appendChild(a); }); }
    mk(nav);
    var foot = el('div', 'foot'); side.appendChild(foot); foot.appendChild(R.acctButton('acct', { name: 'الإدارة', sub: 'مدير النظام', items: [['#/reports', 'التقارير والإحصائيات', 'chart'], ['index.html?as=clinic', 'افتح تطبيق العيادة', 'clinic']] }));
    var col = el('div'); shell.appendChild(col);
    var top = el('header', 'topbar'); col.appendChild(top); top.appendChild(el('span', 'logo', 'رَدّ')); var tt = el('span', 'title'); tt.id = 'tt'; top.appendChild(tt);
    top.appendChild(R.acctButton('acct-top', { name: 'الإدارة', sub: 'مدير النظام', items: [['#/reports', 'التقارير والإحصائيات', 'chart'], ['index.html?as=clinic', 'افتح تطبيق العيادة', 'clinic']] }));
    var main = el('main', 'main'); main.id = 'view'; col.appendChild(main);
    var tab = el('nav', 'tabbar'); shell.appendChild(tab); mk(tab); updPips();
  }
  function updPips() {
    var c = { requests: D.st.pending_wa, payments: D.st.pending_payments };
    document.querySelectorAll('[data-pip]').forEach(function (p) { var n = c[p.dataset.pip] || 0; p.textContent = n; p.hidden = !n; });
  }
  var VIEWS = {};
  function route() {
    var h = (location.hash || '#/overview').replace(/^#\//, '').split('/');
    cur = { name: VIEWS[h[0]] ? h[0] : 'overview', param: h[1] || null };
    document.querySelectorAll('[data-r]').forEach(function (a) { if (a.dataset.r === cur.name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    R.$('tt').textContent = VIEWS[cur.name].t; document.title = VIEWS[cur.name].t + ' — رَدّ';
    paint(); window.scrollTo(0, 0);
  }
  function paint() { var b = R.clear(R.$('view')); VIEWS[cur.name].r(b, cur.param); }

  // ---------- overview ----------
  function chart(daily) {
    var W = 640, H = 200, pl = 8, pr = 8, pt = 14, pb = 28, n = daily.length;
    var max = Math.max(4, Math.max.apply(null, daily.map(function (d) { return Math.max(d.convs, d.appts); })));
    var step = (W - pl - pr) / n, bw = Math.min(26, step * .55);
    var ns = 'http://www.w3.org/2000/svg'; var s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'محادثات وحجوزات آخر 14 يوم'); s.style.width = '100%'; s.style.height = 'auto'; s.style.direction = 'ltr';
    function e(t, a) { var x = document.createElementNS(ns, t); Object.keys(a).forEach(function (k) { x.setAttribute(k, a[k]); }); s.appendChild(x); return x; }
    [0, .5, 1].forEach(function (f) { var y = pt + (H - pt - pb) * (1 - f); e('line', { x1: pl, x2: W - pr, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1 }); var t = e('text', { x: W - pr, y: y - 3, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--muted)' }); t.textContent = Math.round(max * f); });
    var pts = [];
    daily.forEach(function (d, i) {
      var x = pl + step * i + step / 2, h1 = (H - pt - pb) * d.convs / max, y1 = H - pb - h1;
      var r = e('rect', { x: x - bw / 2, y: y1, width: bw, height: Math.max(h1, 0), rx: 3, fill: 'var(--brand)', opacity: .85 }); var tl = document.createElementNS(ns, 'title'); tl.textContent = d.d + ': ' + d.convs + ' محادثة، ' + d.appts + ' حجز'; r.appendChild(tl);
      pts.push(x + ',' + (H - pb - (H - pt - pb) * d.appts / max));
      if (i % 2 === 1 || i === n - 1) { var t = e('text', { x: x, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' }); t.textContent = d.d.slice(8) + '/' + d.d.slice(5, 7); }
    });
    e('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--signal)', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    pts.forEach(function (p) { var c = p.split(','); e('circle', { cx: c[0], cy: c[1], r: 3.5, fill: 'var(--surface)', stroke: 'var(--signal)', 'stroke-width': 2 }); });
    return s;
  }
  VIEWS.overview = { t: 'نظرة عامة', r: function (box) {
    var s = D.st; box.appendChild(pageH('نظرة عامة', 'حالة كل العيادات دلوقتي.'));
    var st = el('div', 'stats'); st.style.gridTemplateColumns = 'repeat(auto-fit,minmax(140px,1fr))'; box.appendChild(st);
    [[money(s.mrr_egp), 'إيراد شهري متكرر'], [num(s.clinics_active), 'عيادات شغالة'], [num(s.clinics_trial), 'في التجربة'], [num(s.clinics_linked) + ' / ' + num(s.clinics_total), 'مربوطة بواتساب'], [money(s.revenue_30d), 'محصّل آخر 30 يوم']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, x[0])); d.appendChild(el('span', null, x[1])); st.appendChild(d); });
    var cols = el('div', 'cols'); cols.style.marginTop = '16px'; box.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
    var lg = el('div'); lg.style.cssText = 'display:flex;gap:14px;font-size:13px;color:var(--muted)';
    [['var(--brand)', 'محادثات جديدة'], ['var(--signal)', 'حجوزات']].forEach(function (x) { var i = el('span'); var d = el('span', 'dot'); d.style.background = x[0]; d.style.display = 'inline-block'; d.style.marginInlineEnd = '6px'; i.appendChild(d); i.appendChild(document.createTextNode(x[1])); lg.appendChild(i); });
    var cp = panel('آخر 14 يوم', lg); L.appendChild(cp); var cb = el('div', 'panel-b'); cb.appendChild(chart(s.daily || [])); cp.appendChild(cb);
    var mp = panel('هذا الشهر'); L.appendChild(mp); var mb = el('div', 'stats'); mb.style.cssText = 'border:0;border-radius:0;grid-template-columns:1fr 1fr'; mp.appendChild(mb);
    [[num(s.patients_month), 'مريض كلّم البوت'], [num(s.appointments_month), 'حجز اتعمل']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, x[0])); d.appendChild(el('span', null, x[1])); mb.appendChild(d); });

    var tp = panel('تحتاج تدخل'); Rr.appendChild(tp); var items = [];
    (D.ov.payments || []).filter(function (p) { return p.status === 'pending'; }).forEach(function (p) { items.push(['دفعة ' + money(p.amount_egp) + ' من ' + p.clinic, 'payments', 'warn']); });
    (D.ov.wa_requests || []).filter(function (r) { return r.status === 'requested' || r.status === 'linking'; }).forEach(function (r) { items.push(['طلب ربط: ' + r.clinic, 'requests', 'warn']); });
    (D.ov.clinics || []).forEach(function (c) { var d = daysLeft(c.trial_ends_at); if (c.status === 'trial' && d !== null && d <= 3) items.push([c.name + ': التجربة ' + (d < 0 ? 'خلصت' : 'بتخلص بعد ' + d + ' يوم'), 'clinics/' + c.id, 'brand']); if (c.status === 'past_due') items.push([c.name + ': الاشتراك منتهي', 'clinics/' + c.id, 'bad']); });
    if (!items.length) tp.appendChild(empty('مفيش حاجة محتاجة تدخل')); items.slice(0, 12).forEach(function (x) {
      var it = el('button', 'item'); it.type = 'button'; it.appendChild(el('span', 'grow', x[0])); it.appendChild(badge('افتح', x[2])); it.addEventListener('click', function () { location.hash = '#/' + x[1]; }); tp.appendChild(it);
    });
  } };

  // ---------- clinics ----------
  var cq = '', cf = 'all';
  VIEWS.clinics = { t: 'العيادات', r: function (box, id) {
    if (id) return detail(box, id);
    var all = D.ov.clinics || []; var ph = pageH('العيادات', num(all.length) + ' عيادة'); ph.appendChild(exportBtn('clinics', all, [['name', 'الاسم'], ['specialty', 'التخصص'], ['email', 'الإيميل'], ['status', 'الحالة'], ['plan', 'الباقة'], ['paid_until', 'ينتهي'], ['wa_phone_id', 'واتساب'], ['conversations', 'محادثات'], ['appointments', 'حجوزات'], ['created_at', 'التسجيل']])); box.appendChild(ph);
    var p = el('section', 'panel'); box.appendChild(p);
    var fl = el('div', 'filters'); p.appendChild(fl);
    [['all', 'الكل'], ['trial', 'تجربة'], ['active', 'شغالة'], ['past_due', 'منتهية'], ['paused', 'موقوفة'], ['nowa', 'غير مربوطة']].forEach(function (f) { var l = el('label', 'chip'), i = el('input'); i.type = 'radio'; i.name = 'cf'; i.checked = cf === f[0]; i.addEventListener('change', function () { cf = f[0]; paint(); }); l.appendChild(i); l.appendChild(el('span', null, f[1])); fl.appendChild(l); });
    var sr = el('div', 'search'), si = el('input'); si.type = 'search'; si.placeholder = 'ابحث بالاسم أو الإيميل'; si.value = cq; si.setAttribute('aria-label', 'بحث'); sr.appendChild(si); p.appendChild(sr);
    var lst = el('div', 'list'); p.appendChild(lst);
    function draw() {
      R.clear(lst); var q = cq.trim().toLowerCase();
      var rows = all.filter(function (c) { if (cf === 'nowa' ? !!c.wa_phone_id : cf !== 'all' && c.status !== cf) return false; return !q || (c.name || '').toLowerCase().indexOf(q) > -1 || (c.email || '').toLowerCase().indexOf(q) > -1; });
      if (!rows.length) { lst.appendChild(empty('مفيش عيادات')); return; }
      rows.forEach(function (c) {
        var it = el('button', 'item'); it.type = 'button'; it.appendChild(el('span', 'avatar', R.initial(c.name)));
        var g = el('div', 'grow'); var t1 = el('div', 't1'); t1.appendChild(el('b', null, c.name)); g.appendChild(t1);
        g.appendChild(el('div', 't2', [c.specialty, c.email].filter(Boolean).join(' · '))); it.appendChild(g);
        if (!c.wa_phone_id) it.appendChild(badge('بدون واتساب', 'warn')); it.appendChild(badge(PN[c.plan] || c.plan, '')); var sv = STAT[c.status] || [c.status, '']; it.appendChild(badge(sv[0], sv[1]));
        it.addEventListener('click', function () { location.hash = '#/clinics/' + c.id; }); lst.appendChild(it);
      });
    }
    si.addEventListener('input', function () { cq = si.value; draw(); }); draw();
  } };

  function detail(box, id) {
    var back = el('button', 'link', '← كل العيادات'); back.type = 'button'; back.addEventListener('click', function () { location.hash = '#/clinics'; }); box.appendChild(back);
    var holder = el('div'); box.appendChild(holder); holder.appendChild(el('p', 'muted', 'جاري التحميل…'));
    rpc('admin_clinic_detail', { p_clinic: id }).then(function (d) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      var c = d.clinic, sv = STAT[c.status] || [c.status, '']; var h = pageH(c.name, [c.specialty, (d.members || []).join('، ')].filter(Boolean).join(' · ')); h.appendChild(badge(sv[0], sv[1])); holder.appendChild(h);
      var cols = el('div', 'cols'); holder.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
      var ap = panel('إجراءات'); L.appendChild(ap); var ab = el('div', 'panel-b stack'); ap.appendChild(ab);
      function row(label, nodes) { var r = el('div', 'field'); r.appendChild(el('label', null, label)); var w = el('div'); w.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center'; nodes.forEach(function (n) { w.appendChild(n); }); r.appendChild(w); ab.appendChild(r); }
      var sel = el('select'); sel.style.display = 'none'; var po = el('option', null, PN.pro); po.value = 'pro'; sel.appendChild(po);
      var mo = el('select'); mo.style.width = 'auto'; [[1, 'شهر'], [3, '3 شهور'], [12, 'سنة']].forEach(function (m) { var o = el('option', null, m[1]); o.value = m[0]; mo.appendChild(o); });
      row('تفعيل اشتراك (دفع يدوي)', [mo, btn('فعّل', function () { return rpc('admin_activate', { p_clinic: id, p_plan: sel.value, p_months: +mo.value }); }, 'btn', 'اتفعّل الاشتراك.')]);
      row('مد التجربة', [7, 14].map(function (n) { return btn('+' + n + ' يوم', function () { return rpc('admin_extend_trial', { p_clinic: id, p_days: n }); }); }));
      row('حالة العيادة', [c.status === 'paused' ? btn('شغّل تاني', function () { return rpc('admin_set_clinic_status', { p_clinic: id, p_status: c.paid_until && new Date(c.paid_until) > new Date() ? 'active' : 'trial' }); }) : btn('وقّف', function () { if (!confirm('توقف ' + c.name + '؟')) throw new Error('cancel'); return rpc('admin_set_clinic_status', { p_clinic: id, p_status: 'paused' }); }, 'danger')]);
      var pid = el('input'); pid.dir = 'ltr'; pid.placeholder = 'Phone number ID'; pid.value = c.wa_phone_id || ''; pid.style.maxWidth = '240px';
      var wr = [pid, btn(c.wa_phone_id ? 'حدّث' : 'اربط', function () { if (!pid.value.trim()) throw new Error('اكتب Phone number ID'); return rpc('admin_link_wa', { p_clinic: id, p_phone_id: pid.value.trim() }); }, 'btn', 'اتربط.')];
      if (c.wa_phone_id) wr.push(btn('فك الربط', function () { if (!confirm('فك ربط واتساب؟')) throw new Error('cancel'); return rpc('admin_link_wa', { p_clinic: id, p_phone_id: '' }); }, 'danger'));
      row('ربط واتساب', wr);
      var ip = panel('معلومات'); Rr.appendChild(ip); var il = el('div', 'list'); ip.appendChild(il);
      [['الباقة', PN[c.plan] || c.plan], ['الاشتراك ينتهي', c.paid_until ? R.dateLong(c.paid_until) : '—'], ['التجربة تنتهي', c.trial_ends_at ? R.dateLong(c.trial_ends_at) : '—'], ['واتساب', c.wa_phone_id || 'غير مربوط'], ['رقم العيادة', c.clinic_phone || '—'], ['آخر نشاط', d.last_activity ? R.ago(d.last_activity) : 'لا يوجد'], ['اتسجلت', R.dateLong(c.created_at)]].forEach(function (x) { var it = el('div', 'item'); it.style.cursor = 'default'; it.appendChild(el('span', 'grow muted', x[0])); var v = el('b', null, x[1]); v.dir = 'auto'; it.appendChild(v); il.appendChild(it); });
      if (d.usage) { var up = panel('الاستخدام الشهر ده'); Rr.appendChild(up); var ub = el('div', 'panel-b'); ub.textContent = num(d.usage.patients_month) + ' مريض · ' + num(d.usage.doctors) + ' دكتور'; up.appendChild(ub); }
      var sp = panel('الدكاترة والخدمات'); L.appendChild(sp); var sl = el('div', 'list'); sp.appendChild(sl);
      (d.doctors || []).forEach(function (x) { var it = el('div', 'item'); it.style.cursor = 'default'; it.appendChild(el('span', 'grow', x.name + (x.specialty ? ' — ' + x.specialty : ''))); it.appendChild(badge('دكتور', '')); sl.appendChild(it); });
      (d.services || []).forEach(function (x) { var it = el('div', 'item'); it.style.cursor = 'default'; it.appendChild(el('span', 'grow', x.name)); it.appendChild(el('b', null, x.price != null ? x.price + ' ج' : '—')); sl.appendChild(it); });
      var pp = panel('المدفوعات'); L.appendChild(pp); if (!(d.payments || []).length) pp.appendChild(empty('مفيش مدفوعات'));
      (d.payments || []).forEach(function (p) { var it = el('div', 'item'); it.style.cursor = 'default'; var g = el('div', 'grow'); g.appendChild(el('b', null, (PN[p.plan] || p.plan) + ' — ' + p.months + ' شهر')); g.appendChild(el('div', 't2', R.dateLong(p.created_at))); it.appendChild(g); it.appendChild(el('b', null, money(p.amount_egp))); var sv2 = PS[p.status] || [p.status, '']; it.appendChild(badge(sv2[0], sv2[1])); pp.appendChild(it); });
    }).catch(function () { R.clear(holder); holder.appendChild(empty('مقدرناش نحمّل العيادة')); });
  }

  // ---------- requests ----------
  VIEWS.requests = { t: 'طلبات الربط', r: function (box) {
    box.appendChild(pageH('طلبات ربط واتساب', 'اربط الرقم من Meta وبعدين حط الـ Phone number ID هنا.'));
    var rows = D.ov.wa_requests || []; var p = el('section', 'panel'); box.appendChild(p); if (!rows.length) p.appendChild(empty('مفيش طلبات'));
    rows.forEach(function (x) {
      var it = el('div', 'item'); it.style.cssText = 'cursor:default;flex-wrap:wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, x.clinic)); var ph = el('div', 't2', x.phone); ph.dir = 'ltr'; ph.style.textAlign = 'start'; g.appendChild(ph); it.appendChild(g);
      var sv = WS[x.status] || [x.status, '']; it.appendChild(badge(sv[0], sv[1]));
      if (x.status === 'requested' || x.status === 'linking') {
        var w = el('div'); w.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;width:100%'; var inp = el('input'); inp.dir = 'ltr'; inp.placeholder = 'Phone number ID'; inp.style.maxWidth = '220px'; w.appendChild(inp);
        w.appendChild(btn('اربط', function () { if (!inp.value.trim()) throw new Error('اكتب Phone number ID'); return rpc('admin_link_wa', { p_clinic: x.clinic_id, p_phone_id: inp.value.trim(), p_request: x.id }); }, 'btn', 'اتربط.'));
        if (x.status === 'requested') w.appendChild(btn('بنربط', function () { return rpc('admin_set_wa_request', { p_request: x.id, p_status: 'linking' }); }));
        w.appendChild(btn('فشل', function () { return rpc('admin_set_wa_request', { p_request: x.id, p_status: 'failed' }); }, 'danger')); it.appendChild(w);
      }
      p.appendChild(it);
    });
  } };

  // ---------- payments ----------
  VIEWS.reports = { t: 'التقارير والإحصائيات', r: function (box) {
    box.appendChild(pageH('التقارير والإحصائيات', 'أداء النظام كله على كل العيادات.'));
    var holder = el('div'); box.appendChild(holder); holder.appendChild(el('p', 'muted', 'جاري التحميل…'));
    rpc('admin_reports').then(function (d) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      var cols = el('div', 'cols'); holder.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
      function bars(host, rows, fmt) { var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1])); var g = el('div', 'bars'); host.appendChild(g); rows.forEach(function (r) { var x = el('div', 'bar-row'); x.appendChild(el('span', null, r[0])); var t = el('div', 'tr'), i = el('i'); i.style.width = Math.round(r[1] / mx * 100) + '%'; t.appendChild(i); x.appendChild(t); x.appendChild(el('b', null, fmt ? fmt(r[1]) : num(r[1]))); g.appendChild(x); }); }
      function pn(title, rows, fmt, parent) { var p = panel(title); (parent || L).appendChild(p); var b = el('div', 'panel-b'); p.appendChild(b); if (!rows.length || rows.every(function (r) { return !r[1]; })) b.appendChild(el('p', 'muted', 'لسه مفيش بيانات.')); else bars(b, rows, fmt); }
      var mo = d.months || [];
      pn('الإيراد المحصّل (آخر 6 شهور)', mo.map(function (m) { return [m.m, m.revenue]; }), money);
      pn('عيادات جديدة (آخر 6 شهور)', mo.map(function (m) { return [m.m, m.new_clinics]; }));
      pn('الحجوزات (آخر 6 شهور)', mo.map(function (m) { return [m.m, m.appts]; }));
      var f = d.funnel || {};
      pn('رحلة العيادة', [['سجّلت', f.signed_up], ['جهّزت بياناتها', f.setup_done], ['ربطت واتساب', f.linked], ['جاتلها محادثات', f.had_conversation], ['دفعت', f.paid]], null, Rr);
      var at = d.attention || {}; var pct = at.total ? Math.round((at.total - at.needs) / at.total * 100) : null;
      var kp = panel('البوت (آخر 30 يوم)'); Rr.appendChild(kp); var ks = el('div', 'stats'); ks.style.cssText = 'border:0;border-radius:0;grid-template-columns:1fr 1fr'; kp.appendChild(ks);
      [[pct === null ? '—' : num(pct) + '%', 'محادثات خلّصها البوت لوحده'], [num(at.needs), 'محتاجة تدخل بشري']].forEach(function (x) { var q = el('div'); q.appendChild(el('b', null, x[0])); q.appendChild(el('span', null, x[1])); ks.appendChild(q); });
      var ST = { confirmed: 'متأكد', pending: 'منتظر', cancelled: 'ملغي', canceled: 'ملغي', done: 'تم', completed: 'تم', no_show: 'ما حضرش' }, SR = { bot: 'البوت', manual: 'يدوي', app: 'التطبيق', whatsapp: 'واتساب' };
      pn('حالة الحجوزات (30 يوم)', Object.keys(d.appt_status || {}).map(function (k) { return [ST[k] || k, d.appt_status[k]]; }), null, Rr);
      pn('مصدر الحجوزات (30 يوم)', Object.keys(d.appt_source || {}).map(function (k) { return [SR[k] || k, d.appt_source[k]]; }), null, Rr);
      pn('أكتر ساعات حجز (30 يوم)', (d.hours || []).map(function (h) { return [h.h + ':00', h.n]; }));
      var tp = panel('أنشط العيادات (30 يوم)'); L.appendChild(tp); (d.top || []).forEach(function (t) { var it = el('div', 'item'); it.style.cursor = 'pointer'; var g = el('div', 'grow'); g.appendChild(el('b', null, t.name)); g.appendChild(el('div', 't2', num(t.convs) + ' محادثة · ' + num(t.appts) + ' حجز')); it.appendChild(g); it.addEventListener('click', function () { location.hash = '#/clinics/' + t.id; }); tp.appendChild(it); });
      if (!(d.top || []).length) tp.appendChild(el('p', 'muted', 'لسه مفيش عيادات.'));
    }).catch(function (e) { R.clear(holder); holder.appendChild(el('p', 'msg err', R.err(e))); });
  } };
  VIEWS.payments = { t: 'المدفوعات', r: function (box) {
    var rows = D.ov.payments || []; var pph = pageH('المدفوعات', 'اتأكد من الإنستاباي قبل التفعيل.'); pph.appendChild(exportBtn('payments', rows, [['clinic', 'العيادة'], ['plan', 'الباقة'], ['months', 'شهور'], ['amount_egp', 'المبلغ'], ['reference', 'المرجع'], ['status', 'الحالة'], ['created_at', 'التاريخ']])); box.appendChild(pph); var p = el('section', 'panel'); box.appendChild(p); if (!rows.length) p.appendChild(empty('مفيش مدفوعات'));
    rows.forEach(function (x) {
      var it = el('div', 'item'); it.style.cssText = 'cursor:default;flex-wrap:wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, x.clinic)); var t2 = el('div', 't2', (PN[x.plan] || x.plan) + ' — ' + x.months + ' شهر · ' + R.dateLong(x.created_at) + ' · مرجع: ' + (x.reference || '—')); g.appendChild(t2); it.appendChild(g);
      it.appendChild(el('b', null, money(x.amount_egp))); var sv = PS[x.status] || [x.status, '']; it.appendChild(badge(sv[0], sv[1]));
      if (x.status === 'pending') { var w = el('div'); w.style.cssText = 'display:flex;gap:8px;width:100%'; w.appendChild(btn('استلمت وفعّل', function () { return rpc('admin_activate', { p_clinic: x.clinic_id, p_plan: x.plan, p_months: x.months }); }, 'btn', 'اتفعّل الاشتراك.')); w.appendChild(btn('ارفض', function () { return rpc('admin_reject_payment', { p_id: x.id }); }, 'danger')); it.appendChild(w); }
      p.appendChild(it);
    });
  } };

  (async function () {
    var s = await sb.auth.getSession();
    if (s.data && s.data.session) start(); else showLogin();
  })();
})();
