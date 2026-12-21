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
    var svc = select([['', 'من غير خدمة محددة']].concat(st.services.filter(function (s) { return s.active !== false; }).map(function (s) { return [s.name, s.name + (s.duration_min ? ' (' + s.duration_min + ' د)' : '')]; })), '');
    var docs = st.doctors.filter(function (d) { return d.active !== false; });
    var doc = select(docs.map(function (d) { return [d.name, d.name]; }), docs[0] && docs[0].name);
    var dt = el('input'); dt.type = 'date'; dt.value = pre.date || R.dayKey(Date.now()); dt.min = R.dayKey(Date.now());
    var tm = el('input'); tm.type = 'time'; tm.value = nextSlot(); tm.step = 300;
    var nt = el('input'); nt.placeholder = 'ملاحظة (اختياري)'; nt.maxLength = 200;
    body.appendChild(field('اسم المريض', nm)); body.appendChild(field('رقم الموبايل', ph, 'نفس الرقم اللي بيكلم بيه على واتساب.'));
    body.appendChild(field('الخدمة', svc)); body.appendChild(field('الدكتور', doc));
    var r2 = el('div', 'row2'); r2.appendChild(field('اليوم', dt)); r2.appendChild(field('الساعة', tm)); body.appendChild(r2);
    body.appendChild(field('ملاحظة', nt));
    var msg = el('div', 'msg'); body.appendChild(msg);
    var sv = el('button', 'btn', 'احجز'); sv.type = 'button';
    sv.addEventListener('click', async function () {
      if (!dt.value || !tm.value) { R.setMsg(msg, 'اختار اليوم والساعة.', 'err'); return; }
      sv.disabled = true; R.setMsg(msg, '');
      var r = await R.sb.rpc('book_appointment', { p_clinic: st.clinicId, p_phone: normPhone(ph.value), p_name: nm.value, p_service: svc.value, p_doctor: doc.value, p_starts: cairoISO(dt.value, tm.value), p_notes: nt.value });
      if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); sv.disabled = false; return; }
      R.closeModal(); R.toast('اتحجز الميعاد.'); try { await R.loadLive(); } catch (e) {} R.rerender();
    });
    R.modal('حجز جديد', body, [sv]);
  };

  // ---- reschedule ----
  R.x.openResched = function (a) {
    var st = R.state, body = el('div', 'stack');
    body.appendChild(el('p', 'muted', 'المريض: ' + (a.patient_name || ('+' + a.patient_phone)) + ' · دلوقتي: ' + R.dayLabel(R.dayKey(a.starts_at)) + ' ' + R.timeLabel(a.starts_at)));
    var docs = st.doctors.filter(function (d) { return d.active !== false; });
    var doc = select(docs.map(function (d) { return [d.name, d.name]; }), a.doctor);
    var dt = el('input'); dt.type = 'date'; dt.value = R.dayKey(a.starts_at); dt.min = R.dayKey(Date.now());
    var tm = el('input'); tm.type = 'time'; tm.step = 300; tm.value = R.hm(a.starts_at);
    body.appendChild(field('الدكتور', doc));
    var r2 = el('div', 'row2'); r2.appendChild(field('اليوم', dt)); r2.appendChild(field('الساعة', tm)); body.appendChild(r2);
    body.appendChild(el('p', 'hint', 'بعد التغيير، ابعت للمريض الميعاد الجديد من زرار واتساب.'));
    var msg = el('div', 'msg'); body.appendChild(msg);
    var sv = el('button', 'btn', 'غيّر الميعاد'); sv.type = 'button';
    sv.addEventListener('click', async function () {
      sv.disabled = true; R.setMsg(msg, '');
      var r = await R.sb.rpc('reschedule_appointment', { p_id: a.id, p_starts: cairoISO(dt.value, tm.value), p_doctor: doc.value });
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
})();
