(function () {
  'use strict';
  try { var rm = /[?&]ref=([A-Za-z0-9]{4,10})/.exec(location.search); if (rm) localStorage.setItem('radd_ref', rm[1].toUpperCase()); } catch (e) {}
  var cfg = window.RADD_CONFIG;
  var sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);
  var TZ = 'Africa/Cairo';
  var R = window.R = {
    sb: sb, cfg: cfg, TZ: TZ, views: {}, live: ['today', 'chats', 'appts', 'patients'],
    tr: function (s) { return s; },
    loc: 'ar-EG',
    state: { clinicId: null, clinic: null, doctors: [], services: [], convs: [], appts: [], plans: [], usage: null, liveAt: 0 }
  };

  R.$ = function (id) { return document.getElementById(id); };
  R.el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  R.clear = function (n) { while (n.firstChild) n.removeChild(n.firstChild); return n; };

  var ICONS = {
    home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    chat: 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z',
    cal: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
    clinic: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M2 21h20M8 8h3M8 12h3M8 16h3',
    card: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 10h20',
    check: 'M5 12l5 5L20 7',
    checkCircle: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
    out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
    back: 'M9 6l6 6-6 6',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
    doctor: 'M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4M20 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
    plus: 'M12 5v14M5 12h14',
    trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
    edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
    copy: 'M9 9h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
    refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    eyeOff: 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22',
    sparkles: 'M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3zM5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9L5 17z',
    alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    x: 'M18 6L6 18M6 6l12 12',
    phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    mapPin: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z'
  };
  R.icon = function (name) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[name] || ''); s.appendChild(p);
    return s;
  };
  R.logo = function (label) {
    var w = R.el('span', 'logo');
    w.appendChild(R.el('span', 'logo-mark', 'رد'));
    w.appendChild(R.el('span', null, label || 'رَدّ'));
    return w;
  };

  var toastTimer;
  R.toast = function (text) {
    var t = R.$('toast');
    if (!t) { t = R.el('div', 'toast'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    R.clear(t);
    t.appendChild(R.icon('checkCircle'));
    t.appendChild(R.el('span', null, text));
    t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  };

  var activeModal = null;
  R.closeModal = function () {
    if (!activeModal) return;
    activeModal.remove();
    activeModal = null;
  };
  R.modal = function (title, bodyNode, footerNodes) {
    R.closeModal();
    var bd = R.el('div', 'modal-backdrop');
    var md = R.el('div', 'modal');
    md.setAttribute('role', 'dialog'); md.setAttribute('aria-modal', 'true');
    var hd = R.el('div', 'modal-h');
    hd.appendChild(R.el('h2', null, title));
    var cl = R.el('button', 'icon-btn'); cl.type = 'button'; cl.setAttribute('aria-label', 'إغلاق');
    cl.appendChild(R.icon('x')); cl.addEventListener('click', R.closeModal);
    hd.appendChild(cl); md.appendChild(hd);
    var body = R.el('div', 'modal-b');
    if (bodyNode) body.appendChild(bodyNode);
    md.appendChild(body);
    if (footerNodes && footerNodes.length) {
      var ft = R.el('div', 'modal-f');
      footerNodes.forEach(function (n) { ft.appendChild(n); });
      md.appendChild(ft);
    }
    bd.appendChild(md);
    bd.addEventListener('click', function (e) { if (e.target === bd) R.closeModal(); });
    document.body.appendChild(bd);
    activeModal = bd;
    cl.focus();
    return bd;
  };

  R.err = function (e) {
    var m = (e && e.message) || '';
    if (/Invalid login/i.test(m)) return 'الإيميل أو كلمة السر غلط.';
    if (/already registered|already been registered/i.test(m)) return 'الإيميل ده مسجل قبل كده. جرب تدخل.';
    if (/rate limit|too many/i.test(m)) return 'محاولات كتير. استنى شوية وجرب تاني.';
    if (/Password should|weak/i.test(m)) return 'كلمة السر ضعيفة. استخدم 8 حروف على الأقل.';
    if (/Email not confirmed/i.test(m)) return 'لازم تأكد الإيميل الأول. شوف الرسالة اللي وصلتك.';
    if (/same password/i.test(m)) return 'اختار كلمة سر مختلفة عن القديمة.';
    if (/fetch|network|Failed/i.test(m)) return 'مفيش اتصال بالإنترنت. جرب تاني.';
    if (/[\u0600-\u06FF]/.test(m) && m.length < 120) return m;
    return 'حصلت مشكلة. جرب تاني.';
  };
  R.setMsg = function (node, text, kind) { node.textContent = text || ''; node.className = 'msg' + (kind ? ' ' + kind : ''); };

  // ---------- dates (Cairo) ----------
  R.dayKey = function (d) { return new Date(d).toLocaleDateString('sv-SE', { timeZone: TZ }); };
  R.timeLabel = function (iso) { return new Date(iso).toLocaleTimeString(R.loc, { timeZone: TZ, hour: 'numeric', minute: '2-digit' }); };
  R.hm = function (iso) { return new Date(iso).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }); };
  R.dayLabel = function (key) {
    var today = R.dayKey(Date.now()), tom = R.dayKey(Date.now() + 864e5);
    if (key === today) return R.tr('النهارده');
    if (key === tom) return R.tr('بكرة');
    return new Date(key + 'T12:00:00Z').toLocaleDateString(R.loc, { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
  };
  R.dateLong = function (d) { return new Date(d).toLocaleDateString(R.loc, { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }); };
  R.ago = function (iso) {
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'دلوقتي';
    if (m < 60) return 'من ' + m + ' د';
    var h = Math.round(m / 60);
    if (h < 24) return 'من ' + h + ' س';
    return 'من ' + Math.round(h / 24) + ' يوم';
  };
  R.initial = function (name) { var s = String(name || '').trim(); return s ? s.charAt(0) : '؟'; };
  R.who = function (c) { return c.patient_name || ('+' + c.phone); };

  // ---------- data ----------
  R.loadClinic = async function () {
    var st = R.state;
    var m = await sb.from('clinic_members').select('clinic_id,role,branch_id').limit(1);
    if (m.error) throw m.error;
    if (!m.data.length) return false;
    var id = m.data[0].clinic_id; st.clinicId = id; st.role = m.data[0].role; st.myBranch = m.data[0].branch_id || null;
    var res = await Promise.all([
      sb.from('clinics').select('*').eq('id', id).single(),
      sb.from('doctors').select('*').eq('clinic_id', id).order('id'),
      sb.from('services').select('*').eq('clinic_id', id).order('id'),
      sb.from('branches').select('*').eq('clinic_id', id).order('is_main', { ascending: false }).order('created_at')
    ]);
    res.forEach(function (r) { if (r.error) throw r.error; });
    st.clinic = res[0].data; st.doctors = res[1].data; st.services = res[2].data;
    st.branches = res[3].data || [];
    st.docBr = {};
    if (st.doctors.length) {
      var db = await sb.from('doctor_branches').select('doctor_id,branch_id,days').in('doctor_id', st.doctors.map(function (d) { return d.id; }));
      if (!db.error) (db.data || []).forEach(function (r) { (st.docBr[r.doctor_id] = st.docBr[r.doctor_id] || []).push(r.branch_id); });
    }
    if (st.myBranch) st.branchSel = st.myBranch;
    else { var sv = null; try { sv = localStorage.getItem('radd_br_' + id); } catch (e) {} st.branchSel = (sv && st.branches.some(function (b) { return b.id === sv; })) ? sv : 'all'; }
    return st.doctors.length > 0 && st.services.length > 0;
  };

  R.loadLive = async function () {
    var st = R.state, id = st.clinicId; if (!id) return;
    var since = new Date(Date.now() - 36 * 3600e3).toISOString();
    var res = await Promise.all([
      sb.from('conversations').select('branch_id,phone,patient_name,last_text,last_message_at,needs_attention,human_takeover,history').eq('clinic_id', id).order('last_message_at', { ascending: false }).limit(150),
      sb.from('appointments').select('id,branch_id,patient_phone,patient_name,service,doctor,starts_at,status').eq('clinic_id', id).gte('starts_at', since).order('starts_at', { ascending: true }).limit(400)
    ]);
    if (res[0].error) throw res[0].error;
    if (res[1].error) throw res[1].error;
    st.allConvs = res[0].data; st.allAppts = res[1].data; st.liveAt = Date.now();
    R.applyBranch();
  };
  // ---------- branches ----------
  R.activeBranches = function () { return (R.state.branches || []).filter(function (b) { return b.active; }); };
  R.multiBranch = function () { return R.activeBranches().length > 1; };
  R.branchName = function (id) { var b = (R.state.branches || []).filter(function (x) { return x.id === id; })[0]; return b ? b.name : ''; };
  R.mainBranch = function () { return (R.state.branches || []).filter(function (b) { return b.is_main; })[0] || (R.state.branches || [])[0]; };
  R.curBranch = function () { var st = R.state; return st.branchSel && st.branchSel !== 'all' ? st.branchSel : null; };
  // clinic row with the selected branch's own hours/address layered over it (null fields inherit)
  R.effClinic = function (bid) {
    var c = R.state.clinic || {}, id = bid || R.curBranch(); if (!id) return c;
    var b = (R.state.branches || []).filter(function (x) { return x.id === id; })[0]; if (!b) return c;
    var o = Object.assign({}, c);
    ['address', 'maps_link', 'open_days', 'open_time', 'close_time', 'slot_minutes'].forEach(function (k) { if (b[k] != null && b[k] !== '') o[k] = b[k]; });
    if (b.phone) o.clinic_phone = b.phone;
    return o;
  };
  R.applyBranch = function () {
    var st = R.state, b = R.curBranch();
    st.convs = b ? (st.allConvs || []).filter(function (c) { return c.branch_id === b; }) : (st.allConvs || []);
    st.appts = b ? (st.allAppts || []).filter(function (a) { return a.branch_id === b; }) : (st.allAppts || []);
    R.updateBadges();
  };
  R.setBranch = function (v) {
    var st = R.state; if (st.myBranch) return; st.branchSel = v || 'all';
    try { localStorage.setItem('radd_br_' + st.clinicId, st.branchSel); } catch (e) {}
    R.applyBranch(); R.paintBranchSwitch(); R.rerender();
  };
  // doctors who work at branch b (no doctor_branches rows = all branches)
  R.doctorsAt = function (b) {
    var st = R.state; if (!b) return st.doctors;
    var map = st.docBr || {};
    return st.doctors.filter(function (d) { var l = map[d.id]; return !l || !l.length || l.indexOf(b) > -1; });
  };
  R.servicesAt = function (b) { return R.state.services.filter(function (s) { return !b || !s.branch_ids || !s.branch_ids.length || s.branch_ids.indexOf(b) > -1; }); };
  R.branchBadge = function (id) {
    if (!R.multiBranch() || !id || R.curBranch()) return null;
    var n = R.branchName(id); return n ? R.el('span', 'br-badge', n) : null;
  };
  R.paintBranchSwitch = function () {
    document.querySelectorAll('[data-brsw]').forEach(function (box) {
      R.clear(box);
      var st = R.state, list = R.activeBranches();
      if (list.length < 2) { box.hidden = true; return; }
      box.hidden = false;
      if (st.myBranch) { box.appendChild(R.icon('clinic')); box.appendChild(R.el('span', null, R.branchName(st.myBranch))); return; }
      var sel = R.el('select'); sel.setAttribute('aria-label', 'الفرع');
      var o = R.el('option', null, 'كل الفروع'); o.value = 'all'; sel.appendChild(o);
      list.forEach(function (b) { var op = R.el('option', null, b.name); op.value = b.id; sel.appendChild(op); });
      sel.value = st.branchSel || 'all';
      sel.addEventListener('change', function () { R.setBranch(sel.value); });
      box.appendChild(sel);
    });
  };

  R.loadPlans = async function () {
    if (R.state.plans.length) return R.state.plans;
    var r = await sb.from('plans').select('*').order('sort');
    if (r.error) throw r.error;
    R.state.plans = r.data; return r.data;
  };
  R.loadUsage = async function () {
    var r = await sb.rpc('clinic_usage', { p_clinic: R.state.clinicId });
    if (r.error) throw r.error;
    R.state.usage = r.data; return r.data;
  };
  R.attnCount = function () { return R.state.convs.filter(function (c) { return c.needs_attention; }).length; };

  // ---------- shell + router ----------
  function navOk(n) { return !(R.state.role === 'staff' && (n[0] === 'billing' || n[0] === 'clinic')); }
  var NAV = [['today', 'اليوم', 'home'], ['chats', 'المحادثات', 'chat'], ['appts', 'الحجوزات', 'cal'], ['patients', 'المرضى', 'users'], ['clinic', 'العيادة', 'clinic']];
  var NAV_SIDE_EXTRA = [['billing', 'الاشتراك', 'card'], ['stats', 'التقارير', 'chart'], ['settings', 'الإعدادات', 'gear']];
  R.buildShell = function () {
    var root = R.clear(R.$('root'));
    var shell = R.el('div', 'shell'); root.appendChild(shell);

    var side = R.el('aside', 'side'); shell.appendChild(side);
    var sbBrand = R.el('div', 'side-brand');
    sbBrand.appendChild(R.logo('رَدّ'));
    side.appendChild(sbBrand);

    var nav = R.el('nav'); nav.setAttribute('aria-label', 'القائمة الرئيسية'); side.appendChild(nav);
    NAV.concat(NAV_SIDE_EXTRA).filter(navOk).forEach(function (n) {
      var a = R.el('a'); a.href = '#/' + n[0]; a.dataset.r = n[0];
      a.appendChild(R.icon(n[2])); a.appendChild(R.el('span', null, n[1]));
      if (n[0] === 'chats') { var p = R.el('span', 'pip'); p.hidden = true; p.dataset.pip = '1'; a.appendChild(p); }
      nav.appendChild(a);
    });

    var brS = R.el('div', 'br-switch'); brS.dataset.brsw = '1'; brS.hidden = true; side.appendChild(brS);
    var liveBox = R.el('div', 'side-live'); liveBox.id = 'side-live';
    side.appendChild(liveBox);

    var foot = R.el('div', 'foot'); side.appendChild(foot);
    foot.appendChild(R.acctButton('acct'));

    var col = R.el('div', 'col'); shell.appendChild(col);
    var top = R.el('header', 'topbar'); col.appendChild(top);
    top.appendChild(R.logo('رَدّ'));
    var tt = R.el('span', 'title'); tt.id = 'top-title'; top.appendChild(tt);
    var brT = R.el('div', 'br-switch top'); brT.dataset.brsw = '1'; brT.hidden = true; top.appendChild(brT);
    top.appendChild(R.acctButton('acct-top'));
    var sb2 = R.el('div', 'subbar'); sb2.id = 'subbar'; sb2.hidden = true; col.appendChild(sb2);
    var main = R.el('main', 'main'); main.id = 'view'; col.appendChild(main);

    var tab = R.el('nav', 'tabbar'); tab.setAttribute('aria-label', 'التنقل'); shell.appendChild(tab);
    NAV.filter(navOk).forEach(function (n) {
      var a = R.el('a'); a.href = '#/' + n[0]; a.dataset.r = n[0];
      a.appendChild(R.icon(n[2])); a.appendChild(R.el('span', null, n[1]));
      if (n[0] === 'chats') { var p = R.el('span', 'pip'); p.hidden = true; p.dataset.pip = '1'; a.appendChild(p); }
      tab.appendChild(a);
    });
    R.updateBadges(); R.updateStatus(); R.paintBranchSwitch();
  };
  R.updateBadges = function () {
    var n = R.attnCount();
    document.querySelectorAll('[data-pip]').forEach(function (p) { p.textContent = n; p.hidden = !n; });
  };
  R.statusText = function () {
    var c = R.state.clinic || {};
    return c.status === 'limit' ? 'وصلت الحد' : c.status === 'pending' ? 'بانتظار الاشتراك' : c.status === 'trial' ? 'تجربة' : c.status === 'active' ? 'اشتراك شغال' : c.status === 'past_due' ? 'الاشتراك منتهي' : 'موقوف';
  };
  R.updateStatus = function () {
    document.querySelectorAll('[data-status]').forEach(function (s) { s.textContent = R.statusText(); });
    var liveBox = R.$('side-live'), c = R.state.clinic;
    if (liveBox && c) {
      R.clear(liveBox);
      var botOn = !!c.wa_phone_id && (c.status === 'active' || c.status === 'trial');
      var dot = R.el('span', 'dot' + (botOn ? ' pulse' : ''));
      dot.style.background = botOn ? '#5fd39a' : '#f0b44c';
      liveBox.appendChild(dot);
      liveBox.appendChild(R.el('span', null, botOn ? 'البوت متصل ويردّ الآن' : (!c.wa_phone_id ? 'واتساب غير مربوط' : R.statusText())));
    }
    var bar = R.$('subbar'); if (!bar || !c) return;
    if (c.status === 'active' && !R.state.usage && !R._ul) { R._ul = 1; Promise.all([R.loadPlans(), R.loadUsage()]).then(function () { R.updateStatus(); }, function () {}); }
    var end = c.status === 'trial' ? c.trial_ends_at : c.paid_until, d = end ? Math.ceil((new Date(end) - Date.now()) / 864e5) : null, msg = null;
    var us = R.state.usage, pl = (R.state.plans || []).filter(function (p) { return p.code === c.plan; })[0];
    if (c.status === 'limit') msg = 'وصلت لحد المحادثات في اشتراكك والبوت متوقف. جدد عشان يرجع يرد.';
    else if (c.status === 'active' && us && us.limit && !us.hard && us.over > 0) msg = 'عديت حد المحادثات المشمول (' + us.limit + ') بـ ' + us.over + ' محادثة. البوت شغال، والزيادة ' + us.over_amount + ' ج (' + us.overage_price + ' ج لكل 100 محادثة).';
    else if (c.status === 'active' && us && pl && pl.patient_limit && us.patients_month >= pl.patient_limit * 0.8) msg = 'استخدمت ' + us.patients_month + ' من ' + pl.patient_limit + ' محادثة. ' + (pl.hard_limit === false ? 'بعد الحد البوت بيكمل، وكل 100 محادثة زيادة ' + (pl.overage_per_100_egp || 0) + ' ج.' : 'لما توصل للحد البوت هيقف لحد التجديد.');
    else if (c.status === 'pending') msg = 'فعّل اشتراكك عشان البوت يبدأ يرد على المرضى.';
    else if (c.status === 'past_due') msg = 'اشتراكك منتهي والبوت متوقف. جدد عشان يرجع يرد.';
    else if (d !== null && c.status === 'active' && d <= 7) msg = 'اشتراكك بينتهي ' + (d <= 0 ? 'النهاردة' : d === 1 ? 'بكرة' : 'بعد ' + d + ' أيام') + '.';
    else if (d !== null && c.status === 'trial' && d <= 3) msg = 'التجربة المجانية بتخلص ' + (d <= 0 ? 'النهاردة' : d === 1 ? 'بكرة' : 'بعد ' + d + ' أيام') + '.';
    R.clear(bar); bar.hidden = !msg || location.hash.indexOf('#/billing') === 0 || R.state.role === 'staff'; if (!msg || bar.hidden) return;
    var txt = R.el('div', 'subbar-txt');
    txt.appendChild(R.icon('alert'));
    txt.appendChild(R.el('span', null, msg));
    bar.appendChild(txt);
    var a = R.el('a', 'btn sm', c.status === 'pending' ? 'اشترك دلوقتي' : 'جدد الاشتراك'); a.href = '#/billing'; bar.appendChild(a);
  };
  window.addEventListener('hashchange', function () { if (R.state.clinic) R.updateStatus(); });
  var openMenu = null;
  R.closeMenu = function () { if (openMenu) { openMenu.btn.setAttribute('aria-expanded', 'false'); openMenu.el.remove(); openMenu = null; } };
  R.acctButton = function (cls, cfg) {
    var c = R.state.clinic || {};
    var defItems = R.state.role === 'staff'
      ? [['#/patients', 'المرضى', 'users'], ['#/stats', 'التقارير', 'chart'], ['#/settings', 'الإعدادات', 'gear']]
      : [['#/patients', 'المرضى', 'users'], ['#/billing', 'الاشتراك', 'card'], ['#/stats', 'التقارير', 'chart'], ['#/settings', 'الإعدادات', 'gear']];
    cfg = cfg || { name: c.name, status: true, items: defItems };
    var b = R.el('button', cls); b.type = 'button'; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'القائمة');
    b.appendChild(R.el('span', 'avatar', R.initial(cfg.name)));
    if (cls === 'acct') { var t = R.el('span', 'acct-t'); t.appendChild(R.el('b', null, cfg.name || '')); var s = R.el('small', null, cfg.status ? R.statusText() : cfg.sub); if (cfg.status) s.dataset.status = '1'; t.appendChild(s); b.appendChild(t); }
    b.addEventListener('click', function (e) {
      e.stopPropagation(); var same = openMenu && openMenu.btn === b; R.closeMenu(); if (same) return;
      var m = R.el('div', 'menu'); m.setAttribute('role', 'menu');
      var hd = R.el('div', 'hd'); hd.appendChild(R.el('b', null, cfg.name || '')); var s2 = R.el('small', null, cfg.status ? R.statusText() : cfg.sub); if (cfg.status) s2.dataset.status = '1'; hd.appendChild(s2); m.appendChild(hd);
      cfg.items.forEach(function (x) {
        var a = R.el('a'); a.href = x[0]; a.setAttribute('role', 'menuitem'); a.appendChild(R.icon(x[2])); a.appendChild(R.el('span', null, x[1])); a.addEventListener('click', R.closeMenu); m.appendChild(a);
      });
      var lo = R.el('button', 'danger'); lo.type = 'button'; lo.setAttribute('role', 'menuitem'); lo.appendChild(R.icon('out')); lo.appendChild(R.el('span', null, 'خروج')); lo.addEventListener('click', R.logout); m.appendChild(lo);
      document.body.appendChild(m);
      var r = b.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      var left = cls === 'acct' ? r.left : r.right - w; left = Math.max(8, Math.min(left, vw - w - 8));
      var top = cls === 'acct' ? r.top - h - 8 : r.bottom + 8; top = Math.max(8, Math.min(top, vh - h - 8));
      m.style.left = left + 'px'; m.style.top = top + 'px';
      b.setAttribute('aria-expanded', 'true'); openMenu = { el: m, btn: b }; var f = m.querySelector('a'); if (f) f.focus();
    });
    return b;
  };
  document.addEventListener('click', function (e) { if (openMenu && !openMenu.el.contains(e.target)) R.closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { R.closeMenu(); R.closeModal(); } });
  window.addEventListener('hashchange', function () { R.closeMenu(); R.closeModal(); });

  R.route = function () {
    var h = (location.hash || '#/today').replace(/^#\//, '').split('/');
    var name = R.views[h[0]] ? h[0] : 'today';
    R.cur = { name: name, param: h[1] ? decodeURIComponent(h[1]) : null };
    document.querySelectorAll('[data-r]').forEach(function (a) { if (a.dataset.r === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (R.state.role === 'staff' && (name === 'billing' || name === 'clinic')) { location.hash = '#/today'; return; }
    var v = R.views[name];
    R.$('top-title').textContent = v.title;
    document.title = R.tr(v.title + ' — رَدّ');
    var box = R.clear(R.$('view'));
    box.classList.remove('anim-in');
    void box.offsetWidth;
    box.classList.add('anim-in');
    v.render(box, R.cur.param);
    window.scrollTo(0, 0);
  };
  R.rerender = function () {
    if (!R.cur || R.live.indexOf(R.cur.name) === -1 || !R.$('view')) return;
    var ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) && R.$('view').contains(ae) && ae.type !== 'radio') return;
    var y = window.scrollY;
    var box = R.$('view'); var sc = box.querySelector('.scroll'); var sy = sc ? sc.scrollTop : 0;
    R.clear(box); R.views[R.cur.name].render(box, R.cur.param);
    var sc2 = box.querySelector('.scroll'); if (sc2) sc2.scrollTop = sy;
    window.scrollTo(0, y);
  };
  R.refresh = async function (quiet) {
    try { await R.loadLive(); R.rerender(); } catch (e) { if (!quiet) R.toast('مقدرناش نحدّث البيانات.'); }
  };
  var timer;
  R.startPolling = function () {
    if (timer) return;
    timer = setInterval(function () { if (!document.hidden && R.$('view')) R.refresh(true); }, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && R.$('view') && Date.now() - R.state.liveAt > 8000) R.refresh(true); });
  };
  R.stopPolling = function () { clearInterval(timer); timer = null; };

  R.logout = async function () { await sb.auth.signOut(); location.hash = ''; location.reload(); };

  R.update = async function (table, match, patch) {
    var q = sb.from(table).update(patch);
    Object.keys(match).forEach(function (k) { q = q.eq(k, match[k]); });
    var r = await q; if (r.error) throw r.error;
  };

  R.startApp = async function () {
    R.buildShell();
    window.removeEventListener('hashchange', R.route); window.addEventListener('hashchange', R.route);
    try { await R.loadLive(); } catch (e) {}
    R.route(); R.startPolling();
  };
})();
