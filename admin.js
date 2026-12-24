(function () {
  'use strict';
  var R = window.R, el = R.el, sb = R.sb;
  var D = { ov: null, st: null, health: [], fin: null, costs: null }, cur = { name: 'overview', param: null };
  var STAT = { limit: ['وصلت الحد', 'bad'], pending: ['بانتظار الاشتراك', 'warn'], trial: ['تجربة', 'brand'], active: ['شغالة', 'ok'], past_due: ['منتهية', 'bad'], paused: ['موقوفة', 'warn'] };
  var PN = { none: 'بدون اشتراك', trial: 'تجربة', starter: 'الأساسية', pro: 'الأساسية المتقدمة' };
  PN.pro = 'المتقدمة';
  var WS = { requested: ['جديد', 'warn'], code_sent: ['بانتظار الكود', 'brand'], code_received: ['الكود وصل', 'warn'], linking: ['بنربط', 'brand'], connected: ['اتربط', 'ok'], failed: ['فشل', 'bad'] };
  var PS = { pending: ['بانتظار التأكيد', 'warn'], confirmed: ['اتأكد', 'ok'], rejected: ['مرفوض', 'bad'] };

  async function rpc(n, a) { var r = await sb.rpc(n, a || {}); if (r.error) throw r.error; return r.data; }
  function badge(t, k) { return el('span', 'badge ' + (k || ''), t); }
  function panel(t, right, ic) {
    var p = el('section', 'panel'), h = el('div', 'panel-h'), ht = el('div', 'panel-h-title');
    if (ic) ht.appendChild(R.icon(ic));
    ht.appendChild(el('h2', null, t));
    h.appendChild(ht);
    if (right) h.appendChild(right);
    p.appendChild(h);
    return p;
  }
  function empty(t, ic) {
    var e = el('div', 'empty');
    var bx = el('div', 'empty-ic'); bx.appendChild(R.icon(ic || 'sparkles'));
    e.appendChild(bx);
    e.appendChild(el('b', null, t));
    return e;
  }
  function pageH(t, s, acts) {
    var h = el('div', 'page-h'), d = el('div');
    d.appendChild(el('h1', null, t)); if (s) d.appendChild(el('p', null, s)); h.appendChild(d);
    if (acts && acts.length) { var a = el('div', 'page-acts'); acts.forEach(function (n) { a.appendChild(n); }); h.appendChild(a); }
    return h;
  }
  function kpiCard(val, lbl, sub, ic, opts) {
    opts = opts || {};
    var card = el('div', 'kpi' + (opts.alert ? ' alert' : ''));
    var top = el('div', 'kpi-top');
    top.appendChild(el('span', 'kpi-lbl', lbl));
    var icBox = el('span', 'kpi-ic'); icBox.appendChild(R.icon(ic || 'chart'));
    top.appendChild(icBox); card.appendChild(top);
    card.appendChild(el('div', 'kpi-val', String(val)));
    if (sub) card.appendChild(el('div', 'kpi-sub', sub));
    return card;
  }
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

  function healthOf(id) {
    var h = (D.health || []).filter(function (x) { return x.id === id; })[0]; if (!h) return [];
    var o = [], d = h.last_activity ? Math.floor((Date.now() - new Date(h.last_activity)) / 864e5) : null;
    if (h.status === 'past_due') o.push(['الاشتراك منتهي والبوت واقف', 'bad']);
    else if (h.status === 'paused') o.push(['العيادة موقوفة', 'warn']);
    else if (h.status === 'pending') o.push(['لسه ما اشتركتش', 'warn']);
    if (!h.wa_phone_id) o.push([h.wa_request ? 'الربط لسه ما خلصش (' + ((WS[h.wa_request] || [h.wa_request])[0]) + ')' : 'مفيش رقم واتساب مربوط', 'warn']);
    else if (h.status === 'active' || h.status === 'trial') {
      if (h.send_errors > 0) o.push(['فشل إرسال ' + h.send_errors + ' رسالة آخر 7 أيام' + (h.last_error ? ': ' + String(h.last_error).slice(0, 80) : ''), 'bad']);
      if (d === null) o.push(['مربوطة بس محدش كلّم البوت لسه', 'warn']);
      else if (d >= 7) o.push(['مفيش رسايل بقالها ' + d + ' يوم', 'warn']);
    }
    return o;
  }
  function exportCsv(name, rows, cols) {
    var esc = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var txt = '\ufeff' + [cols.map(function (c) { return c[1]; }).join(',')].concat(rows.map(function (r) { return cols.map(function (c) { return esc(r[c[0]]); }).join(','); })).join('\n');
    var u = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); var a = document.createElement('a'); a.href = u; a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  function exportBtn(name, rows, cols) {
    var b = el('button', 'btn ghost sm', 'تصدير CSV'); b.type = 'button';
    b.appendChild(R.icon('download'));
    b.addEventListener('click', function () { exportCsv(name, rows, cols); });
    return b;
  }

  // ---------- auth ----------
  function showLogin(msgText) {
    var root = R.clear(R.$('root')); var a = el('div', 'auth'); root.appendChild(a);
    var main = el('div', 'auth-main'); a.appendChild(main);
    var lg = R.logo('رَدّ'); lg.style.marginBottom = '24px'; main.appendChild(lg);
    main.appendChild(el('h1', null, 'لوحة الإدارة')); main.appendChild(el('p', 'muted', 'للمسؤولين فقط.'));
    var brand = el('aside', 'auth-brand'); a.appendChild(brand);
    var bl = R.logo('رَدّ — إدارة'); bl.style.color = '#fff'; brand.appendChild(bl);
    var m = el('div'); brand.appendChild(m);
    m.appendChild(el('h2', null, 'كل العيادات في مكان واحد.'));
    m.appendChild(el('p', null, 'الاشتراكات، طلبات الربط، والمدفوعات.'));
    var art = el('img', 'auth-art'); art.src = 'assets/clinic-hero.webp'; art.alt = 'لوحة إدارة رَدّ'; m.appendChild(art);
    brand.appendChild(el('div'));

    var f = el('form'); f.style.marginTop = '22px'; main.appendChild(f);
    function fld(l, id, type) {
      var d = el('div', 'field'), lb = el('label', null, l), i = el('input');
      i.id = id; i.type = type; i.dir = 'ltr'; i.required = true; lb.htmlFor = id;
      d.appendChild(lb);
      if (type === 'password') {
        var wrap = el('div', 'input-wrap');
        if (i.dir) wrap.dir = i.dir;
        wrap.appendChild(i);
        var tg = el('button', 'pw-toggle'); tg.type = 'button'; tg.setAttribute('aria-label', 'إظهار كلمة السر');
        tg.appendChild(R.icon('eye'));
        tg.addEventListener('click', function () {
          var s = i.type === 'password'; i.type = s ? 'text' : 'password';
          R.clear(tg); tg.appendChild(R.icon(s ? 'eyeOff' : 'eye'));
        });
        wrap.appendChild(tg); d.appendChild(wrap);
      } else { d.appendChild(i); }
      f.appendChild(d); return i;
    }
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
    var r = await Promise.all([rpc('admin_overview'), rpc('admin_stats'), rpc('admin_health').catch(function () { return []; }), rpc('admin_finance').catch(function () { return null; }), rpc('admin_costs').catch(function () { return null; })]); D.costs = r[4]; D.ov = r[0]; D.st = r[1]; D.health = r[2] || []; D.fin = r[3];
    if (!first) { updPips(); var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return; paint(); }
  }

  // ---------- shell ----------
  var NAV = [['overview', 'نظرة عامة', 'home'], ['clinics', 'العيادات', 'clinic'], ['requests', 'طلبات الربط', 'link'], ['money', 'الفلوس', 'card'], ['reports', 'التقارير', 'chart']];
  function buildShell() {
    var root = R.clear(R.$('root')), shell = el('div', 'shell'); root.appendChild(shell);
    var side = el('aside', 'side'); shell.appendChild(side);
    var sbBrand = el('div', 'side-brand');
    sbBrand.appendChild(R.logo('رَدّ'));
    sbBrand.appendChild(el('span', 'side-sub', 'إدارة'));
    side.appendChild(sbBrand);
    var nav = el('nav'); side.appendChild(nav);
    function mk(host) { NAV.forEach(function (n) { var a = el('a'); a.href = '#/' + n[0]; a.dataset.r = n[0]; a.appendChild(R.icon(n[2])); a.appendChild(el('span', null, n[1])); if (n[0] === 'requests' || n[0] === 'money') { var p = el('span', 'pip'); p.hidden = true; p.dataset.pip = n[0]; a.appendChild(p); } host.appendChild(a); }); }
    mk(nav);
    var foot = el('div', 'foot'); side.appendChild(foot); foot.appendChild(R.acctButton('acct', { name: 'الإدارة', sub: 'مدير النظام', items: [['#/reports', 'التقارير والإحصائيات', 'chart'], ['index.html?as=clinic', 'افتح تطبيق العيادة', 'clinic']] }));
    var col = el('div', 'col'); shell.appendChild(col);
    var top = el('header', 'topbar'); col.appendChild(top); top.appendChild(R.logo('رَدّ')); var tt = el('span', 'title'); tt.id = 'tt'; top.appendChild(tt);
    top.appendChild(R.acctButton('acct-top', { name: 'الإدارة', sub: 'مدير النظام', items: [['#/reports', 'التقارير والإحصائيات', 'chart'], ['index.html?as=clinic', 'افتح تطبيق العيادة', 'clinic']] }));
    var main = el('main', 'main'); main.id = 'view'; col.appendChild(main);
    var tab = el('nav', 'tabbar'); shell.appendChild(tab); mk(tab); updPips();
  }
  function updPips() {
    var c = { requests: D.st.pending_wa, money: D.st.pending_payments };
    document.querySelectorAll('[data-pip]').forEach(function (p) { var n = c[p.dataset.pip] || 0; p.textContent = n; p.hidden = !n; });
  }
  var VIEWS = {};
  function route() {
    var h = (location.hash || '#/overview').replace(/^#\//, '').split('/');
    var AL = { payments: ['money', 'dues'], finance: ['money', 'renew'], costs: ['money', 'bills'] }; if (AL[h[0]]) h = AL[h[0]];
    cur = { name: VIEWS[h[0]] ? h[0] : 'overview', param: h[1] || null };
    document.querySelectorAll('[data-r]').forEach(function (a) { if (a.dataset.r === cur.name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    R.$('tt').textContent = VIEWS[cur.name].t; document.title = VIEWS[cur.name].t + ' — رَدّ';
    paint(); window.scrollTo(0, 0);
  }
  function paint() {
    var v = R.$('view');
    var b = R.clear(v);
    b.classList.remove('anim-in'); void b.offsetWidth; b.classList.add('anim-in');
    VIEWS[cur.name].r(b, cur.param);
  }

  // ---------- overview ----------
  function chart(daily) {
    var W = 640, H = 200, pl = 8, pr = 8, pt = 14, pb = 28, n = daily.length || 1;
    var max = Math.max(4, Math.max.apply(null, daily.map(function (d) { return Math.max(d.convs, d.appts); }).concat([0])));
    var step = (W - pl - pr) / n, bw = Math.min(26, step * .55);
    var ns = 'http://www.w3.org/2000/svg'; var s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'محادثات وحجوزات آخر 14 يوم'); s.style.width = '100%'; s.style.height = 'auto'; s.style.direction = 'ltr';
    function e(t, a) { var x = document.createElementNS(ns, t); Object.keys(a).forEach(function (k) { x.setAttribute(k, a[k]); }); s.appendChild(x); return x; }
    [0, .5, 1].forEach(function (f) { var y = pt + (H - pt - pb) * (1 - f); e('line', { x1: pl, x2: W - pr, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1 }); var t = e('text', { x: W - pr, y: y - 3, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--muted)' }); t.textContent = Math.round(max * f); });
    var pts = [];
    daily.forEach(function (d, i) {
      var x = pl + step * i + step / 2, h1 = (H - pt - pb) * d.convs / max, y1 = H - pb - h1;
      var r = e('rect', { x: x - bw / 2, y: y1, width: bw, height: Math.max(h1, 0), rx: 4, fill: 'var(--brand)', opacity: .88 }); var tl = document.createElementNS(ns, 'title'); tl.textContent = d.d + ': ' + d.convs + ' محادثة، ' + d.appts + ' حجز'; r.appendChild(tl);
      pts.push(x + ',' + (H - pb - (H - pt - pb) * d.appts / max));
      if (i % 2 === 1 || i === n - 1) { var t = e('text', { x: x, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' }); t.textContent = d.d.slice(8) + '/' + d.d.slice(5, 7); }
    });
    if (pts.length) e('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--signal)', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    pts.forEach(function (p) { var c = p.split(','); e('circle', { cx: c[0], cy: c[1], r: 3.5, fill: 'var(--surface)', stroke: 'var(--signal)', 'stroke-width': 2 }); });
    return s;
  }
  VIEWS.overview = { t: 'نظرة عامة', r: function (box) {
    var s = D.st;
    var ref = el('button', 'btn ghost sm', 'تحديث'); ref.type = 'button'; ref.appendChild(R.icon('refresh'));
    ref.addEventListener('click', function () { reload(); });
    box.appendChild(pageH('نظرة عامة', 'حالة كل العيادات دلوقتي.', [ref]));

    var st = el('div', 'kpi-grid stagger'); box.appendChild(st);
    st.appendChild(kpiCard(money(s.mrr_egp), 'إيراد شهري متكرر', 'الاشتراكات الفعّالة', 'card'));
    st.appendChild(kpiCard(num(s.clinics_active), 'عيادات شغالة', 'اشتراك نشط حالياً', 'clinic'));
    st.appendChild(kpiCard(num(s.clinics_trial), 'بانتظار الاشتراك', 'تجربة أو قيد التفعيل', 'clock'));
    st.appendChild(kpiCard(num(s.clinics_linked) + ' / ' + num(s.clinics_total), 'مربوطة بواتساب', 'نسبة الربط بالمنصة', 'link'));
    st.appendChild(kpiCard(money(s.revenue_30d), 'محصّل آخر 30 يوم', 'دفعات مؤكدة', 'chart'));

    var cols = el('div', 'cols'); cols.style.marginTop = '18px'; box.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
    var lg = el('div', 'chart-legend');
    [['var(--brand)', 'محادثات جديدة'], ['var(--signal)', 'حجوزات']].forEach(function (x) { var i = el('span'); var d = el('span', 'dot'); d.style.background = x[0]; i.appendChild(d); i.appendChild(document.createTextNode(x[1])); lg.appendChild(i); });
    var cp = panel('آخر 14 يوم', lg, 'chart'); L.appendChild(cp); var cb = el('div', 'chart-wrap'); cb.appendChild(chart(s.daily || [])); cp.appendChild(cb);
    var mp = panel('هذا الشهر', null, 'cal'); L.appendChild(mp); var mb = el('div', 'stats'); mb.style.cssText = 'border:0;border-radius:0;grid-template-columns:1fr 1fr'; mp.appendChild(mb);
    [[num(s.patients_month), 'مريض كلّم البوت'], [num(s.appointments_month), 'حجز اتعمل']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, x[0])); d.appendChild(el('span', null, x[1])); mb.appendChild(d); });

    var fp = panel('المتابعة التلقائية على واتساب', null, 'send'); Rr.appendChild(fp); var fb = el('div', 'panel-b stack'); fp.appendChild(fb); fb.appendChild(el('p', 'hint', 'جاري التحميل…'));
    rpc('admin_followups_status').then(function (f) {
      R.clear(fb);
      fb.appendChild(el('p', 'hint', 'مقفول لحد ما حساب واتساب يبقى فيه وسيلة دفع والقالب (' + (f.template || 'radd_followup') + ') يتوافق عليه من ميتا وتحدّث الـ workflow. وقتها اتفعّله من هنا.'));
      var row = el('div', 'item'); row.appendChild(el('span', 'grow', 'الحالة')); row.appendChild(badge(f.enabled ? 'شغال' : 'مقفول', f.enabled ? 'ok' : 'warn')); fb.appendChild(row);
      var r2 = el('div', 'item'); r2.appendChild(el('span', 'grow', 'متابعات مستحقة لسه ما اتبعتلهاش')); r2.appendChild(el('b', null, String(f.pending_due))); fb.appendChild(r2);
      var r3 = el('div', 'item'); r3.appendChild(el('span', 'grow', 'اتبعت تلقائياً')); r3.appendChild(el('b', null, String(f.sent))); fb.appendChild(r3);
      var tg = el('button', f.enabled ? 'btn danger sm' : 'btn sm', f.enabled ? 'اقفل الإرسال التلقائي' : 'فعّل الإرسال التلقائي'); tg.type = 'button';
      tg.addEventListener('click', async function () {
        if (!f.enabled && !confirm('متأكد إن حساب واتساب جاهز والقالب متوافق عليه؟ الإرسال هيبدأ للمتابعات المستحقة.')) return;
        tg.disabled = true; try { await rpc('admin_set_followups_auto', { p_on: !f.enabled }); R.toast('اتحفظ.'); reload(); } catch (e) { R.toast(R.err(e)); tg.disabled = false; }
      }); fb.appendChild(tg);
    }).catch(function () { R.clear(fb); fb.appendChild(el('p', 'hint', 'مقدرناش نحمّل الحالة.')); });

    var tp = panel('تحتاج تدخل', null, 'bell'); Rr.appendChild(tp); var items = [];
    (D.ov.payments || []).filter(function (p) { return p.status === 'pending'; }).forEach(function (p) { items.push(['دفعة ' + money(p.amount_egp) + ' من ' + p.clinic, 'payments', 'warn']); });
    (D.ov.wa_requests || []).filter(function (r) { return r.status === 'requested' || r.status === 'linking'; }).forEach(function (r) { items.push(['طلب ربط: ' + r.clinic, 'requests', 'warn']); });
    (D.ov.clinics || []).forEach(function (c) { var d = daysLeft(c.trial_ends_at); if (c.status === 'trial' && d !== null && d <= 3) items.push([c.name + ': التجربة ' + (d < 0 ? 'خلصت' : 'بتخلص بعد ' + d + ' يوم'), 'clinics/' + c.id, 'brand']); if (c.status === 'past_due') items.push([c.name + ': الاشتراك منتهي', 'clinics/' + c.id, 'bad']); });
    (D.health || []).forEach(function (h) { healthOf(h.id).filter(function (x) { return x[1] === 'bad'; }).forEach(function (x) { items.push([h.name + ': ' + x[0], 'clinics/' + h.id, 'bad']); }); });
    if (!items.length) tp.appendChild(empty('مفيش حاجة محتاجة تدخل', 'checkCircle')); items.slice(0, 12).forEach(function (x) {
      var it = el('button', 'item'); it.type = 'button'; it.appendChild(el('span', 'grow', x[0])); it.appendChild(badge('افتح', x[2])); it.addEventListener('click', function () { location.hash = '#/' + x[1]; }); tp.appendChild(it);
    });
  } };

  // ---------- clinics ----------
  var cq = '', cf = 'all';
  VIEWS.clinics = { t: 'العيادات', r: function (box, id) {
    if (id) return detail(box, id);
    var all = D.ov.clinics || [];
    box.appendChild(pageH('العيادات', num(all.length) + ' عيادة', [exportBtn('clinics', all, [['name', 'الاسم'], ['specialty', 'التخصص'], ['email', 'الإيميل'], ['status', 'الحالة'], ['plan', 'الباقة'], ['paid_until', 'ينتهي'], ['wa_phone_id', 'واتساب'], ['conversations', 'محادثات'], ['appointments', 'حجوزات'], ['created_at', 'التسجيل']])]));
    var p = el('section', 'panel'); box.appendChild(p);
    var fl = el('div', 'filters'); p.appendChild(fl);
    [['all', 'الكل'], ['pending', 'بانتظار الاشتراك'], ['active', 'شغالة'], ['past_due', 'منتهية'], ['limit', 'وصلت الحد'], ['paused', 'موقوفة'], ['nowa', 'غير مربوطة']].forEach(function (f) { var l = el('label', 'chip'), i = el('input'); i.type = 'radio'; i.name = 'cf'; i.checked = cf === f[0]; i.addEventListener('change', function () { cf = f[0]; paint(); }); l.appendChild(i); l.appendChild(el('span', null, f[1])); fl.appendChild(l); });
    var sr = el('div', 'search'), si = el('input'); si.type = 'search'; si.placeholder = 'ابحث بالاسم أو الإيميل'; si.value = cq; si.setAttribute('aria-label', 'بحث'); sr.appendChild(si); p.appendChild(sr);
    var lst = el('div', 'list'); p.appendChild(lst);
    function draw() {
      R.clear(lst); var q = cq.trim().toLowerCase();
      var rows = all.filter(function (c) { if (cf === 'nowa' ? !!c.wa_phone_id : cf !== 'all' && c.status !== cf) return false; return !q || (c.name || '').toLowerCase().indexOf(q) > -1 || (c.email || '').toLowerCase().indexOf(q) > -1; });
      if (!rows.length) { lst.appendChild(empty('مفيش عيادات', 'clinic')); return; }
      rows.forEach(function (c) {
        var it = el('button', 'item'); it.type = 'button'; it.appendChild(el('span', 'avatar', R.initial(c.name)));
        var g = el('div', 'grow'); var t1 = el('div', 't1'); t1.appendChild(el('b', null, c.name)); g.appendChild(t1);
        g.appendChild(el('div', 't2', [c.specialty, c.email].filter(Boolean).join(' · '))); it.appendChild(g);
        var hi = healthOf(c.id); if (hi.length) it.appendChild(badge(hi.some(function (x) { return x[1] === 'bad'; }) ? 'مشكلة' : 'تنبيه', hi.some(function (x) { return x[1] === 'bad'; }) ? 'bad' : 'warn')); if (!c.wa_phone_id) it.appendChild(badge('بدون واتساب', 'warn')); it.appendChild(badge(PN[c.plan] || c.plan, '')); var sv = STAT[c.status] || [c.status, '']; it.appendChild(badge(sv[0], sv[1]));
        it.addEventListener('click', function () { location.hash = '#/clinics/' + c.id; }); lst.appendChild(it);
      });
    }
    si.addEventListener('input', function () { cq = si.value; draw(); }); draw();
  } };

  function detail(box, id) {
    var back = el('button', 'link', '← كل العيادات'); back.type = 'button'; back.addEventListener('click', function () { location.hash = '#/clinics'; }); box.appendChild(back);
    var holder = el('div'); box.appendChild(holder); holder.appendChild(el('div', 'skel card'));
    rpc('admin_clinic_detail', { p_clinic: id }).then(function (d) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      var c = d.clinic, sv = STAT[c.status] || [c.status, ''];
      holder.appendChild(pageH(c.name, [c.specialty, (d.members || []).join('، ')].filter(Boolean).join(' · '), [badge(sv[0], sv[1])]));
      var cols = el('div', 'cols'); holder.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
      var ap = panel('إجراءات', null, 'gear'); L.appendChild(ap); var ab = el('div', 'panel-b stack'); ap.appendChild(ab);
      function row(label, nodes) { var r = el('div', 'field'); r.appendChild(el('label', null, label)); var w = el('div'); w.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center'; nodes.forEach(function (n) { w.appendChild(n); }); r.appendChild(w); ab.appendChild(r); }
      var sel = el('select'); sel.style.width = 'auto'; [['starter', PN.starter], ['pro', PN.pro]].forEach(function (p) { var o = el('option', null, p[1]); o.value = p[0]; if (p[0] === c.plan) o.selected = true; sel.appendChild(o); });
      var mo = { value: 1 };
      row('تفعيل اشتراك شهر (دفع يدوي)', [sel, btn('فعّل', function () { return rpc('admin_activate', { p_clinic: id, p_plan: sel.value, p_months: +mo.value }); }, 'btn', 'اتفعّل الاشتراك.')]);
      row('حالة العيادة', [c.status === 'paused' ? btn('شغّل تاني', function () { return rpc('admin_set_clinic_status', { p_clinic: id, p_status: c.paid_until && new Date(c.paid_until) > new Date() ? 'active' : 'pending' }); }) : btn('وقّف', function () { if (!confirm('توقف ' + c.name + '؟')) throw new Error('cancel'); return rpc('admin_set_clinic_status', { p_clinic: id, p_status: 'paused' }); }, 'danger')]);
      var pid = el('input'); pid.dir = 'ltr'; pid.placeholder = 'Phone number ID'; pid.value = c.wa_phone_id || ''; pid.style.maxWidth = '240px';
      var wr = [pid, btn(c.wa_phone_id ? 'حدّث' : 'اربط', function () { if (!pid.value.trim()) throw new Error('اكتب Phone number ID'); return rpc('admin_link_wa', { p_clinic: id, p_phone_id: pid.value.trim() }); }, 'btn', 'اتربط.')];
      if (c.wa_phone_id) wr.push(btn('فك الربط', function () { if (!confirm('فك ربط واتساب؟')) throw new Error('cancel'); return rpc('admin_link_wa', { p_clinic: id, p_phone_id: '' }); }, 'danger'));
      row('ربط واتساب', wr);
      var wid = el('input'); wid.dir = 'ltr'; wid.placeholder = 'WABA ID'; wid.value = c.wa_waba_id || ''; wid.style.maxWidth = '240px';
      row('ربط تلقائي (WABA ID)', [wid, btn('اربط تلقائي', function () { var v = wid.value.replace(/\D/g, ''); if (v.length < 10) throw new Error('اكتب WABA ID صحيح'); return rpc('admin_connect_waba', { p_clinic: id, p_waba: v }); }, 'btn', 'بدأ الربط التلقائي. هيوصلك إشعار.')]);
      var ip = panel('معلومات', null, 'clinic'); Rr.appendChild(ip); var il = el('div', 'list'); ip.appendChild(il);
      [['الباقة', PN[c.plan] || c.plan], ['الاشتراك ينتهي', c.paid_until ? R.dateLong(c.paid_until) : '—'], ['واتساب', c.wa_phone_id || 'غير مربوط'], ['رقم العيادة', c.clinic_phone || '—'], ['آخر نشاط', d.last_activity ? R.ago(d.last_activity) : 'لا يوجد'], ['اتسجلت', R.dateLong(c.created_at)]].forEach(function (x) { var it = el('div', 'item'); it.appendChild(el('span', 'grow muted', x[0])); var v = el('b', null, x[1]); v.dir = 'auto'; it.appendChild(v); il.appendChild(it); });
      if (d.usage) { var up = panel('الاستخدام الشهر ده', null, 'chart'); Rr.appendChild(up); var ub = el('div', 'panel-b'); ub.textContent = num(d.usage.patients_month) + ' محادثة' + (d.usage.limit ? ' من ' + num(d.usage.limit) : '') + ' · ' + num(d.usage.doctors) + ' دكتور';
        if (d.usage.limit && !d.usage.hard) { var ov = el('div', 't2', d.usage.over > 0 ? 'عدّت الحد بـ ' + num(d.usage.over) + ' محادثة: مستحق زيادة ' + money(d.usage.over_amount) + ' (' + money(d.usage.overage_price) + ' لكل 100 محادثة)' : 'لو عدّت الحد: ' + money(d.usage.overage_price) + ' لكل 100 محادثة'); ov.style.marginTop = '6px'; ub.appendChild(ov); } up.appendChild(ub); }
      var bl = d.branches || [];
      if (bl.length) {
        var bp2 = panel('الفروع', null, 'clinic'); L.appendChild(bp2); var bl2 = el('div', 'list'); bp2.appendChild(bl2);
        var bpr = d.branch_pricing || {};
        var sm = el('div', 'item'); sm.appendChild(el('span', 'grow muted', 'فروع شغالة / المشمول في الباقة'));
        sm.appendChild(el('b', null, num(bpr.active || bl.filter(function (x) { return x.active; }).length) + ' / ' + num(bpr.included || 1))); bl2.appendChild(sm);
        if (bpr.extra_count > 0) { var ex = el('div', 'item'); ex.appendChild(el('span', 'grow muted', 'فروع زيادة (' + num(bpr.extra_count) + ')')); ex.appendChild(el('b', null, money(bpr.extra_total))); bl2.appendChild(ex); }
        bl.forEach(function (x) { var it = el('div', 'item'); it.appendChild(el('span', 'grow', x.name + (x.address ? ' — ' + x.address : ''))); if (x.is_main) it.appendChild(badge('الرئيسي', 'ok')); if (!x.active) it.appendChild(badge('موقوف', 'warn')); bl2.appendChild(it); });
      }
      var sp = panel('الدكاترة والخدمات', null, 'doctor'); L.appendChild(sp); var sl = el('div', 'list'); sp.appendChild(sl);
      (d.doctors || []).forEach(function (x) { var it = el('div', 'item'); it.appendChild(el('span', 'grow', x.name + (x.specialty ? ' — ' + x.specialty : ''))); it.appendChild(badge('دكتور', '')); sl.appendChild(it); });
      (d.services || []).forEach(function (x) { var it = el('div', 'item'); it.appendChild(el('span', 'grow', x.name)); it.appendChild(el('b', null, x.price != null ? x.price + ' ج' : '—')); sl.appendChild(it); });
      var pp = panel('المدفوعات', null, 'card'); L.appendChild(pp); if (!(d.payments || []).length) pp.appendChild(empty('مفيش مدفوعات', 'card'));
      (d.payments || []).forEach(function (p) { var it = el('div', 'item'); var g = el('div', 'grow'); g.appendChild(el('b', null, (PN[p.plan] || p.plan) + ' — ' + p.months + ' شهر')); g.appendChild(el('div', 't2', R.dateLong(p.created_at))); it.appendChild(g); it.appendChild(el('b', null, money(p.amount_egp))); var sv2 = PS[p.status] || [p.status, '']; it.appendChild(badge(sv2[0], sv2[1])); pp.appendChild(it); });

      // ---- health ----
      var hp = panel('صحة العيادة', null, 'checkCircle'); Rr.insertBefore(hp, Rr.firstChild); var hb = el('div', 'list'); hp.appendChild(hb);
      var hi = healthOf(id);
      if (!hi.length) { var ok = el('div', 'item'); ok.appendChild(el('span', 'grow', 'كله تمام: الاشتراك شغال والواتساب مربوط والرسايل ماشية.')); ok.appendChild(badge('سليمة', 'ok')); hb.appendChild(ok); }
      hi.forEach(function (x) { var it = el('div', 'item'); it.appendChild(el('span', 'grow', x[0])); it.appendChild(badge(x[1] === 'bad' ? 'مشكلة' : 'تنبيه', x[1])); hb.appendChild(it); });

      // ---- manage ----
      var mp = panel('إدارة العيادة', null, 'gear'); L.appendChild(mp); var mb = el('div', 'panel-b stack'); mp.appendChild(mb);
      function fld(label, val, ltr) { var f = el('div', 'field'); f.appendChild(el('label', null, label)); var i = el('input'); i.value = val || ''; if (ltr) i.dir = 'ltr'; f.appendChild(i); mb.appendChild(f); return i; }
      var fn = fld('اسم العيادة', c.name), fs = fld('التخصص', c.specialty), fp = fld('رقم العيادة', c.clinic_phone, true), fa = fld('العنوان', c.address);
      var sv0 = el('div'); sv0.appendChild(btn('احفظ البيانات', function () { return rpc('admin_update_clinic', { p_clinic: id, p_name: fn.value, p_specialty: fs.value, p_clinic_phone: fp.value, p_address: fa.value }); }, 'btn', 'اتحفظت البيانات.')); mb.appendChild(sv0);
      var pf = el('div', 'field'); pf.appendChild(el('label', null, 'الباقة وتاريخ التجديد (تعديل يدوي)')); var pw = el('div'); pw.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center'; pf.appendChild(pw); mb.appendChild(pf);
      var ps = el('select'); ps.style.width = 'auto'; [['starter', PN.starter], ['pro', PN.pro]].forEach(function (q) { var o = el('option', null, q[1]); o.value = q[0]; if (q[0] === c.plan) o.selected = true; ps.appendChild(o); }); pw.appendChild(ps);
      var pd = el('input'); pd.type = 'date'; pd.dir = 'ltr'; pd.style.width = 'auto'; if (c.paid_until) pd.value = new Date(c.paid_until).toLocaleDateString('en-CA'); pw.appendChild(pd);
      pw.appendChild(btn('احفظ', function () { if (!pd.value) throw new Error('اختار تاريخ التجديد'); return rpc('admin_set_plan', { p_clinic: id, p_plan: ps.value, p_paid_until: new Date(pd.value + 'T23:59:00').toISOString() }); }, 'btn', 'اتعدّل التجديد.'));
      var df = el('div', 'field'); df.appendChild(el('label', null, 'منطقة خطر')); var dw = el('div'); df.appendChild(dw); mb.appendChild(df);
      dw.appendChild(btn('امسح العيادة نهائياً', function () { var t = prompt('ده هيمسح العيادة وكل بياناتها ومحادثاتها ومفيش رجوع.\nاكتب اسم العيادة بالظبط للتأكيد:\n' + c.name); if (t === null) throw new Error('cancel'); return rpc('admin_delete_clinic', { p_clinic: id, p_name: t }).then(function () { location.hash = '#/clinics'; }); }, 'danger', 'اتمسحت العيادة.'));

      // ---- notes ----
      var np = panel('ملاحظات خاصة', null, 'chat'); Rr.appendChild(np); var nb = el('div', 'panel-b stack'); np.appendChild(nb);
      var nt = el('textarea'); nt.rows = 3; nt.placeholder = 'اكتب ملاحظة (مش بتظهر للعيادة)'; nb.appendChild(nt);
      var nw = el('div'); nw.appendChild(btn('أضف ملاحظة', function () { if (!nt.value.trim()) throw new Error('اكتب الملاحظة'); return rpc('admin_add_note', { p_clinic: id, p_body: nt.value }); }, 'btn', 'اتضافت الملاحظة.')); nb.appendChild(nw);
      var nl = el('div', 'list'); np.appendChild(nl);
      (d.notes || []).forEach(function (n) { var it = el('div', 'item'); var g = el('div', 'grow'); var bd = el('div', null, n.body); bd.style.whiteSpace = 'pre-wrap'; g.appendChild(bd); g.appendChild(el('div', 't2', R.dateLong(n.created_at))); it.appendChild(g); it.appendChild(btn('مسح', function () { if (!confirm('تمسح الملاحظة؟')) throw new Error('cancel'); return rpc('admin_delete_note', { p_id: n.id }); }, 'danger')); nl.appendChild(it); });

      // ---- log ----
      var LA = { activate: 'تفعيل اشتراك', status: 'تغيير حالة', wa_link: 'واتساب', note: 'ملاحظة', edit: 'تعديل بيانات', plan: 'تعديل الباقة', delete: 'مسح' };
      var lp = panel('سجل الإجراءات', null, 'clock'); Rr.appendChild(lp); var ll = el('div', 'list'); lp.appendChild(ll);
      if (!(d.log || []).length) lp.appendChild(empty('لسه مفيش إجراءات مسجّلة', 'clock'));
      (d.log || []).forEach(function (x) { var it = el('div', 'item'); var g = el('div', 'grow'); g.appendChild(el('b', null, LA[x.action] || x.action)); g.appendChild(el('div', 't2', (x.detail || '') + ' · ' + R.dateLong(x.created_at))); it.appendChild(g); ll.appendChild(it); });
    }).catch(function () { R.clear(holder); holder.appendChild(empty('مقدرناش نحمّل العيادة', 'clinic')); });
  }

  // ---------- requests ----------
  VIEWS.requests = { t: 'طلبات الربط', r: function (box) {
    box.appendChild(pageH('طلبات ربط واتساب', 'أضف رقم العيادة في بورتفوليو رَدّ على ميتا، واطلب الكود، وبعدين اضغط "اربط تلقائي".'));
    var rows = D.ov.wa_requests || []; var p = el('section', 'panel'); box.appendChild(p); if (!rows.length) p.appendChild(empty('مفيش طلبات', 'link'));
    rows.forEach(function (x) {
      var it = el('div', 'item'); it.style.flexWrap = 'wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, x.clinic)); var ph = el('div', 't2', x.phone); ph.dir = 'ltr'; ph.style.textAlign = 'start'; g.appendChild(ph); it.appendChild(g);
      if (x.waba_id) { var wi = el('div', 't2', 'WABA: ' + x.waba_id); wi.dir = 'ltr'; wi.style.textAlign = 'start'; g.appendChild(wi); }
      if (x.note) { g.appendChild(el('div', 't2', x.note)); }
      var sv = WS[x.status] || [x.status, '']; it.appendChild(badge(sv[0], sv[1]));
      if (x.code) { var cd = el('div', 'item'); cd.style.cssText = 'width:100%'; var cb2 = el('b', null, 'الكود: ' + x.code); cb2.dir = 'ltr'; cd.appendChild(cb2); g.appendChild(cb2); }
      if (x.status === 'requested' || x.status === 'code_sent' || x.status === 'code_received' || x.status === 'linking') {
        var w = el('div'); w.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;width:100%';
        var wi2 = el('input'); wi2.dir = 'ltr'; wi2.placeholder = 'WABA ID'; wi2.style.maxWidth = '200px'; wi2.value = x.waba_id || ''; w.appendChild(wi2);
        w.appendChild(btn('اربط تلقائي', function () { var v = wi2.value.replace(/\D/g, ''); if (v.length < 10) throw new Error('اكتب WABA ID صحيح'); return rpc('admin_connect_waba', { p_clinic: x.clinic_id, p_waba: v, p_request: x.id }); }, 'btn', 'بدأ الربط التلقائي.'));
        w.appendChild(btn('فشل', function () { return rpc('admin_set_wa_status', { p_request: x.id, p_status: 'failed' }); }, 'danger')); it.appendChild(w);
      }
      p.appendChild(it);
    });
  } };

  // ---------- finance ----------
  function renewalsView(box) {
    var f = D.fin || { months: [], renewals: [] }, rn = f.renewals || [], ms = f.months || [];
    var now = ms.length ? ms[ms.length - 1].revenue : 0, prev = ms.length > 1 ? ms[ms.length - 2].revenue : 0;
    var over = rn.filter(function (x) { return x.days_left < 0; }), soon = rn.filter(function (x) { return x.days_left >= 0 && x.days_left <= 30; });
    var exp = soon.reduce(function (a, x) { return a + (x.price || 0); }, 0);
    var rows = rn.map(function (x) { return { name: x.name, email: x.email, plan: PN[x.plan] || x.plan, paid_until: x.paid_until ? x.paid_until.slice(0, 10) : '', days_left: x.days_left, price: x.price }; });
    box.appendChild(pageH('التجديدات', 'مين هيجدد، مين متأخر، وكام دخل كل شهر.', [exportBtn('renewals', rows, [['name', 'العيادة'], ['email', 'الإيميل'], ['plan', 'الباقة'], ['paid_until', 'ينتهي'], ['days_left', 'متبقي (يوم)'], ['price', 'السعر']])]));
    var st = el('div', 'kpi-grid stagger'); box.appendChild(st);
    st.appendChild(kpiCard(money(now), 'إيراد الشهر ده', 'دفعات مؤكدة', 'card'));
    st.appendChild(kpiCard(money(prev), 'إيراد الشهر اللي فات', null, 'chart'));
    st.appendChild(kpiCard(money(exp), 'متوقع خلال 30 يوم', num(soon.length) + ' عيادة هتجدد', 'clock'));
    st.appendChild(kpiCard(num(over.length), 'متأخرة عن التجديد', over.length ? 'محتاجة متابعة' : 'مفيش', 'bell', { alert: over.length > 0 }));
    var cols = el('div', 'cols'); cols.style.marginTop = '18px'; box.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
    var rp = panel('التجديدات القادمة والمتأخرة', null, 'clock'); L.appendChild(rp);
    if (!rn.length) rp.appendChild(empty('مفيش اشتراكات', 'card'));
    rn.forEach(function (x) {
      var it = el('button', 'item'); it.type = 'button'; var g = el('div', 'grow'); g.appendChild(el('b', null, x.name)); g.appendChild(el('div', 't2', (PN[x.plan] || x.plan) + ' · ينتهي ' + R.dateLong(x.paid_until) + ' · ' + money(x.price))); it.appendChild(g);
      it.appendChild(badge(x.days_left < 0 ? 'متأخر ' + Math.abs(x.days_left) + ' يوم' : 'باقي ' + x.days_left + ' يوم', x.days_left < 0 ? 'bad' : x.days_left <= 7 ? 'warn' : 'ok'));
      it.addEventListener('click', function () { location.hash = '#/clinics/' + x.id; }); rp.appendChild(it);
    });
    var bp = panel('الإيراد آخر 12 شهر', null, 'chart'); Rr.appendChild(bp);
    var mx = Math.max.apply(null, ms.map(function (m) { return m.revenue; }).concat([1])); var g = el('div', 'bars'); bp.appendChild(g);
    ms.forEach(function (m) { var r = el('div', 'bar-row'); r.appendChild(el('span', null, m.m)); var t = el('div', 'tr'), i = el('i'); i.style.width = Math.round(m.revenue / mx * 100) + '%'; t.appendChild(i); r.appendChild(t); r.appendChild(el('b', null, money(m.revenue))); g.appendChild(r); });
  }


  // ---------- reports & payments ----------
  VIEWS.reports = { t: 'التقارير والإحصائيات', r: function (box) {
    box.appendChild(pageH('التقارير والإحصائيات', 'أداء النظام كله على كل العيادات.'));
    var holder = el('div'); box.appendChild(holder); holder.appendChild(el('div', 'skel card'));
    rpc('admin_reports').then(function (d) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      var cols = el('div', 'cols'); holder.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
      function bars(host, rows, fmt) { var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1])); var g = el('div', 'bars'); host.appendChild(g); rows.forEach(function (r) { var x = el('div', 'bar-row'); x.appendChild(el('span', null, r[0])); var t = el('div', 'tr'), i = el('i'); i.style.width = Math.round(r[1] / mx * 100) + '%'; t.appendChild(i); x.appendChild(t); x.appendChild(el('b', null, fmt ? fmt(r[1]) : num(r[1]))); g.appendChild(x); }); }
      function pn(title, rows, fmt, parent, ic) { var p = panel(title, null, ic || 'chart'); (parent || L).appendChild(p); if (!rows.length || rows.every(function (r) { return !r[1]; })) { var b = el('div', 'panel-b'); b.appendChild(el('p', 'muted', 'لسه مفيش بيانات.')); p.appendChild(b); } else bars(p, rows, fmt); }
      var mo = d.months || [];
      pn('الإيراد المحصّل (آخر 6 شهور)', mo.map(function (m) { return [m.m, m.revenue]; }), money, L, 'card');
      pn('عيادات جديدة (آخر 6 شهور)', mo.map(function (m) { return [m.m, m.new_clinics]; }), null, L, 'clinic');
      pn('الحجوزات (آخر 6 شهور)', mo.map(function (m) { return [m.m, m.appts]; }), null, L, 'cal');
      var f = d.funnel || {};
      pn('رحلة العيادة', [['سجّلت', f.signed_up], ['جهّزت بياناتها', f.setup_done], ['ربطت واتساب', f.linked], ['جاتلها محادثات', f.had_conversation], ['دفعت', f.paid]], null, Rr, 'sparkles');
      var at = d.attention || {}; var pct = at.total ? Math.round((at.total - at.needs) / at.total * 100) : null;
      var kp = panel('البوت (آخر 30 يوم)', null, 'chat'); Rr.appendChild(kp); var ks = el('div', 'stats'); ks.style.cssText = 'border:0;border-radius:0;grid-template-columns:1fr 1fr'; kp.appendChild(ks);
      [[pct === null ? '—' : num(pct) + '%', 'محادثات خلّصها البوت لوحده'], [num(at.needs), 'محتاجة تدخل بشري']].forEach(function (x) { var q = el('div'); q.appendChild(el('b', null, x[0])); q.appendChild(el('span', null, x[1])); ks.appendChild(q); });
      var ST = { confirmed: 'متأكد', pending: 'منتظر', cancelled: 'ملغي', canceled: 'ملغي', done: 'تم', completed: 'تم', no_show: 'ما حضرش' }, SR = { bot: 'البوت', manual: 'يدوي', app: 'التطبيق', whatsapp: 'واتساب' };
      pn('حالة الحجوزات (30 يوم)', Object.keys(d.appt_status || {}).map(function (k) { return [ST[k] || k, d.appt_status[k]]; }), null, Rr, 'cal');
      pn('مصدر الحجوزات (30 يوم)', Object.keys(d.appt_source || {}).map(function (k) { return [SR[k] || k, d.appt_source[k]]; }), null, Rr, 'link');
      pn('أكتر ساعات حجز (30 يوم)', (d.hours || []).map(function (h) { return [h.h + ':00', h.n]; }), null, L, 'clock');
      var tp = panel('أنشط العيادات (30 يوم)', null, 'clinic'); L.appendChild(tp); (d.top || []).forEach(function (t) { var it = el('button', 'item'); it.type = 'button'; var g = el('div', 'grow'); g.appendChild(el('b', null, t.name)); g.appendChild(el('div', 't2', num(t.convs) + ' محادثة · ' + num(t.appts) + ' حجز')); it.appendChild(g); it.addEventListener('click', function () { location.hash = '#/clinics/' + t.id; }); tp.appendChild(it); });
      if (!(d.top || []).length) { var tb = el('div', 'panel-b'); tb.appendChild(el('p', 'muted', 'لسه مفيش عيادات.')); tp.appendChild(tb); }
    }).catch(function (e) { R.clear(holder); holder.appendChild(el('p', 'msg err', R.err(e))); });
  } };
  // ---------- money (dues, bills, profit, renewals) ----------
  var MT = 'dues', MM = 0;
  function monthKey(off) { var d = new Date(Date.now() + 2 * 36e5); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - off); return d.toISOString().slice(0, 7); }
  var MAR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function monthName(k) { return MAR[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4); }
  var BILLKEY = {};
  VIEWS.money = { t: 'الفلوس', r: function (box, param) {
    if (param && ['dues', 'bills', 'profit', 'renew'].indexOf(param) > -1) MT = param;
    box.appendChild(pageH('الفلوس', 'اللي هتستلمه من العيادات، واللي بتدفعه، وربحك.'));
    var tabs = el('div', 'chips'); tabs.style.marginBottom = '16px';
    [['dues', 'مستحقات من العيادات'], ['bills', 'مصاريف عليا'], ['profit', 'الأرباح'], ['renew', 'التجديدات']].forEach(function (t) {
      var l = el('label', 'chip'), i = el('input'); i.type = 'radio'; i.name = 'mt'; i.checked = MT === t[0];
      i.addEventListener('change', function () { MT = t[0]; paint(); }); l.appendChild(i); l.appendChild(el('span', null, t[1])); tabs.appendChild(l);
    }); box.appendChild(tabs);
    var body = el('div'); box.appendChild(body);
    if (MT === 'dues') return duesView(body);
    if (MT === 'renew') return renewalsView(body);
    var mrow = el('div', 'chips'); mrow.style.marginBottom = '16px';
    [[0, 'الشهر ده'], [1, 'الشهر اللي فات']].forEach(function (m) { var l = el('label', 'chip'), i = el('input'); i.type = 'radio'; i.name = 'mm'; i.checked = MM === m[0]; i.addEventListener('change', function () { MM = m[0]; paint(); }); l.appendChild(i); l.appendChild(el('span', null, m[1] + ' (' + monthName(monthKey(m[0])) + ')')); mrow.appendChild(l); });
    body.appendChild(mrow);
    var holder = el('div'); body.appendChild(holder); holder.appendChild(el('div', 'skel card'));
    rpc('admin_cost_bills', { p_month: monthKey(MM) }).then(function (d) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      if (MT === 'bills') billsView(holder, d); else profitView(holder, d);
    }).catch(function (e) { R.clear(holder); holder.appendChild(el('p', 'msg err', R.err(e))); });
  } };

  function duesView(box) {
    var C = D.costs || { dues: [] }, dues = C.dues || [], owed = dues.reduce(function (a, x) { return a + x.amount; }, 0);
    var st = el('div', 'kpi-grid stagger'); box.appendChild(st);
    st.appendChild(kpiCard(money(owed), 'لسه ما اتدفعش ليك', num(dues.length) + ' دفعة من عيادات', 'card', { alert: dues.length > 0 }));
    st.appendChild(kpiCard(money(C.month_revenue || 0), 'اتحصّل الشهر ده', 'اشتراكات + تأسيس', 'chart'));
    var p = panel('دفعات منتظرة من العيادات', null, 'card'); p.style.marginTop = '16px'; box.appendChild(p);
    if (!dues.length) p.appendChild(empty('مفيش دفعات منتظرة', 'card'));
    dues.forEach(function (x) {
      var it = el('div', 'item'); it.style.flexWrap = 'wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, x.clinic));
      g.appendChild(el('div', 't2', 'الاشتراك (' + (PN[x.plan] || x.plan) + (x.months > 1 ? '، ' + x.months + ' شهور' : '') + '): ' + money(x.subscription)));
      if (x.setup_fee > 0) g.appendChild(el('div', 't2', 'رسوم التأسيس: ' + money(x.setup_fee)));
      if (x.discount_pct > 0) g.appendChild(el('div', 't2', 'خصم إحالة: ' + x.discount_pct + '%'));
      g.appendChild(el('div', 't2', 'تاريخ الطلب: ' + R.dateLong(x.created_at) + (x.reference ? ' · مرجع ' + x.reference : ''))); it.appendChild(g);
      var tot = el('div'); tot.style.textAlign = 'end'; tot.appendChild(el('b', null, money(x.amount))); tot.appendChild(el('div', 't2', 'الإجمالي')); it.appendChild(tot);
      var w = el('div'); w.style.cssText = 'display:flex;gap:8px;width:100%;flex-wrap:wrap';
      w.appendChild(btn('اتدفع ✓', function () { return rpc('admin_activate', { p_clinic: x.clinic_id, p_plan: x.plan, p_months: x.months }); }, 'btn', 'اتسجّل الدفع واتفعّل الاشتراك.'));
      w.appendChild(btn('لسه ما اتدفعش', function () { return rpc('admin_mark_unpaid', { p_clinic: x.clinic_id, p_detail: 'لسه ما دفعش ' + money(x.amount) + ' (متابعة ' + new Date().toLocaleDateString('en-GB') + ')' }); }, 'soft', 'اتسجّلت متابعة.'));
      w.appendChild(btn('ارفض', function () { return rpc('admin_reject_payment', { p_id: x.id }); }, 'danger'));
      it.appendChild(w); p.appendChild(it);
    });
    var hist = (D.ov.payments || []).filter(function (x) { return x.status !== 'pending'; });
    var hp = panel('آخر المدفوعات', hist.length ? exportBtn('payments', D.ov.payments || [], [['clinic', 'العيادة'], ['plan', 'الباقة'], ['months', 'شهور'], ['amount_egp', 'المبلغ'], ['reference', 'المرجع'], ['status', 'الحالة'], ['created_at', 'التاريخ']]) : null, 'clock'); hp.style.marginTop = '16px'; box.appendChild(hp);
    if (!hist.length) hp.appendChild(empty('لسه مفيش', 'card'));
    hist.forEach(function (x) { var it = el('div', 'item'), g = el('div', 'grow'); g.appendChild(el('b', null, x.clinic)); g.appendChild(el('div', 't2', (PN[x.plan] || x.plan) + ' · ' + R.dateLong(x.created_at))); it.appendChild(g); it.appendChild(el('b', null, money(x.amount_egp))); var sv = PS[x.status] || [x.status, '']; it.appendChild(badge(sv[0], sv[1])); hp.appendChild(it); });
  }

  function billTotals(d) {
    var tot = { collected: 0, cost: 0, paid: 0, unpaid: 0 };
    (d.clinics || []).forEach(function (c) { tot.collected += c.collected; c.items.forEach(function (i) { tot.cost += i.amount; if (c.paid[i.kind]) tot.paid += i.amount; else tot.unpaid += i.amount; }); });
    return tot;
  }
  function billsView(box, d) {
    var cl = d.clinics || [], t = billTotals(d), mk = d.month;
    var st = el('div', 'kpi-grid stagger'); box.appendChild(st);
    st.appendChild(kpiCard(money(Math.round(t.unpaid)), 'لسه مدفعتوش', 'مصاريف الشهر اللي فاضلة', 'bell', { alert: t.unpaid > 0 }));
    st.appendChild(kpiCard(money(Math.round(t.paid)), 'اتدفع', 'مصاريف علّمت عليها اتدفعت', 'card'));
    st.appendChild(kpiCard(money(Math.round(t.cost)), 'إجمالي المصاريف', monthName(mk), 'chart'));
    var note = el('p', 'muted', 'كل عيادة ليها مصاريفها لوحدها. دوس «اتدفعت» لما تدفع المبلغ، وارجع دوس «لسه» لو غلطت. الأرقام اللي عليها «تقدير» هتتحدث لوحدها لما البوت يسجّل الاستخدام الفعلي.'); note.style.margin = '14px 2px'; box.appendChild(note);
    if (!cl.length) box.appendChild(empty('مفيش عيادات', 'clinic'));
    cl.forEach(function (c) {
      var sum = c.items.reduce(function (a, i) { return a + i.amount; }, 0), pd = c.items.filter(function (i) { return c.paid[i.kind]; }).length;
      var p = panel(c.name, badge(pd === c.items.length ? 'كله اتدفع' : pd + ' من ' + c.items.length + ' اتدفع', pd === c.items.length ? 'ok' : 'warn'), 'clinic'); p.style.marginTop = '12px'; box.appendChild(p);
      c.items.forEach(function (i) {
        var done = !!c.paid[i.kind], it = el('div', 'item'); it.style.flexWrap = 'wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, i.label));
        g.appendChild(el('div', 't2', i.note + (i.est ? ' · تقدير' : '') + (done ? ' · اتدفعت ' + R.dateLong(c.paid[i.kind].at) : '')));
        it.appendChild(g); it.appendChild(el('b', null, money(Math.round(i.amount)))); it.appendChild(badge(done ? 'اتدفعت' : 'لسه', done ? 'ok' : 'warn'));
        it.appendChild(btn(done ? 'رجّعها لسه' : 'اتدفعت ✓', function () { return rpc('admin_set_cost_paid', { p_clinic: c.id, p_month: mk, p_kind: i.kind, p_amount: i.amount, p_paid: !done }); }, done ? 'soft' : 'btn', done ? 'رجعت لسه.' : 'اتسجّلت اتدفعت.'));
        p.appendChild(it);
      });
      var tt = el('div', 'item'); var gg = el('div', 'grow'); gg.appendChild(el('b', null, 'إجمالي مصاريف العيادة')); tt.appendChild(gg); tt.appendChild(el('b', null, money(Math.round(sum)))); p.appendChild(tt);
    });
    var sp = panel('أرقام الحساب', null, 'sparkles'); sp.style.marginTop = '16px'; box.appendChild(sp); var sb = el('div', 'panel-b'); sp.appendChild(sb);
    var S = (D.costs && D.costs.settings) || {}, inp = {};
    var F = [['fixed_monthly_egp', 'المصاريف الثابتة الشهرية كلها (ج)'], ['meta_msg_egp', 'تكلفة رسالة قالب ميتا (ج)'], ['ai_est_starter', 'تقدير توكنز الأساسية قبل ما يظهر الفعلي (ج)'], ['ai_est_pro', 'تقدير توكنز المتقدمة قبل ما يظهر الفعلي (ج)']];
    F.forEach(function (f) { var dd = el('div', 'field'), lb = el('label', null, f[1]), i = el('input'); i.type = 'number'; i.step = 'any'; i.dir = 'ltr'; i.value = S[f[0]]; inp[f[0]] = i; dd.appendChild(lb); dd.appendChild(i); sb.appendChild(dd); });
    var bsp = panel('الفروع', null, 'clinic'); bsp.style.marginTop = '16px'; box.appendChild(bsp); var bsb = el('div', 'panel-b'); bsp.appendChild(bsb);
    var bi = {}; [['branch_extra_egp', 'سعر كل فرع زيادة في الشهر (ج)'], ['starter_limit', 'فروع مشمولة في الأساسية'], ['pro_limit', 'فروع مشمولة في المتقدمة']].forEach(function (f) { var dd = el('div', 'field'), i = el('input'); i.type = 'number'; i.dir = 'ltr'; i.min = '0'; dd.appendChild(el('label', null, f[1])); dd.appendChild(i); bi[f[0]] = i; bsb.appendChild(dd); });
    bi.branch_extra_egp.value = S.branch_extra_egp != null ? S.branch_extra_egp : '';
    R.sb.from('plans').select('code,branch_limit').then(function (r) { (r.data || []).forEach(function (x) { if (x.code === 'starter') bi.starter_limit.value = x.branch_limit; if (x.code === 'pro') bi.pro_limit.value = x.branch_limit; }); });
    bsb.appendChild(btn('احفظ الفروع', function () { var o = {}; Object.keys(bi).forEach(function (k) { if (bi[k].value !== '') o[k] = Number(bi[k].value); }); return rpc('admin_branch_settings_set', { p: o }); }, 'btn', 'اتحفظت.'));
    var psp = panel('حدود المحادثات وتقدير ميتا', null, 'chart'); psp.style.marginTop = '16px'; box.appendChild(psp); var psb = el('div', 'panel-b'); psp.appendChild(psb);
    var pi = {}; [['starter_conv_limit', 'حد محادثات الأساسية (البوت بيقف عنده)'], ['pro_conv_limit', 'حد محادثات المتقدمة (بعده البوت يكمل والزيادة تتحاسب)'], ['overage_per_100_egp', 'سعر كل 100 محادثة زيادة في المتقدمة (ج)'], ['replies_per_conv', 'متوسط ردود البوت في المحادثة (لتقدير ميتا)']].forEach(function (f) { var dd = el('div', 'field'), i = el('input'); i.type = 'number'; i.step = 'any'; i.dir = 'ltr'; i.min = '0'; dd.appendChild(el('label', null, f[1])); dd.appendChild(i); pi[f[0]] = i; psb.appendChild(dd); });
    pi.replies_per_conv.value = S.replies_per_conv != null ? S.replies_per_conv : '';
    R.sb.from('plans').select('code,patient_limit,overage_per_100_egp').then(function (r) { (r.data || []).forEach(function (x) { if (x.code === 'starter') pi.starter_conv_limit.value = x.patient_limit; if (x.code === 'pro') { pi.pro_conv_limit.value = x.patient_limit; pi.overage_per_100_egp.value = x.overage_per_100_egp; } }); });
    psb.appendChild(btn('احفظ الحدود', function () { var o = {}; Object.keys(pi).forEach(function (k) { if (pi[k].value !== '') o[k] = Number(pi[k].value); }); return rpc('admin_plan_settings_set', { p: o }); }, 'btn', 'اتحفظت.'));
    sb.appendChild(btn('احفظ', function () { var o = {}; F.forEach(function (f) { o[f[0]] = Number(inp[f[0]].value); }); return rpc('admin_cost_settings_set', { p: o }); }, 'btn', 'اتحفظت.'));
  }

  function profitView(box, d) {
    var cl = d.clinics || [], t = billTotals(d), profit = t.collected - t.cost;
    var st = el('div', 'kpi-grid stagger'); box.appendChild(st);
    st.appendChild(kpiCard(money(Math.round(t.collected)), 'اتحصّل من العيادات', monthName(d.month), 'card'));
    st.appendChild(kpiCard(money(Math.round(t.cost)), 'مصاريف الشهر', 'توكنز وميتا وثابتة', 'chart'));
    st.appendChild(kpiCard(money(Math.round(profit)), 'ربحك', 'المحصّل ناقص المصاريف', 'sparkles', { alert: profit < 0 }));
    var p = panel('ربح كل عيادة', null, 'clinic'); p.style.marginTop = '16px'; box.appendChild(p);
    if (!cl.length) p.appendChild(empty('مفيش عيادات', 'clinic'));
    cl.forEach(function (c) {
      var cost = c.items.reduce(function (a, i) { return a + i.amount; }, 0), pr = c.collected - cost;
      var it = el('div', 'item'); it.style.flexWrap = 'wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, c.name));
      g.appendChild(el('div', 't2', 'دفعت: ' + money(Math.round(c.collected))));
      g.appendChild(el('div', 't2', 'مصاريفها: ' + money(Math.round(cost))));
      it.appendChild(g); var r = el('div'); r.style.textAlign = 'end'; r.appendChild(badge((pr >= 0 ? 'ربح ' : 'خسارة ') + money(Math.abs(Math.round(pr))), pr >= 0 ? 'ok' : 'bad')); it.appendChild(r);
      it.addEventListener('click', function () { location.hash = '#/clinics/' + c.id; }); p.appendChild(it);
    });
    var f = D.fin || { months: [] }, ms = f.months || [];
    if (ms.length) { var bp = panel('المحصّل آخر 12 شهر', null, 'chart'); bp.style.marginTop = '16px'; box.appendChild(bp); var mx = Math.max.apply(null, ms.map(function (m) { return m.revenue; }).concat([1])), gr = el('div', 'bars'); bp.appendChild(gr); ms.forEach(function (m) { var r = el('div', 'bar-row'); r.appendChild(el('span', null, m.m)); var tr = el('div', 'tr'), i = el('i'); i.style.width = Math.round(m.revenue / mx * 100) + '%'; tr.appendChild(i); r.appendChild(tr); r.appendChild(el('b', null, money(m.revenue))); gr.appendChild(r); }); }
  }


  (async function () {
    var s = await sb.auth.getSession();
    if (s.data && s.data.session) start(); else showLogin();
  })();
})();
