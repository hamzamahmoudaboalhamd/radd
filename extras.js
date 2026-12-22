// Radd extras: manual booking, reschedule, chat media, web push, auto follow-up setting.
(function () {
  'use strict';
  var R = window.R, el = R.el; R.x = R.x || {};
  var TZ = 'Africa/Cairo';

  // ---- helpers ----
  function cairoISO(dateStr, timeStr) {
    var g = new Date(dateStr + 'T' + timeStr + ':00Z');
    var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(g).forEach(function (x) { p[x.type] = x.value; });
    var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
    return new Date(g.getTime() - (asUTC - g.getTime())).toISOString();
  }
  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (/^01\d{9}$/.test(d)) d = '2' + d; else if (/^1\d{9}$/.test(d)) d = '20' + d;
    return d;
  }
  function field(label, input, hint) {
    var f = el('div', 'field'); f.appendChild(el('label', null, label)); f.appendChild(input);
    if (hint) f.appendChild(el('div', 'hint', hint)); return f;
  }
  function select(opts, val) {
    var s = el('select'); opts.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (o[0] === val) op.selected = true; s.appendChild(op); }); return s;
  }
  function nextSlot() {
    var n = new Date(Date.now() + 36e5); var hm = n.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
    var m = +hm.slice(3); var mm = m < 30 ? '30' : '00'; var h = +hm.slice(0, 2) + (m < 30 ? 0 : 1);
    return String(h % 24).padStart(2, '0') + ':' + mm;
  }
  function dayOK(st, docName, dateStr) {
    // soft hint only; server is the authority
    return true;
  }

  // ---- manual booking ----
  R.x.openBook = function (pre) {
    pre = pre || {}; var st = R.state;
    var body = el('div', 'stack');
    var nm = el('input'); nm.placeholder = 'اسم المريض'; nm.value = pre.name || ''; nm.maxLength = 60;
    var ph = el('input'); ph.type = 'tel'; ph.dir = 'ltr'; ph.placeholder = '01xxxxxxxxx'; ph.value = pre.phone || '';
    var multi = R.multiBranch(), brs = R.activeBranches();
    var br = select(brs.map(function (b) { return [b.id, b.name]; }), st.myBranch || pre.branch || R.curBranch() || (R.mainBranch() || {}).id);
    if (st.myBranch) br.disabled = true;
    var svc = select([['', '']], ''), doc = select([['', '']], '');
    function fill(sel, rows, keep) { R.clear(sel); rows.forEach(function (r) { var o = el('option', null, r[1]); o.value = r[0]; sel.appendChild(o); }); if (keep && rows.some(function (r) { return r[0] === keep; })) sel.value = keep; }
    function refill() {
      var b = multi ? br.value : null;
      fill(svc, [['', 'من غير خدمة محددة']].concat(R.servicesAt(b).filter(function (s) { return s.active !== false; }).map(function (s) { return [s.name, s.name + (s.duration_min ? ' (' + s.duration_min + ' د)' : '')]; })), svc.value);
      var dl = R.doctorsAt(b).filter(function (d) { return d.active !== false; });
      fill(doc, dl.map(function (d) { return [d.name, d.name]; }), doc.value);
    }
    br.addEventListener('change', refill); refill();
    var dt = el('input'); dt.type = 'date'; dt.value = pre.date || R.dayKey(Date.now()); dt.min = R.dayKey(Date.now());
    var tm = el('input'); tm.type = 'time'; tm.value = nextSlot(); tm.step = 300;
    var nt = el('input'); nt.placeholder = 'ملاحظة (اختياري)'; nt.maxLength = 200;
    body.appendChild(field('اسم المريض', nm)); body.appendChild(field('رقم الموبايل', ph, 'نفس الرقم اللي بيكلم بيه على واتساب.'));
    if (multi) body.appendChild(field('الفرع', br));
    body.appendChild(field('الخدمة', svc)); body.appendChild(field('الدكتور', doc));
    var r2 = el('div', 'row2'); r2.appendChild(field('اليوم', dt)); r2.appendChild(field('الساعة', tm)); body.appendChild(r2);
    body.appendChild(field('ملاحظة', nt));
    var msg = el('div', 'msg'); body.appendChild(msg);
    var sv = el('button', 'btn', 'احجز'); sv.type = 'button';
    sv.addEventListener('click', async function () {
      if (!dt.value || !tm.value) { R.setMsg(msg, 'اختار اليوم والساعة.', 'err'); return; }
      sv.disabled = true; R.setMsg(msg, '');
      var r = await R.sb.rpc('book_appointment', { p_clinic: st.clinicId, p_phone: normPhone(ph.value), p_name: nm.value, p_service: svc.value, p_doctor: doc.value, p_starts: cairoISO(dt.value, tm.value), p_notes: nt.value, p_branch: multi ? br.value : null });
      if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); sv.disabled = false; return; }
      R.closeModal(); R.toast('اتحجز الميعاد.'); try { await R.loadLive(); } catch (e) {} R.rerender();
    });
    R.modal('حجز جديد', body, [sv]);
  };

  // ---- reschedule ----
  R.x.openResched = function (a) {
    var st = R.state, body = el('div', 'stack');
    body.appendChild(el('p', 'muted', 'المريض: ' + (a.patient_name || ('+' + a.patient_phone)) + ' · دلوقتي: ' + R.dayLabel(R.dayKey(a.starts_at)) + ' ' + R.timeLabel(a.starts_at)));
    var multi = R.multiBranch(), brs = R.activeBranches();
    var br = select(brs.map(function (b) { return [b.id, b.name]; }), a.branch_id || (R.mainBranch() || {}).id);
    if (st.myBranch) br.disabled = true;
    var doc = select([['', '']], a.doctor);
    function refillD() {
      var dl = R.doctorsAt(multi ? br.value : null).filter(function (d) { return d.active !== false; });
      R.clear(doc); dl.forEach(function (d) { var o = el('option', null, d.name); o.value = d.name; doc.appendChild(o); });
      if (dl.some(function (d) { return d.name === a.doctor; })) doc.value = a.doctor;
    }
    br.addEventListener('change', refillD); refillD();
    var dt = el('input'); dt.type = 'date'; dt.value = R.dayKey(a.starts_at); dt.min = R.dayKey(Date.now());
    var tm = el('input'); tm.type = 'time'; tm.step = 300; tm.value = R.hm(a.starts_at);
    if (multi) body.appendChild(field('الفرع', br));
    body.appendChild(field('الدكتور', doc));
    var r2 = el('div', 'row2'); r2.appendChild(field('اليوم', dt)); r2.appendChild(field('الساعة', tm)); body.appendChild(r2);
    body.appendChild(el('p', 'hint', 'بعد التغيير، ابعت للمريض الميعاد الجديد من زرار واتساب.'));
    var msg = el('div', 'msg'); body.appendChild(msg);
    var sv = el('button', 'btn', 'غيّر الميعاد'); sv.type = 'button';
    sv.addEventListener('click', async function () {
      sv.disabled = true; R.setMsg(msg, '');
      var r = await R.sb.rpc('reschedule_appointment', { p_id: a.id, p_starts: cairoISO(dt.value, tm.value), p_doctor: doc.value, p_branch: multi ? br.value : null });
      if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); sv.disabled = false; return; }
      R.closeModal(); R.toast('اتغيّر الميعاد.'); try { await R.loadLive(); } catch (e) {} R.rerender();
    });
    R.modal('تغيير الميعاد', body, [sv]);
  };

  // ---- chat media ----
  var mediaCache = {};
  R.x.mediaNode = function (id) {
    var box = el('div', 'media-box'); box.textContent = 'جاري تحميل المرفق…';
    (async function () {
      try {
        var row = mediaCache[id]; if (!row) { var r = await R.sb.from('chat_media').select('*').eq('id', id).single(); if (r.error) throw r.error; row = mediaCache[id] = r.data; }
        var d = await R.sb.storage.from('chat-media').download(row.path); if (d.error) throw d.error;
        var url = URL.createObjectURL(d.data); box.textContent = '';
        if (row.kind === 'image') { var im = el('img'); im.src = url; im.alt = row.filename || 'صورة'; im.className = 'media-img'; im.addEventListener('click', function () { window.open(url, '_blank', 'noopener'); }); box.appendChild(im); }
        else if (row.kind === 'audio') { var au = el('audio'); au.controls = true; au.src = url; box.appendChild(au); }
        else if (row.kind === 'video') { var vi = el('video'); vi.controls = true; vi.src = url; vi.className = 'media-img'; box.appendChild(vi); }
        else { var a = el('a', 'btn soft sm', 'فتح ' + (row.filename || 'الملف')); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.download = row.filename || 'file'; box.appendChild(a); }
        if (row.caption) box.appendChild(el('div', 'media-cap', row.caption));
      } catch (e) { box.textContent = 'المرفق مش متاح.'; }
    })();
    return box;
  };
  var KIND = function (m) { return /^image\//.test(m) ? 'image' : /^audio\//.test(m) ? 'audio' : /^video\//.test(m) ? 'video' : 'document'; };
  // returns outbox id (after inserting media row + outbox row)
  R.x.sendMedia = async function (phone, file, caption) {
    var st = R.state, MAX = 10 * 1024 * 1024;
    if (file.size > MAX) throw new Error('الملف أكبر من 10 ميجا.');
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) throw new Error('نوع الملف مش مدعوم. ابعت صورة أو PDF.');
    var ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
    var path = st.clinicId + '/' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    var up = await R.sb.storage.from('chat-media').upload(path, file, { contentType: file.type, upsert: false }); if (up.error) throw up.error;
    var m = await R.sb.from('chat_media').insert({ clinic_id: st.clinicId, phone: phone, direction: 'out', kind: KIND(file.type), mime: file.type, path: path, filename: file.name, caption: caption || null }).select('id').single(); if (m.error) throw m.error;
    var o = await R.sb.from('outbox').insert({ clinic_id: st.clinicId, phone: phone, body: caption || '', media_id: m.data.id, kind: 'media' }).select('id').single(); if (o.error) throw o.error;
    return o.data.id;
  };

  // ---- web push ----
  var FN = (window.RADD_CONFIG.SUPABASE_URL || '') + '/functions/v1/send-push';
  function b64(u) { var p = '='.repeat((4 - u.length % 4) % 4), s = (u + p).replace(/-/g, '+').replace(/_/g, '/'), r = atob(s), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  R.x.pushSupported = function () { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; };
  R.x.pushState = async function () {
    if (!R.x.pushSupported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    try { var reg = await navigator.serviceWorker.ready; var s = await reg.pushManager.getSubscription(); return s ? 'on' : 'off'; } catch (e) { return 'off'; }
  };
  R.x.pushEnable = async function () {
    var perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('denied');
    var k = await (await fetch(FN)).json(); var reg = await navigator.serviceWorker.ready;
    var sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.publicKey) });
    var j = sub.toJSON();
    var r = await R.sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, clinic_id: R.state.clinicId, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
    if (r.error) throw r.error;
  };
  R.x.pushDisable = async function () {
    var reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription();
    if (s) { await R.sb.from('push_subscriptions').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }
  };
  R.x.pushPanel = function (panel) {
    var p = panel('الإشعارات', null, 'bell'), b = el('div', 'panel-b stack'); p.appendChild(b);
    b.appendChild(el('p', 'hint', 'يجيلك إشعار على الموبايل لما مريض محتاج رد، أو يتحجز ميعاد، أو في متابعات مستحقة.'));
    var msg = el('div', 'msg'), btn = el('button', 'btn sm', '…'); btn.type = 'button'; b.appendChild(btn); b.appendChild(msg);
    async function paint() {
      var s = await R.x.pushState(); btn.disabled = false; btn.className = 'btn sm';
      if (s === 'unsupported') { btn.style.display = 'none'; msg.textContent = 'المتصفح ده مش بيدعم الإشعارات. على الأيفون لازم تثبّت التطبيق على الشاشة الرئيسية الأول.'; msg.className = 'msg'; }
      else if (s === 'denied') { btn.style.display = 'none'; msg.textContent = 'الإشعارات متقفلة من إعدادات المتصفح. افتحها من هناك وارجع.'; msg.className = 'msg err'; }
      else if (s === 'on') { btn.textContent = 'إيقاف الإشعارات على الجهاز ده'; btn.className = 'btn ghost sm'; }
      else btn.textContent = 'فعّل الإشعارات';
    }
    btn.addEventListener('click', async function () {
      btn.disabled = true; msg.textContent = '';
      try { var s = await R.x.pushState(); if (s === 'on') { await R.x.pushDisable(); R.toast('اتقفلت الإشعارات.'); } else { await R.x.pushEnable(); R.toast('اتفعلت الإشعارات.'); } }
      catch (e) { msg.textContent = 'ماقدرناش نفعّلها. جرب تاني.'; msg.className = 'msg err'; }
      paint();
    });
    paint(); return p;
  };

  // ---- auto follow-up (clinic switch) ----
  R.x.followupPanel = function (panel) {
    var st = R.state, c = st.clinic || {};
    var p = panel('المتابعة التلقائية', null, 'send'), b = el('div', 'panel-b stack'); p.appendChild(b);
    b.appendChild(el('p', 'hint', 'لما ميعاد متابعة يحل، رَدّ يبعت للمريض رسالة واتساب يسأله لو عايز يحجز، ويفكّر فريقك بإشعار. الإرسال التلقائي بيشتغل أول ما فريق رَدّ يفعّله على حساب واتساب العيادة.'));
    var l = el('label', 'chip'); var i = el('input'); i.type = 'checkbox'; i.checked = c.auto_followup !== false; l.appendChild(i); l.appendChild(el('span', null, 'ابعت للمرضى رسالة المتابعة تلقائياً'));
    i.addEventListener('change', async function () {
      i.disabled = true; var r = await R.sb.from('clinics').update({ auto_followup: i.checked }).eq('id', st.clinicId);
      i.disabled = false; if (r.error) { i.checked = !i.checked; R.toast(R.err(r.error)); return; } c.auto_followup = i.checked; R.toast('اتحفظت.');
    });
    b.appendChild(l); return p;
  };

  // ================= BRANCHES =================
  var DAYN = [[6, 'السبت'], [0, 'الأحد'], [1, 'الإثنين'], [2, 'الثلاثاء'], [3, 'الأربعاء'], [4, 'الخميس'], [5, 'الجمعة']];
  function chk(text, checked) { var l = el('label', 'chip'), i = el('input'); i.type = 'checkbox'; i.checked = !!checked; l.appendChild(i); l.appendChild(el('span', null, text)); l._i = i; return l; }
  async function reloadAll() { await R.loadClinic(); try { await R.loadLive(); } catch (e) {} R.paintBranchSwitch(); R.rerender(); }

  // doctors/services assignment helpers: no rows / null = all branches
  function docSet(d) { var l = (R.state.docBr || {})[d.id]; return (l && l.length) ? l.slice() : R.state.branches.map(function (b) { return b.id; }); }
  async function setDocBranches(d, ids) {
    var all = R.state.branches.map(function (b) { return b.id; });
    var isAll = all.every(function (x) { return ids.indexOf(x) > -1; });
    var x = await R.sb.from('doctor_branches').delete().eq('doctor_id', d.id); if (x.error) throw x.error;
    if (!isAll && ids.length) { x = await R.sb.from('doctor_branches').insert(ids.map(function (b) { return { doctor_id: d.id, branch_id: b }; })); if (x.error) throw x.error; }
  }
  function svcSet(sv) { return (sv.branch_ids && sv.branch_ids.length) ? sv.branch_ids.slice() : R.state.branches.map(function (b) { return b.id; }); }
  async function setSvcBranches(sv, ids) {
    var all = R.state.branches.map(function (b) { return b.id; });
    var isAll = all.every(function (x) { return ids.indexOf(x) > -1; });
    var x = await R.sb.from('services').update({ branch_ids: isAll ? null : ids }).eq('id', sv.id); if (x.error) throw x.error;
  }

  R.x.branchForm = function (b) {
    var st = R.state, c = st.clinic || {}, isNew = !b; b = b || {};
    var body = el('div', 'stack');
    var nm = el('input'); nm.maxLength = 60; nm.value = b.name || ''; nm.placeholder = 'مثلاً: فرع المعادي';
    var ad = el('input'); ad.maxLength = 200; ad.value = b.address || '';
    var mp = el('input'); mp.type = 'url'; mp.dir = 'ltr'; mp.value = b.maps_link || ''; mp.placeholder = 'https://maps.google.com/…';
    var ph = el('input'); ph.type = 'tel'; ph.dir = 'ltr'; ph.value = b.phone || '';
    body.appendChild(field('اسم الفرع', nm)); body.appendChild(field('العنوان', ad)); body.appendChild(field('رابط الخريطة (اختياري)', mp)); body.appendChild(field('رقم الفرع (اختياري)', ph));
    var own = !!(b.open_time || b.open_days);
    var ownL = chk('مواعيد خاصة بالفرع ده (غير مواعيد العيادة الأساسية)', own); body.appendChild(ownL);
    var hw = el('div', 'stack'); hw.hidden = !own; body.appendChild(hw);
    var days = (b.open_days || c.open_days || '6,0,1,2,3,4').split(',').map(Number);
    var cs = el('div', 'chips'); DAYN.forEach(function (x) { cs.appendChild(chk(x[1], days.indexOf(x[0]) > -1)); cs.lastChild._d = x[0]; });
    hw.appendChild(field('أيام العمل', cs));
    var op = el('input'); op.type = 'time'; op.value = (b.open_time || c.open_time || '12:00').slice(0, 5); var cl = el('input'); cl.type = 'time'; cl.value = (b.close_time || c.close_time || '21:00').slice(0, 5);
    var r2 = el('div', 'row2'); r2.appendChild(field('من', op)); r2.appendChild(field('إلى', cl)); hw.appendChild(r2);
    ownL._i.addEventListener('change', function () { hw.hidden = !ownL._i.checked; });
    // doctors + services at this branch
    var dockeys = [], svkeys = [];
    if (st.doctors.length) {
      var dbox = el('div', 'chips'); st.doctors.forEach(function (d) { var on = isNew ? !(st.docBr[d.id] && st.docBr[d.id].length) : docSet(d).indexOf(b.id) > -1; var l = chk(d.name, on); l._d = d; dbox.appendChild(l); dockeys.push(l); });
      body.appendChild(field('الدكاترة اللي بيشتغلوا في الفرع ده', dbox, isNew ? 'الدكاترة اللي شغالين في كل الفروع بيتضافوا تلقائياً.' : ''));
    }
    if (st.services.length) {
      var sbx = el('div', 'chips'); st.services.forEach(function (sv) { var on = isNew ? !(sv.branch_ids && sv.branch_ids.length) : svcSet(sv).indexOf(b.id) > -1; var l = chk(sv.name, on); l._s = sv; sbx.appendChild(l); svkeys.push(l); });
      body.appendChild(field('الخدمات المتاحة في الفرع ده', sbx));
    }
    var act = null;
    if (!isNew && !b.is_main) { act = chk('الفرع شغال', b.active !== false); body.appendChild(act); }
    var msg = el('div', 'msg'); body.appendChild(msg);
    var sv = el('button', 'btn', isNew ? 'إضافة الفرع' : 'حفظ'); sv.type = 'button';
    sv.addEventListener('click', async function () {
      if (nm.value.trim().length < 2) { R.setMsg(msg, 'اكتب اسم الفرع.', 'err'); return; }
      var dd = Array.prototype.filter.call(cs.children, function (l) { return l._i.checked; }).map(function (l) { return l._d; });
      if (ownL._i.checked) { if (!dd.length) { R.setMsg(msg, 'اختار يوم عمل واحد على الأقل.', 'err'); return; } if (op.value >= cl.value) { R.setMsg(msg, 'ميعاد الإغلاق لازم يكون بعد الفتح.', 'err'); return; } }
      sv.disabled = true; R.setMsg(msg, 'بنحفظ…');
      try {
        var row = { name: nm.value.trim(), address: ad.value.trim() || null, maps_link: mp.value.trim() || null, phone: ph.value.trim() || null,
          open_days: ownL._i.checked ? dd.join(',') : null, open_time: ownL._i.checked ? op.value : null, close_time: ownL._i.checked ? cl.value : null };
        if (act) row.active = act._i.checked;
        var id = b.id;
        if (isNew) { row.clinic_id = st.clinicId; row.sort = st.branches.length; var r = await R.sb.from('branches').insert(row).select('id').single(); if (r.error) throw r.error; id = r.data.id; }
        else { var r2u = await R.sb.from('branches').update(row).eq('id', id); if (r2u.error) throw r2u.error; }
        var allIds = st.branches.map(function (x) { return x.id; }); if (isNew) allIds.push(id);
        // doctors
        for (var i = 0; i < dockeys.length; i++) {
          var d = dockeys[i]._d, on = dockeys[i]._i.checked, cur = isNew ? (st.docBr[d.id] && st.docBr[d.id].length ? st.docBr[d.id].slice() : allIds.filter(function (x) { return x !== id; })) : docSet(d);
          var has = cur.indexOf(id) > -1; if (has === on) continue;
          var nx = on ? cur.concat([id]) : cur.filter(function (x) { return x !== id; });
          var isAllNow = allIds.every(function (x) { return nx.indexOf(x) > -1; });
          var dx = await R.sb.from('doctor_branches').delete().eq('doctor_id', d.id); if (dx.error) throw dx.error;
          if (!isAllNow && nx.length) { dx = await R.sb.from('doctor_branches').insert(nx.map(function (x) { return { doctor_id: d.id, branch_id: x }; })); if (dx.error) throw dx.error; }
        }
        // a new branch must not silently hide doctors who were restricted: nothing to do (restricted doctors stay restricted)
        for (var j = 0; j < svkeys.length; j++) {
          var s0 = svkeys[j]._s, on2 = svkeys[j]._i.checked, cur2 = (s0.branch_ids && s0.branch_ids.length) ? s0.branch_ids.slice() : allIds.filter(function (x) { return x !== id; });
          var has2 = cur2.indexOf(id) > -1; if (has2 === on2) continue;
          var nx2 = on2 ? cur2.concat([id]) : cur2.filter(function (x) { return x !== id; });
          var all2 = allIds.every(function (x) { return nx2.indexOf(x) > -1; });
          var sx = await R.sb.from('services').update({ branch_ids: all2 ? null : nx2 }).eq('id', s0.id); if (sx.error) throw sx.error;
        }
        R.closeModal(); R.toast(isNew ? 'اتضاف الفرع.' : 'اتحفظ.'); await reloadAll();
      } catch (e) { R.setMsg(msg, R.err(e), 'err'); sv.disabled = false; }
    });
    var foot = [sv];
    if (!isNew && !b.is_main) {
      var del = el('button', 'btn danger', 'حذف الفرع'), armed = false; del.type = 'button';
      del.addEventListener('click', async function () {
        if (!armed) { armed = true; del.textContent = 'أكيد؟ دوس تاني'; R.setMsg(msg, 'الحجوزات والمحادثات اللي على الفرع ده هتتنقل للفرع الرئيسي.', ''); return; }
        del.disabled = true;
        try {
          var m = R.mainBranch().id;
          var a1 = await R.sb.from('appointments').update({ branch_id: m }).eq('clinic_id', st.clinicId).eq('branch_id', b.id); if (a1.error) throw a1.error;
          var a2 = await R.sb.from('conversations').update({ branch_id: m }).eq('clinic_id', st.clinicId).eq('branch_id', b.id); if (a2.error) throw a2.error;
          var dl = await R.sb.from('branches').delete().eq('id', b.id); if (dl.error) throw dl.error;
          if (st.branchSel === b.id) { st.branchSel = 'all'; }
          R.closeModal(); R.toast('اتحذف الفرع.'); await reloadAll();
        } catch (e) { R.setMsg(msg, R.err(e), 'err'); del.disabled = false; }
      });
      foot.push(del);
    }
    R.modal(isNew ? 'فرع جديد' : 'تعديل: ' + b.name, body, foot);
  };

  R.x.branchPanel = function (panel) {
    var st = R.state, owner = st.role === 'owner' && !st.myBranch;
    var list = st.branches || [], act = R.activeBranches().length;
    var p = panel('الفروع', null, 'clinic'), b = el('div', 'panel-b'); p.appendChild(b);
    var priceBox = el('p', 'hint'); b.appendChild(priceBox);
    R.sb.rpc('branch_pricing', { p_clinic: st.clinicId }).then(function (r) {
      if (r.error || !r.data) return; var d = r.data;
      priceBox.textContent = 'اشتراكك بيشمل ' + d.included + (d.included === 1 ? ' فرع' : ' فروع') + '. كل فرع زيادة ' + d.extra_price + ' جنيه في الشهر' + (d.extra_count ? ' (دلوقتي ' + d.extra_count + ' زيادة = ' + d.extra_total + ' ج في الشهر).' : '.');
    });
    list.forEach(function (x) {
      var cardn = el('div', 'br-card' + (x.active ? '' : ' off'));
      var h = el('div', 't1'); h.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
      h.appendChild(el('b', null, x.name));
      if (x.is_main) h.appendChild(el('span', 'br-badge', 'الرئيسي'));
      if (!x.active) h.appendChild(el('span', 'br-badge', 'موقوف'));
      cardn.appendChild(h);
      var cl = R.effClinic(x.id);
      cardn.appendChild(el('div', 'muted small', [cl.address, (x.open_time ? 'مواعيد خاصة من ' + String(cl.open_time).slice(0, 5) + ' إلى ' + String(cl.close_time).slice(0, 5) : 'نفس مواعيد العيادة')].filter(Boolean).join(' · ')));
      var dn = st.doctors.filter(function (d) { return docSet(d).indexOf(x.id) > -1; }).map(function (d) { return d.name; });
      cardn.appendChild(el('div', 'muted small', 'الدكاترة: ' + (dn.join('، ') || '—')));
      if (owner) { var eb = el('button', 'btn ghost sm', 'تعديل'); eb.type = 'button'; eb.style.marginTop = '8px'; eb.addEventListener('click', function () { R.x.branchForm(x); }); cardn.appendChild(eb); }
      b.appendChild(cardn);
    });
    if (owner) {
      var ab = el('button', 'btn sm', '+ فرع جديد'); ab.type = 'button';
      ab.addEventListener('click', function () { if (list.length >= 10) { R.toast('الحد الأقصى 10 فروع.'); return; } R.x.branchForm(null); });
      b.appendChild(ab);
    } else b.appendChild(el('p', 'hint', 'صاحب العيادة هو اللي يضيف ويعدّل الفروع.'));
    return p;
  };
})();
