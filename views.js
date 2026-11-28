(function () {
  'use strict';
  var R = window.R, el = R.el, V = R.views;
  var PX = 64;

  function panel(title, right) {
    var p = el('section', 'panel'); var h = el('div', 'panel-h'); h.appendChild(el('h2', null, title)); if (right) h.appendChild(right); p.appendChild(h); return p;
  }
  function empty(t, s) { var e = el('div', 'empty'); e.appendChild(el('b', null, t)); if (s) e.appendChild(el('span', null, s)); return e; }
  function pageH(t, s) { var h = el('div', 'page-h'); var d = el('div'); d.appendChild(el('h1', null, t)); if (s) d.appendChild(el('p', null, s)); h.appendChild(d); return h; }
  function badge(t, k) { return el('span', 'badge ' + (k || ''), t); }
  function avatar(n, sm) { return el('span', 'avatar' + (sm ? ' sm' : ''), R.initial(n)); }
  function waLink(phone) { return 'https://wa.me/' + String(phone).replace(/\D/g, ''); }
  function live(a) { return a.status !== 'cancelled'; }
  function toMin(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function cairoMin(iso) { return toMin(R.hm(iso)); }

  // ================= TODAY =================
  V.today = { title: 'اليوم', render: function (box) {
    var st = R.state, c = st.clinic, today = R.dayKey(Date.now());
    var td = st.appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) === today; });
    var upc = st.appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) > today; });
    box.appendChild(pageH('أهلاً، ' + (c.name || ''), R.dayLabel(today) + ' — ' + R.dateLong(Date.now())));
    var stats = el('div', 'stats'); box.appendChild(stats);
    [[td.length, 'النهارده'], [upc.length, 'الجاية'], [R.attnCount(), 'محتاجة رد']].forEach(function (x, i) {
      var d = el('div', i === 2 && x[0] ? 'alert' : ''); d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('span', null, x[1])); stats.appendChild(d);
    });
    var rp = el('a', 'btn ghost sm', 'عرض التقارير'); rp.href = '#/stats'; rp.style.cssText = 'margin-top:12px;display:inline-flex'; box.appendChild(rp);
    var cols = el('div', 'cols'); cols.style.marginTop = '16px'; box.appendChild(cols);
    var left = el('div', 'stack'); var right = el('div', 'stack'); cols.appendChild(left); cols.appendChild(right);

    // timeline
    var tp = panel('جدول النهارده'); left.appendChild(tp);
    if (!td.length) { tp.appendChild(empty('مفيش حجوزات النهارده', 'أول ما البوت يحجز لمريض هتلاقيه هنا.')); }
    else {
      var o = toMin((c.open_time || '12:00').slice(0, 5)), cl = toMin((c.close_time || '21:00').slice(0, 5));
      td.forEach(function (a) { var m = cairoMin(a.starts_at); if (m < o) o = m; if (m + (c.slot_minutes || 30) > cl) cl = m + (c.slot_minutes || 30); });
      var h0 = Math.floor(o / 60), h1 = Math.ceil(cl / 60);
      var tl = el('div', 'tl'); tl.style.height = ((h1 - h0) * PX + 24) + 'px'; tp.appendChild(tl);
      for (var h = h0; h <= h1; h++) {
        var hr = el('div', 'hr'); hr.style.top = (12 + (h - h0) * PX) + 'px';
        hr.appendChild(el('span', null, new Date(2000, 0, 1, h).toLocaleTimeString(R.loc, { hour: 'numeric' }))); tl.appendChild(hr);
      }
      var nowM = cairoMin(new Date().toISOString());
      var dur = c.slot_minutes || 30;
      var items = td.map(function (a) { var s = cairoMin(a.starts_at); return { a: a, s: s, e: s + dur, lane: 0 }; }).sort(function (x, y) { return x.s - y.s; });
      items.forEach(function (it, i) { var used = {}; for (var j = 0; j < i; j++) if (items[j].e > it.s) used[items[j].lane] = 1; while (used[it.lane]) it.lane++; });
      items.forEach(function (it) {
        var lanes = 1; items.forEach(function (o2) { if (o2.s < it.e && o2.e > it.s) lanes = Math.max(lanes, o2.lane + 1, it.lane + 1); });
        var ev = el('div', 'ev' + (it.e <= nowM ? ' past' : ''));
        ev.style.top = (12 + (it.s / 60 - h0) * PX) + 'px'; ev.style.height = Math.max(44, (dur / 60) * PX - 4) + 'px';
        ev.style.insetInlineStart = 'calc(54px + (100% - 54px) * ' + it.lane + ' / ' + lanes + ')';
        ev.style.insetInlineEnd = 'calc((100% - 54px) * ' + (lanes - it.lane - 1) + ' / ' + lanes + ')';
        ev.appendChild(el('b', null, R.timeLabel(it.a.starts_at) + ' · ' + (it.a.patient_name || it.a.patient_phone)));
        ev.appendChild(el('small', null, [it.a.service, it.a.doctor].filter(Boolean).join(' — '))); tl.appendChild(ev);
      });
      if (nowM >= h0 * 60 && nowM <= h1 * 60) { var nw = el('div', 'now'); nw.style.top = (12 + (nowM / 60 - h0) * PX) + 'px'; tl.appendChild(nw); }
    }

    // checklist
    var steps = [
      [true, 'بيانات العيادة', 'الدكاترة والخدمات والمواعيد جاهزة.', null],
      [!!c.wa_phone_id, 'ربط واتساب العيادة', 'من غيره البوت مش هيستقبل رسايل المرضى.', ['اربط الرقم', '#/clinic']],
      [c.status === 'active', 'تفعيل الاشتراك', c.status === 'pending' ? 'اشترك عشان البوت يبدأ يرد على المرضى.' : c.status === 'limit' ? 'وصلت لحد المحادثات. جدد عشان البوت يرجع يرد.' : 'اشتراكك منتهي. جدده عشان البوت يرجع يرد.', ['الباقات', '#/billing']]
    ];
    var needs = steps.some(function (s) { return !s[0]; });
    var attn = st.convs.filter(function (x) { return x.needs_attention; });
    if (attn.length) {
      var ap = panel('محتاجة رد منك', badge(String(attn.length), 'warn')); right.appendChild(ap);
      var lst = el('div', 'list'); ap.appendChild(lst);
      attn.slice(0, 5).forEach(function (cv) {
        var it = el('button', 'item'); it.type = 'button'; it.appendChild(avatar(cv.patient_name || cv.phone));
        var g = el('div', 'grow'); var t1 = el('div', 't1'); t1.appendChild(el('b', null, R.who(cv))); t1.appendChild(el('small', 'muted', R.ago(cv.last_message_at))); g.appendChild(t1); g.appendChild(el('div', 't2', cv.last_text || '')); it.appendChild(g);
        it.addEventListener('click', function () { location.hash = '#/chats/' + encodeURIComponent(cv.phone); }); lst.appendChild(it);
      });
    }
    if (needs) {
      var cp = panel('جهّز عيادتك'); right.appendChild(cp); var ul = el('ul', 'check'); cp.appendChild(ul);
      steps.forEach(function (s) {
        var li = el('li', s[0] ? 'done' : ''); var mk = el('span', 'mark'); if (s[0]) mk.appendChild(R.icon('check')); li.appendChild(mk);
        var d = el('div'); d.appendChild(el('b', null, s[1])); d.appendChild(el('span', null, s[2]));
        if (!s[0] && s[3]) { var a = el('a', 'btn sm soft', s[3][0]); a.href = s[3][1]; a.style.marginTop = '8px'; a.style.display = 'inline-flex'; d.appendChild(a); }
        li.appendChild(d); ul.appendChild(li);
      });
    }
    if (!attn.length && !needs) right.appendChild(panel('كله تمام')).appendChild(empty('مفيش حاجة محتاجة تدخلك', 'البوت شغال والمحادثات متابَعة.'));
  } };

  // ================= CHATS =================
  var cf = 'all', cq = '';
  function parseHist(h) { try { var a = JSON.parse(h || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  V.chats = { title: 'المحادثات', render: function (box, phone) {
    var st = R.state; box.appendChild(pageH('المحادثات', 'كل رسايل المرضى مع البوت.'));
    var split = el('div', 'split' + (phone ? ' chat-open' : '')); box.appendChild(split);
    var lp = el('section', 'panel pane-list'); split.appendChild(lp);
    var fl = el('div', 'filters'); lp.appendChild(fl);
    [['all', 'الكل'], ['attn', 'محتاجة رد'], ['human', 'مع الفريق']].forEach(function (f) {
      var l = el('label', 'chip'); var i = el('input'); i.type = 'radio'; i.name = 'cf'; i.checked = cf === f[0]; l.appendChild(i); l.appendChild(el('span', null, f[1]));
      i.addEventListener('change', function () { cf = f[0]; R.rerender(); }); fl.appendChild(l);
    });
    var sr = el('div', 'search'); var si = el('input'); si.type = 'search'; si.placeholder = 'ابحث بالاسم أو الرقم'; si.value = cq; si.setAttribute('aria-label', 'بحث');
    si.addEventListener('input', function () { cq = si.value; paintList(); }); sr.appendChild(si); lp.appendChild(sr);
    var sc = el('div', 'scroll list'); lp.appendChild(sc);
    function paintList() {
      R.clear(sc);
      var rows = st.convs.filter(function (c) {
        if (cf === 'attn' && !c.needs_attention) return false; if (cf === 'human' && !c.human_takeover) return false;
        var q = cq.trim(); return !q || (c.patient_name || '').indexOf(q) > -1 || c.phone.indexOf(q) > -1;
      });
      if (!rows.length) { sc.appendChild(empty(st.convs.length ? 'مفيش نتايج' : 'لسه مفيش محادثات', st.convs.length ? 'جرب فلتر تاني.' : 'أول ما مريض يكلم البوت هتظهر هنا.')); return; }
      rows.forEach(function (c) {
        var it = el('button', 'item' + (c.phone === phone ? ' on' : '')); it.type = 'button'; it.appendChild(avatar(c.patient_name || c.phone));
        var g = el('div', 'grow'); var t1 = el('div', 't1'); t1.appendChild(el('b', null, R.who(c))); t1.appendChild(el('small', 'muted', c.last_message_at ? R.ago(c.last_message_at) : '')); g.appendChild(t1);
        g.appendChild(el('div', 't2', c.last_text || '')); it.appendChild(g);
        if (c.needs_attention) it.appendChild(el('span', 'dot')); else if (c.human_takeover) it.appendChild(badge('الفريق', 'brand'));
        it.addEventListener('click', function () { location.hash = '#/chats/' + encodeURIComponent(c.phone); }); sc.appendChild(it);
      });
    }
    paintList();
    var cp = el('section', 'panel pane-chat'); split.appendChild(cp);
    var cv = phone && st.convs.filter(function (c) { return c.phone === phone; })[0];
    if (!cv) { cp.appendChild(empty('اختار محادثة', 'دوس على محادثة من القايمة عشان تشوفها.')); return; }
    var h = el('div', 'chat-h'); var back = el('button', 'btn ghost sm', 'رجوع'); back.type = 'button'; back.addEventListener('click', function () { location.hash = '#/chats'; }); back.className += ' back'; h.appendChild(back);
    h.appendChild(avatar(cv.patient_name || cv.phone)); var g = el('div', 'grow'); g.appendChild(el('b', null, R.who(cv))); var ph = el('small', 'muted', '+' + cv.phone); ph.dir = 'ltr'; g.appendChild(ph); h.appendChild(g);
    if (cv.human_takeover) h.appendChild(badge('انت اللي بترد', 'brand')); cp.appendChild(h);
    var ms = el('div', 'msgs scroll'); cp.appendChild(ms);
    var hist = parseHist(cv.history); if (!hist.length) ms.appendChild(empty('مفيش رسايل محفوظة'));
    hist.forEach(function (m) { ms.appendChild(el('div', 'bubble ' + (m.role === 'user' ? 'in' : 'out'), String(m.content || ''))); });
    setTimeout(function () { ms.scrollTop = ms.scrollHeight; }, 0);
    var f = el('div', 'chat-f'); cp.appendChild(f);
    var wa = el('a', 'btn', 'افتح واتساب وردّ'); wa.href = waLink(cv.phone); wa.target = '_blank'; wa.rel = 'noopener'; f.appendChild(wa);
    var tk = el('button', 'btn ghost', cv.human_takeover ? 'رجّع البوت يرد' : 'أنا هتولى الرد'); tk.type = 'button';
    tk.addEventListener('click', async function () {
      tk.disabled = true; try { var p = { human_takeover: !cv.human_takeover }; if (p.human_takeover) p.last_message_at = new Date().toISOString(); await R.update('conversations', { clinic_id: st.clinicId, phone: cv.phone }, p); await R.loadLive(); R.rerender(); R.toast(p.human_takeover ? 'البوت وقف رد على المحادثة دي.' : 'البوت رجع يرد.'); } catch (e) { R.toast(R.err(e)); tk.disabled = false; }
    }); f.appendChild(tk);
    if (cv.needs_attention) { var ok = el('button', 'btn soft', 'تمام، اتعاملت'); ok.type = 'button';
      ok.addEventListener('click', async function () { ok.disabled = true; try { await R.update('conversations', { clinic_id: st.clinicId, phone: cv.phone }, { needs_attention: false }); await R.loadLive(); R.rerender(); } catch (e) { R.toast(R.err(e)); ok.disabled = false; } }); f.appendChild(ok); }
    if (cv.human_takeover) f.appendChild(el('p', 'hint', 'البوت واقف على المحادثة دي لحد ما ترجعه.'));
    // reply composer (sent through the clinic's WhatsApp number)
    if (st.clinic.wa_phone_id) {
      var fresh = cv.last_message_at && (Date.now() - new Date(cv.last_message_at).getTime()) < 24 * 3600e3;
      var cm = el('form', 'chat-f'); cm.style.alignItems = 'flex-end';
      var ta = el('textarea'); ta.rows = 2; ta.maxLength = 1500; ta.placeholder = 'اكتب ردك للمريض…'; ta.setAttribute('aria-label', 'رسالة'); ta.style.flex = '1'; ta.style.minWidth = '0';
      var sd = el('button', 'btn', 'إرسال'); sd.type = 'submit'; sd.disabled = true; cm.appendChild(ta); cm.appendChild(sd);
      var sending = false; ta.addEventListener('input', function () { sd.disabled = sending || !ta.value.trim(); });
      var chips = el('div', 'chips'); chips.style.width = '100%'; chips.hidden = true; cm.insertBefore(chips, cm.firstChild);
      R.sb.from('canned_replies').select('id,text').eq('clinic_id', st.clinicId).order('id').then(function (r) {
        (Array.isArray(r.data) ? r.data : []).forEach(function (q) { var b = el('button', 'chip-b', q.text); b.type = 'button'; b.title = q.text; b.addEventListener('click', function () { ta.value = (ta.value ? ta.value + ' ' : '') + q.text; ta.focus(); sd.disabled = sending || !ta.value.trim(); }); chips.appendChild(b); });
        chips.hidden = !chips.children.length;
      });
      if (!fresh) { var wn = el('p', 'hint', 'عدّت 24 ساعة من آخر رسالة. ممكن الإرسال يفشل. استخدم زرار واتساب فوق لو حصل كده.'); wn.style.width = '100%'; cm.appendChild(wn); }
      cm.addEventListener('submit', async function (e) {
        e.preventDefault(); var t = ta.value.trim(); if (!t || sending) return; sending = true; sd.disabled = true;
        var ins = await R.sb.from('outbox').insert({ clinic_id: st.clinicId, phone: cv.phone, body: t }).select('id').single();
        if (ins.error) { R.toast('مقدرناش نبعت الرسالة. جرب تاني.'); sending = false; sd.disabled = !ta.value.trim(); return; }
        ta.value = ''; R.toast('بنبعت الرسالة…');
        var id = ins.data.id, tries = 0;
        (function poll() {
          setTimeout(async function () {
            var r = await R.sb.from('outbox').select('status,error').eq('id', id).single(); tries++;
            if (r.data && r.data.status === 'sent') { R.toast('اتبعتت.'); await R.loadLive(); R.rerender(); }
            else if (r.data && r.data.status === 'failed') { R.toast('الرسالة ماتبعتتش. جرب من واتساب.'); sending = false; sd.disabled = !ta.value.trim(); }
            else if (tries < 10) poll(); else { sending = false; sd.disabled = !ta.value.trim(); }
          }, 1500);
        })();
      });
      cp.appendChild(cm);
    }
  } };

  // ================= APPOINTMENTS =================
  var selDay = null, cancelArm = null;
  V.appts = { title: 'الحجوزات', render: function (box) {
    var st = R.state; box.appendChild(pageH('الحجوزات', 'المواعيد اللي البوت حجزها.'));
    var keys = []; for (var i = 0; i < 14; i++) keys.push(R.dayKey(Date.now() + i * 864e5));
    if (!selDay || keys.indexOf(selDay) < 0) selDay = keys[0];
    var strip = el('div', 'days'); box.appendChild(strip);
    keys.forEach(function (k) {
      var n = st.appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) === k; }).length;
      var b = el('button', 'day'); b.type = 'button'; b.setAttribute('aria-pressed', String(k === selDay));
      var dt = new Date(k + 'T12:00:00Z'); b.appendChild(el('small', null, dt.toLocaleDateString(R.loc, { timeZone: 'UTC', weekday: 'short' })));
      b.appendChild(el('b', null, dt.toLocaleDateString(R.loc, { timeZone: 'UTC', day: 'numeric' }))); b.appendChild(el('i', null, n ? n + ' حجز' : ''));
      b.addEventListener('click', function () { selDay = k; cancelArm = null; R.rerender(); }); strip.appendChild(b);
    });
    var p = panel(R.dayLabel(selDay)); box.appendChild(p);
    var rows = st.appts.filter(function (a) { return R.dayKey(a.starts_at) === selDay; });
    if (!rows.length) { p.appendChild(empty('مفيش حجوزات في اليوم ده')); return; }
    rows.forEach(function (a) {
      var r = el('div', 'appt' + (live(a) ? '' : ' off')); r.appendChild(el('span', 'tm', R.timeLabel(a.starts_at)));
      var w = el('div', 'who'); w.appendChild(el('b', null, a.patient_name || a.patient_phone)); w.appendChild(el('span', null, [a.service, a.doctor].filter(Boolean).join(' — '))); r.appendChild(w);
      var ac = el('div', 'acts'); r.appendChild(ac);
      if (!live(a)) ac.appendChild(badge('ملغي', 'bad'));
      else {
        var wa = el('a', 'btn ghost sm', 'واتساب'); wa.href = waLink(a.patient_phone); wa.target = '_blank'; wa.rel = 'noopener'; ac.appendChild(wa);
        var cb = el('button', 'btn danger sm', cancelArm === a.id ? 'أكيد؟ دوس تاني' : 'إلغاء'); cb.type = 'button';
        cb.addEventListener('click', async function () {
          if (cancelArm !== a.id) { cancelArm = a.id; R.rerender(); return; }
          cb.disabled = true; try { await R.update('appointments', { id: a.id, clinic_id: st.clinicId }, { status: 'cancelled' }); cancelArm = null; await R.loadLive(); R.rerender(); R.toast('اتلغى الحجز.'); } catch (e) { R.toast(R.err(e)); cb.disabled = false; }
        }); ac.appendChild(cb);
      }
      p.appendChild(r);
    });
  } };

  // ================= CLINIC =================
  var WSTAT = { requested: 'طلبك وصلنا. هنكلمك قريب نكمل الربط.', linking: 'بنربط الرقم دلوقتي. خليك قريب من التليفون عشان كود التأكيد.', failed: 'حصلت مشكلة في الربط. هنكلمك نحلها.' };
  V.clinic = { title: 'العيادة', render: function (box) {
    var st = R.state, c = st.clinic; box.appendChild(pageH(c.name, c.specialty || ''));
    var cols = el('div', 'cols'); box.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
    var eb = el('button', 'btn ghost sm', 'تعديل'); eb.type = 'button'; eb.addEventListener('click', function () { R.stopPolling(); R.showSetup(true); });
    var p = panel('بيانات العيادة', eb); L.appendChild(p); var ls = el('div', 'list'); p.appendChild(ls);
    [['العنوان', c.address], ['رقم العيادة', c.clinic_phone], ['المواعيد', c.hours_text], ['موظفة الاستقبال', c.bot_name]].forEach(function (x) {
      var it = el('div', 'item'); it.style.cursor = 'default'; var g = el('div', 'grow'); g.appendChild(el('div', 't2', x[0])); g.appendChild(el('div', null, x[1] || '—')); it.appendChild(g); ls.appendChild(it);
    });
    var dp = panel('الدكاترة'); L.appendChild(dp);
    st.doctors.forEach(function (d) { var it = el('div', 'item'); it.style.cursor = 'default'; it.appendChild(avatar(d.name, true)); var g = el('div', 'grow'); g.appendChild(el('b', null, d.name)); g.appendChild(el('div', 't2', [d.specialty, d.days].filter(Boolean).join(' — ') || 'كل أيام العيادة')); it.appendChild(g); dp.appendChild(it);
      var ob = el('button', 'btn ghost sm', 'إجازات'); ob.type = 'button'; it.appendChild(ob);
      var pnl = el('div', 'panel-b stack'); pnl.hidden = true; dp.appendChild(pnl);
      function loadOff() {
        R.sb.from('doctor_timeoff').select('id,off_date').eq('doctor_id', d.id).gte('off_date', new Date().toISOString().slice(0, 10)).order('off_date').then(function (r) {
          R.clear(pnl); pnl.appendChild(el('p', 'hint', 'الأيام اللي د. ' + d.name + ' مش موجود فيها. البوت مش هيحجز فيها.'));
          (r.data || []).forEach(function (o) { var row = el('div', 'item'); row.style.cursor = 'default'; var gg = el('div', 'grow', R.dateLong(o.off_date + 'T12:00:00')); row.appendChild(gg); var x = el('button', 'btn ghost sm', 'حذف'); x.type = 'button'; x.addEventListener('click', async function () { await R.sb.from('doctor_timeoff').delete().eq('id', o.id); loadOff(); }); row.appendChild(x); pnl.appendChild(row); });
          if (!(r.data || []).length) pnl.appendChild(el('p', 'muted', 'مفيش إجازات جاية.'));
          var wr = el('div', 'copyrow'); var di = el('input'); di.type = 'date'; di.min = new Date().toISOString().slice(0, 10); wr.appendChild(di);
          var ab = el('button', 'btn sm', 'ضيف إجازة'); ab.type = 'button'; ab.addEventListener('click', async function () {
            if (!di.value) { R.toast('اختار التاريخ.'); return; }
            var rr = await R.sb.from('doctor_timeoff').upsert({ clinic_id: st.clinicId, doctor_id: d.id, off_date: di.value }, { onConflict: 'doctor_id,off_date' });
            if (rr.error) { R.toast(R.err(rr.error)); return; } loadOff();
          }); wr.appendChild(ab); pnl.appendChild(wr);
        });
      }
      ob.addEventListener('click', function () { pnl.hidden = !pnl.hidden; if (!pnl.hidden) loadOff(); });
    });
    var sp = panel('الخدمات'); L.appendChild(sp);
    st.services.forEach(function (s) { var it = el('div', 'item'); it.style.cursor = 'default'; var g = el('div', 'grow'); g.appendChild(el('b', null, s.name)); g.appendChild(el('div', 't2', s.duration_min + ' دقيقة')); it.appendChild(g); it.appendChild(el('b', null, s.price_egp != null ? s.price_egp + ' ج' : '—')); sp.appendChild(it); });

    var wp = panel('واتساب العيادة', badge(c.wa_phone_id ? 'مربوط' : 'غير مربوط', c.wa_phone_id ? 'ok' : 'warn')); Rr.appendChild(wp);
    var wb = el('div', 'panel-b stack'); wp.appendChild(wb);
    if (c.wa_phone_id) { wb.appendChild(el('p', null, 'الواتساب مربوط والبوت شغال.')); return; }
    var info = el('p', 'muted', 'جاري التحميل…'); wb.appendChild(info);
    R.sb.from('wa_requests').select('phone,status,created_at').eq('clinic_id', st.clinicId).order('created_at', { ascending: false }).limit(1).then(function (r) {
      var last = r.data && r.data[0]; R.clear(wb);
      if (last && last.status !== 'connected' && last.status !== 'failed') { wb.appendChild(el('p', null, WSTAT[last.status] || '')); var n = el('p', 'hint', 'الرقم: ' + last.phone); n.dir = 'auto'; wb.appendChild(n); return; }
      if (last && last.status === 'failed') wb.appendChild(el('p', 'msg err', WSTAT.failed));
      var ol = el('ol', 'hint'); ol.style.paddingInlineStart = '18px';
      ['الأفضل رقم جديد مخصص للعيادة: خط جديد أو رقم مش مستخدم على واتساب.', 'لو الرقم عليه واتساب أو واتساب بيزنس، لازم تمسح الحساب الأول: الإعدادات ← الحساب ← حذف حسابي. بعد الربط الرقم مش هيشتغل على تطبيق واتساب العادي، والرد هيبقى من البوت ومن لوحة التحكم.', 'سيب الشريحة في تليفون شغال. هيجيلك كود تأكيد برسالة أو مكالمة.', 'ابعت الطلب وهنكلمك على واتساب نكمل الربط. بيخلص في نفس اليوم.'].forEach(function (t) { ol.appendChild(el('li', null, t)); });
      wb.appendChild(ol);
      var inp = el('input'); inp.type = 'tel'; inp.dir = 'ltr'; inp.inputMode = 'tel'; inp.placeholder = '01xxxxxxxxx'; inp.id = 'wap';
      var f = el('div', 'field'); var lb = el('label', null, 'رقم واتساب العيادة'); lb.htmlFor = 'wap'; f.appendChild(lb); f.appendChild(inp); wb.appendChild(f);
      var b = el('button', 'btn block', 'ابعت الطلب'); b.type = 'button'; wb.appendChild(b); var m = el('p', 'msg'); wb.appendChild(m);
      b.addEventListener('click', async function () {
        var ph = inp.value.replace(/\D/g, ''); if (ph.indexOf('00') === 0) ph = ph.slice(2); if (/^01\d{9}$/.test(ph)) ph = '2' + ph;
        if (!/^20\d{10}$/.test(ph)) { R.setMsg(m, 'اكتب رقم موبايل مصري صحيح (01xxxxxxxxx).', 'err'); return; }
        b.disabled = true; var x = await R.sb.from('wa_requests').insert({ clinic_id: st.clinicId, phone: ph });
        if (x.error) { R.setMsg(m, R.err(x.error), 'err'); b.disabled = false; return; } R.rerender ? V.clinic.render(R.clear(R.$('view'))) : 0;
      });
    });
  } };

  // ================= BILLING =================
  var bPlan = null, bMonths = 1;
  function price(monthly, months) { return months === 3 ? Math.round(monthly * 3 * 0.9) : months === 12 ? monthly * 10 : monthly; }
  var PNAME = { starter: 'الأساسية', pro: 'المتقدمة' };
  var PSTAT = { pending: ['بانتظار التأكيد', 'warn'], confirmed: ['اتأكد', 'ok'], approved: ['اتأكد', 'ok'], rejected: ['مرفوض', 'bad'] };
  function receipt(p, c) {
    var w = window.open('', '_blank'); if (!w) { R.toast('اسمح بالنوافذ المنبثقة عشان يفتح الإيصال.'); return; }
    function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
    var no = 'RD-' + String(p.id).padStart(5, '0'), dt = R.dateLong(p.confirmed_at || p.created_at);
    var rows = [['رقم الإيصال', no], ['التاريخ', dt], ['العيادة', c.name], ['الخدمة', 'اشتراك رَدّ — ' + (p.months === 12 ? 'سنة' : p.months + (p.months === 1 ? ' شهر' : ' شهور'))], ['طريقة الدفع', 'إنستاباي'], ['المرجع', p.reference || '—']];
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>' + no + '</title><style>body{font-family:system-ui,Tahoma,sans-serif;max-width:560px;margin:32px auto;padding:0 20px;color:#0b1f1c}h1{font-size:26px;margin:0;color:#0f766e}small{color:#5b6b67}table{width:100%;border-collapse:collapse;margin:24px 0}td{padding:10px 0;border-bottom:1px solid #dbe4e1}td:first-child{color:#5b6b67;width:38%}.t{font-size:22px;font-weight:700;display:flex;justify-content:space-between;padding:14px 0}button{margin-top:20px;padding:10px 18px;font:inherit}@media print{button{display:none}}</style><h1>رَدّ</h1><small>إيصال دفع — من Beyond AI</small><table>' +
      rows.map(function (r) { return '<tr><td>' + x(r[0]) + '</td><td>' + x(r[1]) + '</td></tr>'; }).join('') + '</table><div class="t"><span>المبلغ المدفوع</span><span>' + x(p.amount_egp) + ' جنيه</span></div><button onclick="print()">طباعة / حفظ PDF</button></html>');
    w.document.close();
  }
  V.billing = { title: 'الاشتراك', render: function (box) {
    var st = R.state, c = st.clinic; box.appendChild(pageH('الاشتراك', 'مدة الاشتراك وسجل الدفع.'));
    var holder = el('div'); box.appendChild(holder); holder.appendChild(el('p', 'muted', 'جاري التحميل…'));
    Promise.all([R.loadPlans(), R.loadUsage().catch(function () { return null; }), R.sb.from('payments').select('id,plan,months,amount_egp,status,reference,created_at,confirmed_at').eq('clinic_id', st.clinicId).order('created_at', { ascending: false }).limit(8)]).then(function (res) {
      if (!R.$('view') || !R.$('view').contains(holder)) return;
      R.clear(holder); var plans = res[0], usage = res[1], pays = res[2].data || [];
      bPlan = bPlan && plans.some(function (p) { return p.code === bPlan; }) ? bPlan : (plans.some(function (p) { return p.code === c.plan; }) ? c.plan : 'pro'); bMonths = 1;
      var firstPay = !pays.some(function (p) { return p.status === 'confirmed' || p.status === 'approved'; });
      var cols = el('div', 'cols'); holder.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);

      var s = panel('حالة الاشتراك', badge(c.status === 'pending' ? 'بانتظار الاشتراك' : c.status === 'active' ? 'شغال' : c.status === 'past_due' ? 'منتهي' : c.status === 'limit' ? 'وصل الحد' : 'موقوف', c.status === 'active' ? 'ok' : c.status === 'pending' ? 'warn' : 'bad')); Rr.appendChild(s);
      var sb = el('div', 'panel-b stack'); s.appendChild(sb);
      sb.appendChild(el('p', null, c.paid_until ? 'ينتهي في ' + R.dateLong(c.paid_until) : 'مفيش اشتراك مدفوع لسه.'));
      if (usage) {
        var pl = plans.filter(function (p) { return p.code === c.plan; })[0] || plans[0];
        [['محادثات الشهر ده', usage.patients_month, pl.patient_limit], ['الدكاترة', usage.doctors, 0]].forEach(function (u) {
          var d = el('div'); var t = el('div', 't1'); t.style.display = 'flex'; t.style.justifyContent = 'space-between'; t.appendChild(el('span', null, u[0])); t.appendChild(el('b', null, u[1] + (u[2] ? ' / ' + u[2] : ' (مفتوح)'))); d.appendChild(t);
          if (u[2]) { var pct = Math.min(100, Math.round(u[1] / u[2] * 100)); var m = el('div', 'meter' + (pct >= 100 ? ' bad' : pct >= 80 ? ' warn' : '')); var i = el('i'); i.style.width = pct + '%'; m.appendChild(i); m.style.marginTop = '6px'; d.appendChild(m); }
          sb.appendChild(d);
        });
      }
      var hp = panel('سجل الدفع'); Rr.appendChild(hp);
      if (!pays.length) hp.appendChild(empty('مفيش مدفوعات لسه')); pays.forEach(function (p) {
        var it = el('div', 'item'); it.style.cursor = 'default'; var g = el('div', 'grow'); g.appendChild(el('b', null, (PNAME[p.plan] || p.plan) + ' — ' + p.months + ' شهر')); g.appendChild(el('div', 't2', R.dateLong(p.created_at))); it.appendChild(g);
        it.appendChild(el('b', null, p.amount_egp + ' ج')); var sv = PSTAT[p.status] || [p.status, '']; it.appendChild(badge(sv[0], sv[1]));
        if (p.status === 'confirmed' || p.status === 'approved') { var rb = el('button', 'btn ghost sm', 'إيصال'); rb.type = 'button'; rb.addEventListener('click', function () { receipt(p, c); }); it.appendChild(rb); }
        hp.appendChild(it);
      });

      var pp = panel('اختار اشتراكك'); L.appendChild(pp); var pb = el('div', 'panel-b'); pp.appendChild(pb);
      var seg = el('div', 'seg'); seg.hidden = true; pb.appendChild(seg);
      var list = el('div', 'plans'); pb.appendChild(list); var sum = el('div', 'sum'); pb.appendChild(sum);
      var FEAT = { starter: ['رد وحجز تلقائي على واتساب 24 ساعة', 'لوحة المحادثات والحجوزات', 'تحويل للموظف عند الحاجة', 'تقارير ومواعيد ودكاترة', 'حتى 500 محادثة في الشهر'], pro: ['كل مزايا الأساسية', 'محادثات من غير حد', 'حسابات للموظفين بصلاحيات', 'أولوية في الدعم'] };
      function paint() {
        R.clear(list);
        plans.forEach(function (p) {
          var l = el('label', 'plan'); var i = el('input'); i.type = 'radio'; i.name = 'plan'; i.checked = p.code === bPlan; i.addEventListener('change', function () { bPlan = p.code; paint(); }); l.appendChild(i);
          var bx = el('div', 'box'); var g = el('div'); g.appendChild(el('b', null, p.name)); var ul = el('ul', 'feat'); (FEAT[p.code] || []).forEach(function (t) { ul.appendChild(el('li', null, t)); }); g.appendChild(ul); bx.appendChild(g);
          bx.appendChild(el('span', 'pr', p.monthly_egp + ' ج / شهر')); l.appendChild(bx); list.appendChild(l);
        });
        var cur = plans.filter(function (p) { return p.code === bPlan; })[0]; var dp = c.referral_discount_pct || 0, fee = firstPay ? (cur.setup_fee || 0) : 0, mo2 = Math.round(cur.monthly_egp * (100 - dp) / 100); R.clear(sum);
        function srow(a, b, strong) { var r2 = el('div'); r2.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; r2.appendChild(el('span', null, a)); r2.appendChild(el(strong ? 'b' : 'span', null, b)); sum.appendChild(r2); }
        srow(dp ? 'الاشتراك الشهري (بعد خصم ' + dp + '%)' : 'الاشتراك الشهري', mo2 + ' ج'); if (fee) { srow('رسوم التجهيز (مرة واحدة)', fee + ' ج'); } srow('الإجمالي', (mo2 + fee) + ' ج', true); if (fee) { var fn = el('p', 'hint', 'رسوم التجهيز بتتدفع مرة واحدة بس مع أول اشتراك، وبتغطي مراجعة بيانات عيادتك وربط واتساب وتجربة البوت. من الشهر الجاي بتدفع الاشتراك الشهري بس.'); fn.style.margin = '4px 0 0'; sum.appendChild(fn); }
      }
      paint();
      var steps = el('div', 'stack'); steps.style.marginTop = '8px'; pb.appendChild(steps);
      steps.appendChild(el('p', 'hint', '1. حوّل المبلغ على إنستاباي:'));
      var cr = el('div', 'copyrow'); var code = el('code', null, R.cfg.INSTAPAY); cr.appendChild(code); var cb = el('button', 'btn ghost sm', 'نسخ'); cb.type = 'button';
      cb.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(R.cfg.INSTAPAY) : Promise.reject()).then(function () { R.toast('اتنسخ.'); }, function () { R.toast('انسخه يدوي.'); }); }); cr.appendChild(cb); steps.appendChild(cr);
      steps.appendChild(el('p', 'hint', '2. اكتب رقم العملية أو رقم الموبايل اللي حوّلت منه، وبعدين دوس "حوّلت". هنفعّل اشتراكك خلال ساعات.'));
      var ref = el('input'); ref.dir = 'ltr'; ref.maxLength = 60; ref.id = 'ref'; var rf = el('div', 'field'); var rl = el('label', null, 'رقم العملية / موبايل المحوِّل'); rl.htmlFor = 'ref'; rf.appendChild(rl); rf.appendChild(ref); steps.appendChild(rf);
      var go = el('button', 'btn block', 'حوّلت'); go.type = 'button'; steps.appendChild(go); var msg = el('p', 'msg'); steps.appendChild(msg);
      go.addEventListener('click', async function () {
        if (ref.value.trim().length < 4) { R.setMsg(msg, 'اكتب رقم العملية أو الموبايل.', 'err'); return; }
        var cur = plans.filter(function (p) { return p.code === bPlan; })[0]; go.disabled = true;
        var r = await R.sb.from('payments').insert({ clinic_id: st.clinicId, plan: bPlan, months: bMonths, amount_egp: Math.round(cur.monthly_egp * (100 - (c.referral_discount_pct || 0)) / 100) + (firstPay ? (cur.setup_fee || 0) : 0), method: 'instapay', reference: ref.value.trim() });
        if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); go.disabled = false; return; }
        R.toast('وصلنا. هنفعّل اشتراكك قريب.'); V.billing.render(R.clear(R.$('view')));
      });
    }).catch(function () { R.clear(holder); holder.appendChild(empty('مقدرناش نحمّل البيانات', 'جرب تاني.')); });
  } };

  // ================= STATS =================
  function barRows(host, rows) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    var g = el('div', 'bars'); host.appendChild(g);
    rows.forEach(function (r) { var d = el('div', 'bar-row'); d.appendChild(el('span', null, r[0])); var t = el('div', 'tr'), i = el('i'); i.style.width = Math.round(r[1] / mx * 100) + '%'; t.appendChild(i); d.appendChild(t); d.appendChild(el('b', null, String(r[1]))); g.appendChild(d); });
  }
  V.stats = { title: 'التقارير', render: function (box) {
    var st = R.state; box.appendChild(pageH('التقارير والإحصائيات', 'آخر 30 يوم'));
    var holder = el('div'); box.appendChild(holder); holder.appendChild(el('p', 'muted', 'جاري التحميل…'));
    var since = new Date(Date.now() - 30 * 864e5).toISOString();
    Promise.all([
      R.sb.from('appointments').select('service,starts_at,status,source').eq('clinic_id', st.clinicId).gte('starts_at', since).limit(2000),
      R.sb.from('conversations').select('needs_attention,human_takeover,created_at').eq('clinic_id', st.clinicId).gte('created_at', since).limit(2000)
    ]).then(function (res) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      var ap = res[0].data || [], cv = res[1].data || [];
      var ok = ap.filter(live), canc = ap.length - ok.length, bot = cv.length ? Math.round(cv.filter(function (c) { return !c.needs_attention && !c.human_takeover; }).length / cv.length * 100) : 0;
      var stats = el('div', 'stats'); holder.appendChild(stats);
      [[ok.length, 'حجوزات'], [canc, 'ملغية'], [cv.length, 'محادثات جديدة'], [bot + '%', 'بوت لوحده']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('span', null, x[1])); stats.appendChild(d); });
      stats.style.gridTemplateColumns = 'repeat(auto-fit,minmax(110px,1fr))';
      var cols = el('div', 'cols'); cols.style.marginTop = '16px'; holder.appendChild(cols);
      var days = {}; ok.forEach(function (a) { var w = new Date(R.dayKey(a.starts_at) + 'T12:00:00Z').getUTCDay(); days[w] = (days[w] || 0) + 1; });
      var NM = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      var dp = panel('أكتر الأيام ازدحامًا'); cols.appendChild(dp);
      if (!ok.length) dp.appendChild(empty('مفيش بيانات كفاية لسه.')); else barRows(dp, NM.map(function (n, i) { return [n, days[i] || 0]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 7));
      var sv = {}; ok.forEach(function (a) { var k = a.service || '—'; sv[k] = (sv[k] || 0) + 1; });
      var sp = panel('أكتر الخدمات حجزًا'); cols.appendChild(sp);
      var rows = Object.keys(sv).map(function (k) { return [k, sv[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
      if (!rows.length) sp.appendChild(empty('مفيش بيانات كفاية لسه.')); else barRows(sp, rows);
    }).catch(function () { R.clear(holder); holder.appendChild(empty('مقدرناش نحمّل البيانات')); });
  } };

  // ================= SETTINGS =================
  function dl(name, rows, cols) {
    var esc = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var txt = '\ufeff' + [cols.map(function (c) { return c[1]; }).join(',')].concat(rows.map(function (r) { return cols.map(function (c) { return esc(r[c[0]]); }).join(','); })).join('\n');
    var u = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  function segGroup(label, opts, cur, on) {
    var r = el('div', 'set-row'); r.appendChild(el('span', null, label)); var s = el('div', 'seg');
    opts.forEach(function (o) { var b = el('button', null, o[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(o[0] === cur)); b.addEventListener('click', function () { on(o[0]); Array.prototype.forEach.call(s.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); }); s.appendChild(b); });
    r.appendChild(s); return r;
  }
  V.settings = { title: 'الإعدادات', render: function (box) {
    var st = R.state; box.appendChild(pageH('الإعدادات'));
    var cols = el('div', 'cols'); box.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
    if (st.role !== 'staff') {
      var tp = panel('الفريق'); Rr.appendChild(tp); var tb = el('div', 'panel-b stack'); tp.appendChild(tb);
      tb.appendChild(el('p', 'hint', 'ضيف موظفين يتابعوا المحادثات والحجوزات من غير ما يشوفوا الاشتراك أو بيانات العيادة.'));
      var tl = el('div', 'list'); tb.appendChild(tl);
      var loadT = function () {
        R.sb.rpc('list_team', { p_clinic: st.clinicId }).then(function (r) {
          R.clear(tl); (r.data || []).forEach(function (m) {
            var it = el('div', 'item'); it.style.cursor = 'default'; var g = el('div', 'grow'); var e = el('b', null, m.role !== 'owner' && m.full_name ? m.full_name : m.email); if (!(m.role !== 'owner' && m.full_name)) e.dir = 'ltr'; g.appendChild(e); g.appendChild(el('div', 't2', m.role === 'owner' ? 'صاحب العيادة' : ['موظف', m.full_name, m.phone].filter(Boolean).join(' — '))); it.appendChild(g);
            if (m.role !== 'owner') { var rm = el('button', 'btn ghost sm', 'إزالة'); rm.type = 'button'; rm.addEventListener('click', async function () { if (!confirm('تشيل ' + m.email + '؟')) return; await R.sb.rpc('remove_member', { p_clinic: st.clinicId, p_user: m.user_id }); loadT(); }); it.appendChild(rm); }
            tl.appendChild(it);
          });
        });
      };
      loadT();
      var inv = el('button', 'btn', 'دعوة موظف'); inv.type = 'button'; tb.appendChild(inv); var invOut = el('p', 'hint'); tb.appendChild(invOut);
      inv.addEventListener('click', async function () {
        var r = await R.sb.rpc('create_invite', { p_clinic: st.clinicId });
        if (r.error) { R.toast(/pro only/.test(r.error.message || '') ? 'حسابات الموظفين متاحة في اشتراك المتقدمة.' : R.err(r.error)); return; }
        R.clear(invOut); invOut.appendChild(document.createTextNode('الكود (صالح 7 أيام ولمرة واحدة): ')); var cd = el('code', null, r.data); invOut.appendChild(cd);
        invOut.appendChild(document.createTextNode(' — الموظف يعمل حساب جديد من رابط التطبيق، وبعدين يدوس "عندي كود دعوة".'));
      });
    }
    if (st.role !== 'staff' && st.clinic && st.clinic.referral_code) {
      var rp = panel('ادعُ عيادة واحصل على خصم 15%'); Rr.appendChild(rp); var rb2 = el('div', 'panel-b stack'); rp.appendChild(rb2);
      rb2.appendChild(el('p', 'hint', 'ابعت الرابط لأي عيادة. لما تشترك، بتاخد خصم 15% على دفعتك الجاية (لحد 45%).'));
      var link = location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html?ref=' + st.clinic.referral_code;
      var lr = el('div', 'copyrow'); var lc = el('code', null, link); lc.dir = 'ltr'; lc.style.overflowWrap = 'anywhere'; lr.appendChild(lc);
      var lb = el('button', 'btn ghost sm', 'نسخ'); lb.type = 'button'; lb.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { R.toast('اتنسخ.'); }, function () { R.toast('انسخه يدوي.'); }); }); lr.appendChild(lb); rb2.appendChild(lr);
      var rs = el('p', 'muted'); rb2.appendChild(rs);
      R.sb.rpc('referral_stats', { p_clinic: st.clinicId }).then(function (r) { if (r.data) rs.textContent = r.data.signed_up + ' عيادة سجّلت من رابطك، و' + r.data.rewarded + ' اشتركت.' + (st.clinic.referral_discount_pct ? ' خصمك الحالي ' + st.clinic.referral_discount_pct + '%.' : ''); });
    }
    if (st.role !== 'staff') {
      var qp = panel('ردود جاهزة'); L.appendChild(qp); var qb = el('div', 'panel-b stack'); qp.appendChild(qb);
      qb.appendChild(el('p', 'hint', 'جمل بتتكرر (العنوان، مواعيد الكشف…). بتظهر فوق خانة الرد في المحادثات وتدوس عليها بتتكتب.'));
      var ql = el('div', 'list'); qb.appendChild(ql);
      var loadQ = function () { R.sb.from('canned_replies').select('id,text').eq('clinic_id', st.clinicId).order('id').then(function (r) {
        R.clear(ql); (Array.isArray(r.data) ? r.data : []).forEach(function (q) { var it = el('div', 'item'); it.style.cursor = 'default'; it.appendChild(el('div', 'grow', q.text)); var x = el('button', 'btn ghost sm', 'حذف'); x.type = 'button'; x.addEventListener('click', async function () { await R.sb.from('canned_replies').delete().eq('id', q.id); loadQ(); }); it.appendChild(x); ql.appendChild(it); });
      }); };
      loadQ();
      var qi = el('textarea'); qi.rows = 2; qi.maxLength = 500; qi.placeholder = 'مثلاً: العيادة مفتوحة من 4 العصر لـ10 بالليل كل يوم ماعدا الجمعة.'; qb.appendChild(qi);
      var qa = el('button', 'btn', 'ضيف رد'); qa.type = 'button'; qb.appendChild(qa);
      qa.addEventListener('click', async function () { var t = qi.value.trim(); if (!t) return; qa.disabled = true; var r = await R.sb.from('canned_replies').insert({ clinic_id: st.clinicId, text: t }); qa.disabled = false; if (r.error) { R.toast(R.err(r.error)); return; } qi.value = ''; loadQ(); });
    }
    var ap = panel('المظهر'); L.appendChild(ap);
    var curT = 'auto'; try { curT = localStorage.getItem('radd_theme') || 'auto'; } catch (e) {}
    ap.appendChild(segGroup('الثيم', [['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']], curT, function (t) {
      try { if (t === 'auto') localStorage.removeItem('radd_theme'); else localStorage.setItem('radd_theme', t); } catch (e) {}
      if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
    }));
    ap.appendChild(segGroup('اللغة', [['ar', 'العربية'], ['en', 'English']], R.lang, function (l) { if (l !== R.lang) R.setLang(l); }));
    var dp = panel('بياناتك'); L.appendChild(dp);
    [['تصدير الحجوزات', async function () { var r = await R.sb.from('appointments').select('patient_name,patient_phone,service,doctor,starts_at,status,source,created_at').eq('clinic_id', st.clinicId).order('starts_at', { ascending: false }).limit(5000); if (r.error) throw r.error; dl('appointments', r.data, [['patient_name', 'name'], ['patient_phone', 'phone'], ['service', 'service'], ['doctor', 'doctor'], ['starts_at', 'starts_at'], ['status', 'status'], ['source', 'source'], ['created_at', 'created_at']]); }],
      ['تصدير المرضى', async function () { var r = await R.sb.from('conversations').select('patient_name,phone,last_message_at,created_at').eq('clinic_id', st.clinicId).limit(5000); if (r.error) throw r.error; dl('patients', r.data, [['patient_name', 'name'], ['phone', 'phone'], ['last_message_at', 'last_message_at'], ['created_at', 'created_at']]); }]].forEach(function (x) {
      var r = el('div', 'set-row'); r.appendChild(el('span', null, x[0])); var b = el('button', 'btn ghost sm', 'CSV'); b.type = 'button'; b.addEventListener('click', async function () { b.disabled = true; try { await x[1](); } catch (e) { R.toast(R.err(e)); } b.disabled = false; }); r.appendChild(b); dp.appendChild(r);
    });
    var lg = panel('قانوني'); L.appendChild(lg);
    [['الشروط', 'terms.html'], ['الخصوصية', 'privacy.html']].forEach(function (x) { var r = el('div', 'set-row'); r.appendChild(el('span', null, x[0])); var a = el('a', 'btn ghost sm', x[0]); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener'; r.appendChild(a); lg.appendChild(r); });
    var ac = panel('الحساب'); Rr.appendChild(ac); var body = el('div', 'panel-b stack'); ac.appendChild(body);
    var em = el('p', 'muted'); em.dir = 'ltr'; em.style.textAlign = 'start'; em.textContent = '…'; body.appendChild(em);
    R.sb.auth.getUser().then(function (u) { if (u.data && u.data.user) em.textContent = u.data.user.email; });
    var f = el('form'); body.appendChild(f); var pw = el('input'); pw.type = 'password'; pw.id = 'npw2'; pw.minLength = 8; pw.autocomplete = 'new-password'; pw.dir = 'ltr'; pw.required = true;
    var fd = el('div', 'field'), lb = el('label', null, 'كلمة السر الجديدة'); lb.htmlFor = 'npw2'; fd.appendChild(lb); fd.appendChild(pw); fd.appendChild(el('p', 'hint', '8 حروف على الأقل.')); f.appendChild(fd);
    var sb = el('button', 'btn', 'حفظ كلمة السر'); sb.type = 'submit'; f.appendChild(sb); var ms = el('p', 'msg'); f.appendChild(ms);
    f.addEventListener('submit', async function (e) { e.preventDefault(); sb.disabled = true; var r = await R.sb.auth.updateUser({ password: pw.value }); if (r.error) { R.setMsg(ms, R.err(r.error), 'err'); sb.disabled = false; return; } pw.value = ''; R.setMsg(ms, 'اتغيرت كلمة السر.', 'ok'); sb.disabled = false; });
    var lo = el('button', 'btn ghost', 'خروج'); lo.type = 'button'; lo.addEventListener('click', R.logout); body.appendChild(lo);
  } };
})();
