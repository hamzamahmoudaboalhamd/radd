(function () {
  'use strict';
  var R = window.R, el = R.el, V = R.views;
  var PX = 64;
  function cairoDay() { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); } catch (_) { return new Date().toISOString().slice(0, 10); } }
  function offerOn(p) { return !!(p && p.regular_egp && p.offer_ends && cairoDay() <= String(p.offer_ends).slice(0, 10)); }
  function planPrice(p) { return (p && p.regular_egp && p.offer_ends && !offerOn(p)) ? p.regular_egp : p.monthly_egp; }
  function offerDateAr(p) { var d = String(p.offer_ends).slice(0, 10).split('-'); var M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']; return +d[2] + ' ' + M[+d[1] - 1] + ' ' + d[0]; }
  var WEEKDAYS = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  function panel(title, right, ic) {
    var p = el('section', 'panel');
    var h = el('div', 'panel-h');
    var ht = el('div', 'panel-h-title');
    if (ic) ht.appendChild(R.icon(ic));
    ht.appendChild(el('h2', null, title));
    h.appendChild(ht);
    if (right) h.appendChild(right);
    p.appendChild(h);
    return p;
  }
  function empty(t, s, ic) {
    var e = el('div', 'empty');
    var box = el('div', 'empty-ic');
    box.appendChild(R.icon(ic || 'sparkles'));
    e.appendChild(box);
    e.appendChild(el('b', null, t));
    if (s) e.appendChild(el('span', null, s));
    return e;
  }
  function pageH(t, s, acts) {
    var h = el('div', 'page-h');
    var d = el('div');
    d.appendChild(el('h1', null, t));
    if (s) d.appendChild(el('p', null, s));
    h.appendChild(d);
    if (acts && acts.length) {
      var a = el('div', 'page-acts');
      acts.forEach(function (n) { a.appendChild(n); });
      h.appendChild(a);
    }
    return h;
  }
  function badge(t, k) { return el('span', 'badge ' + (k || ''), t); }
  function avatar(n, cls) { return el('span', 'avatar' + (cls ? ' ' + cls : ''), R.initial(n)); }
  function waLink(phone) { return 'https://wa.me/' + String(phone).replace(/\D/g, ''); }
  function live(a) { return a.status !== 'cancelled'; }
  function priceOf(name) { var sv = (R.state.services || []).filter(function (x) { return x.name === name; })[0]; return sv && sv.price_egp ? Number(sv.price_egp) : 0; }
  function egp(n) { return Math.round(n).toLocaleString('en-US') + ' ج'; }
  function apptState(a) { return a.status === 'cancelled' ? ['ملغي', 'bad'] : a.status === 'done' ? ['حضر', 'ok'] : a.status === 'no_show' ? ['ما حضرش', 'bad'] : ['مؤكد', 'ok']; }
  function toMin(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function cairoMin(iso) { return toMin(R.hm(iso)); }

  function kpiCard(val, lbl, sub, ic, opts) {
    opts = opts || {};
    var tag = opts.href ? 'a' : 'div';
    var card = el(tag, 'kpi' + (opts.href ? ' clickable' : '') + (opts.alert ? ' alert' : ''));
    if (opts.href) card.href = opts.href;
    var top = el('div', 'kpi-top');
    top.appendChild(el('span', 'kpi-lbl', lbl));
    var icBox = el('span', 'kpi-ic'); icBox.appendChild(R.icon(ic || 'chart'));
    top.appendChild(icBox);
    card.appendChild(top);
    card.appendChild(el('div', 'kpi-val', String(val)));
    if (sub) card.appendChild(el('div', 'kpi-sub', sub));
    return card;
  }

  function skelCards(count) {
    var g = el('div', 'skel-grid');
    for (var i = 0; i < (count || 3); i++) g.appendChild(el('div', 'skel card'));
    return g;
  }

  function refreshBtn() {
    var b = el('button', 'btn ghost sm');
    b.type = 'button';
    b.appendChild(R.icon('refresh'));
    b.appendChild(el('span', null, 'تحديث'));
    b.addEventListener('click', async function () {
      b.disabled = true;
      await R.refresh(false);
      b.disabled = false;
    });
    return b;
  }

  function addDays(key, n) { var d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function openFollowupModal(a) {
    var st = R.state, base = R.dayKey(a.starts_at), due = addDays(base, 7);
    var body = el('div', 'stack');
    body.appendChild(el('p', 'muted', 'المريض: ' + (a.patient_name || ('+' + a.patient_phone)) + ' · كشف ' + R.dateLong(a.starts_at)));
    var chips = el('div', 'chips'), di = el('input'); di.type = 'date'; di.value = due; di.min = base;
    [[7, 'بعد أسبوع'], [14, 'بعد أسبوعين'], [30, 'بعد شهر']].forEach(function (o) {
      var l = el('label', 'chip'), i = el('input'); i.type = 'radio'; i.name = 'fu'; i.checked = o[0] === 7;
      i.addEventListener('change', function () { di.value = addDays(base, o[0]); }); l.appendChild(i); l.appendChild(el('span', null, o[1])); chips.appendChild(l);
    });
    body.appendChild(chips);
    var f1 = el('div', 'field'); f1.appendChild(el('label', null, 'أو يوم محدد')); f1.appendChild(di); body.appendChild(f1);
    var ni = el('input'); ni.placeholder = 'ملاحظة (اختياري) مثلاً: إزالة غرز'; ni.maxLength = 120;
    var f2 = el('div', 'field'); f2.appendChild(el('label', null, 'ملاحظة')); f2.appendChild(ni); body.appendChild(f2);
    var sv = el('button', 'btn', 'احفظ المتابعة'); sv.type = 'button';
    sv.addEventListener('click', async function () {
      if (!di.value) { R.toast('اختار الميعاد.'); return; }
      sv.disabled = true;
      var r = await R.sb.from('followups').insert({ clinic_id: st.clinicId, patient_phone: a.patient_phone, patient_name: a.patient_name || null, appointment_id: a.id, due_date: di.value, note: ni.value.trim() || null });
      if (r.error) { R.toast(R.err(r.error)); sv.disabled = false; return; }
      R.closeModal(); R.toast('اتسجّلت المتابعة.'); R.rerender();
    });
    R.modal('حدّد متابعة', body, [sv]);
  }
  function openApptModal(a) {
    var st = R.state, c = st.clinic || {};
    var body = el('div', 'stack');
    var top = el('div'); top.style.cssText = 'display:flex;align-items:center;gap:12px';
    top.appendChild(avatar(a.patient_name || a.patient_phone, 'lg'));
    var g = el('div', 'grow');
    g.appendChild(el('b', null, a.patient_name || ('+' + a.patient_phone)));
    var ph = el('div', 'muted small ltr', '+' + String(a.patient_phone || '').replace(/^\+/, ''));
    ph.style.textAlign = 'start';
    g.appendChild(ph);
    top.appendChild(g);
    var as0 = apptState(a); top.appendChild(badge(as0[0], as0[1]));
    body.appendChild(top);

    var info = el('section', 'panel');
    var list = el('div', 'list'); info.appendChild(list);
    [
      ['الموعد', R.dayLabel(R.dayKey(a.starts_at)) + ' · ' + R.timeLabel(a.starts_at)],
      ['الخدمة', a.service || '—'],
      ['الدكتور', a.doctor || '—']
    ].concat(R.multiBranch() && a.branch_id ? [['الفرع', R.branchName(a.branch_id) || '—']] : []).concat([
      ['المدة', (c.slot_minutes || 30) + ' دقيقة']
    ]).forEach(function (x) {
      var it = el('div', 'item');
      it.appendChild(el('span', 'grow muted', x[0]));
      it.appendChild(el('b', null, x[1]));
      list.appendChild(it);
    });
    body.appendChild(info);

    var foot = [];
    var chatBtn = el('a', 'btn soft sm', 'المحادثة');
    chatBtn.href = '#/chats/' + encodeURIComponent(a.patient_phone);
    chatBtn.addEventListener('click', R.closeModal);
    foot.push(chatBtn);

    var wa = el('a', 'btn ghost sm', 'واتساب');
    wa.href = waLink(a.patient_phone); wa.target = '_blank'; wa.rel = 'noopener';
    foot.push(wa);

    if (live(a) && new Date(a.starts_at).getTime() <= Date.now() + 36e5) {
      [['done', 'حضر ✓', 'btn sm'], ['no_show', 'ما حضرش', 'btn danger sm']].forEach(function (x) {
        if (a.status === x[0]) return;
        var ab = el('button', x[2], x[1]); ab.type = 'button';
        ab.addEventListener('click', async function () {
          ab.disabled = true;
          try { await R.update('appointments', { id: a.id, clinic_id: st.clinicId }, { status: x[0] }); R.closeModal(); await R.loadLive(); R.rerender(); R.toast(x[0] === 'done' ? 'اتسجّل إنه حضر.' : 'اتسجّل إنه ما حضرش.'); }
          catch (e) { R.toast(R.err(e)); ab.disabled = false; }
        });
        foot.push(ab);
      });
    }
    if (live(a)) {
      var rb = el('button', 'btn soft sm', 'غيّر الميعاد'); rb.type = 'button';
      rb.addEventListener('click', function () { R.closeModal(); setTimeout(function () { R.x.openResched(a); }, 60); });
      foot.push(rb);
    }
    if (live(a)) {
      var fb = el('button', 'btn soft sm', 'حدّد متابعة'); fb.type = 'button';
      fb.addEventListener('click', function () { R.closeModal(); setTimeout(function () { openFollowupModal(a); }, 60); });
      foot.push(fb);
    }
    if (live(a)) {
      var armed = false;
      var cb = el('button', 'btn danger sm', 'إلغاء الحجز');
      cb.type = 'button';
      cb.addEventListener('click', async function () {
        if (!armed) { armed = true; cb.textContent = 'أكيد؟ دوس تاني'; return; }
        cb.disabled = true;
        try {
          await R.update('appointments', { id: a.id, clinic_id: st.clinicId }, { status: 'cancelled' });
          R.closeModal();
          await R.loadLive();
          R.rerender();
          R.toast('اتلغى الحجز.');
        } catch (e) { R.toast(R.err(e)); cb.disabled = false; }
      });
      foot.push(cb);
    }
    R.modal('تفاصيل الحجز', body, foot);
  }

  function renderTimeline(host, rows, c) {
    var o = toMin((c.open_time || '12:00').slice(0, 5)), cl = toMin((c.close_time || '21:00').slice(0, 5));
    rows.forEach(function (a) { var m = cairoMin(a.starts_at); if (m < o) o = m; if (m + (c.slot_minutes || 30) > cl) cl = m + (c.slot_minutes || 30); });
    var h0 = Math.floor(o / 60), h1 = Math.ceil(cl / 60);
    var tl = el('div', 'tl'); tl.style.height = ((h1 - h0) * PX + 24) + 'px'; host.appendChild(tl);
    for (var h = h0; h <= h1; h++) {
      var hr = el('div', 'hr'); hr.style.top = (12 + (h - h0) * PX) + 'px';
      hr.appendChild(el('span', null, new Date(2000, 0, 1, h).toLocaleTimeString(R.loc, { hour: 'numeric' }))); tl.appendChild(hr);
    }
    var nowM = cairoMin(new Date().toISOString());
    var dur = c.slot_minutes || 30;
    var items = rows.map(function (a) { var s = cairoMin(a.starts_at); return { a: a, s: s, e: s + dur, lane: 0 }; }).sort(function (x, y) { return x.s - y.s; });
    items.forEach(function (it, i) { var used = {}; for (var j = 0; j < i; j++) if (items[j].e > it.s) used[items[j].lane] = 1; while (used[it.lane]) it.lane++; });
    items.forEach(function (it) {
      var lanes = 1; items.forEach(function (o2) { if (o2.s < it.e && o2.e > it.s) lanes = Math.max(lanes, o2.lane + 1, it.lane + 1); });
      var ev = el('button', 'ev' + (it.e <= nowM ? ' past' : '')); ev.type = 'button';
      ev.style.top = (12 + (it.s / 60 - h0) * PX) + 'px'; ev.style.height = Math.max(44, (dur / 60) * PX - 4) + 'px';
      ev.style.insetInlineStart = 'calc(56px + (100% - 56px) * ' + it.lane + ' / ' + lanes + ')';
      ev.style.insetInlineEnd = 'calc((100% - 56px) * ' + (lanes - it.lane - 1) + ' / ' + lanes + ')';
      ev.appendChild(el('b', null, R.timeLabel(it.a.starts_at) + ' · ' + (it.a.patient_name || it.a.patient_phone)));
      ev.appendChild(el('small', null, [it.a.service, it.a.doctor].filter(Boolean).join(' — ')));
      ev.addEventListener('click', function () { openApptModal(it.a); });
      tl.appendChild(ev);
    });
    if (nowM >= h0 * 60 && nowM <= h1 * 60) { var nw = el('div', 'now'); nw.style.top = (12 + (nowM / 60 - h0) * PX) + 'px'; tl.appendChild(nw); }
  }

  // ================= TODAY =================
  V.today = { title: 'اليوم', render: function (box) {
    var st = R.state, c = st.clinic, today = R.dayKey(Date.now());
    var td = st.appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) === today; });
    var upc = st.appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) > today; });
    var nowM = cairoMin(new Date().toISOString());
    var tdDone = td.filter(function (a) { return cairoMin(a.starts_at) + (c.slot_minutes || 30) <= nowM; }).length;

    var hero = el('section', 'hero-card');
    var hText = el('div');
    hText.appendChild(el('h1', null, 'أهلاً، ' + (c.name || '')));
    hText.appendChild(el('p', null, R.dayLabel(today) + ' — ' + R.dateLong(Date.now())));
    var hBadges = el('div', 'hero-badges');
    var botActive = !!c.wa_phone_id && (c.status === 'active' || c.status === 'trial');
    hBadges.appendChild(el('span', 'hero-pill', botActive ? 'البوت شغال على واتساب' : 'واتساب غير مربوط'));
    if (c.hours_text) hBadges.appendChild(el('span', 'hero-pill', c.hours_text));
    if (R.curBranch()) hBadges.appendChild(el('span', 'hero-pill', 'فرع ' + R.branchName(R.curBranch())));
    else if (R.multiBranch()) hBadges.appendChild(el('span', 'hero-pill', 'كل الفروع (' + R.activeBranches().length + ')'));
    hText.appendChild(hBadges);
    var hActs = el('div'); hActs.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px';
    var rb = el('button', 'btn sm'); rb.type = 'button'; rb.style.cssText = 'background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.22)';
    rb.appendChild(R.icon('refresh')); rb.appendChild(el('span', null, 'تحديث'));
    rb.addEventListener('click', function () { R.refresh(false); });
    hActs.appendChild(rb);
    var rp = el('a', 'btn sm'); rp.href = '#/stats'; rp.style.cssText = 'background:#fff;color:#0a2e2a';
    rp.appendChild(R.icon('chart')); rp.appendChild(el('span', null, 'عرض التقارير'));
    hActs.appendChild(rp);
    hText.appendChild(hActs);
    hero.appendChild(hText);

    var illu = el('img', 'hero-illu');
    illu.src = 'assets/clinic-hero.webp'; illu.alt = 'عيادة ذكية';
    hero.appendChild(illu);
    box.appendChild(hero);

    var fuBox = el('div'); box.appendChild(fuBox);
    (function () {
      var todayK = R.dayKey(Date.now());
      R.sb.from('followups').select('id,patient_phone,patient_name,due_date,note,reminded_at').eq('clinic_id', st.clinicId).eq('status', 'pending').lte('due_date', addDays(todayK, 7)).order('due_date', { ascending: true }).limit(50).then(function (r) {
        if (!R.$('view') || !R.$('view').contains(fuBox) || !r.data || !r.data.length) return;
        var p = panel('متابعات مستحقة', badge(String(r.data.length), 'brand'), 'bell'); p.style.margin = '18px 0 0'; fuBox.appendChild(p);
        r.data.forEach(function (f) {
          var diff = Math.round((new Date(f.due_date + 'T12:00:00Z') - new Date(todayK + 'T12:00:00Z')) / 864e5);
          var it = el('div', 'item'); it.style.flexWrap = 'wrap'; var g = el('div', 'grow'); g.appendChild(el('b', null, f.patient_name || ('+' + f.patient_phone)));
          g.appendChild(el('div', 'muted small', (f.note ? f.note + ' · ' : '') + R.dateLong(f.due_date + 'T12:00:00Z'))); it.appendChild(g);
          if (f.reminded_at) it.appendChild(badge('اتبعتله رسالة تلقائية', 'brand'));
          it.appendChild(badge(diff < 0 ? 'متأخر ' + (-diff) + ' يوم' : diff === 0 ? 'النهارده' : 'بعد ' + diff + ' يوم', diff < 0 ? 'bad' : diff <= 2 ? 'warn' : 'ok'));
          var w = el('div'); w.style.cssText = 'display:flex;gap:8px;width:100%;flex-wrap:wrap';
          var msg = 'أهلاً' + (f.patient_name ? ' ' + f.patient_name : '') + '، معاك ' + (c.name || 'العيادة') + '. الدكتور طلب منك متابعة' + (f.note ? ' (' + f.note + ')' : '') + ' حوالي ' + R.dateLong(f.due_date + 'T12:00:00Z') + '. تحب نحجزلك ميعاد؟';
          var wa = el('a', 'btn soft sm', 'ذكّره على واتساب'); wa.href = waLink(f.patient_phone) + '?text=' + encodeURIComponent(msg); wa.target = '_blank'; wa.rel = 'noopener'; w.appendChild(wa);
          [['booked', 'اتحجزله', 'btn sm'], ['done', 'خلصت', 'btn ghost sm'], ['cancelled', 'إلغاء', 'btn ghost sm']].forEach(function (x) {
            var b = el('button', x[2], x[1]); b.type = 'button';
            b.addEventListener('click', async function () { b.disabled = true; var u = await R.sb.from('followups').update({ status: x[0] }).eq('id', f.id).eq('clinic_id', st.clinicId); if (u.error) { R.toast(R.err(u.error)); b.disabled = false; return; } R.rerender(); });
            w.appendChild(b);
          });
          it.appendChild(w); p.appendChild(it);
        });
      }).catch(function () {});
    })();

    var impBox = el('div'); box.appendChild(impBox);
    (function () {
      var mStart = new Date(R.dayKey(Date.now()).slice(0, 8) + '01T00:00:00+02:00').toISOString();
      Promise.all([
        R.sb.from('appointments').select('service,source,status').eq('clinic_id', st.clinicId).gte('created_at', mStart).limit(2000),
        R.sb.from('conversations').select('needs_attention,human_takeover').eq('clinic_id', st.clinicId).gte('last_message_at', mStart).limit(2000)
      ]).then(function (res) {
        if (!R.$('view') || !R.$('view').contains(impBox)) return;
        var ap = (res[0].data || []).filter(function (a) { return a.status !== 'cancelled' && a.source !== 'manual' && a.source !== 'app'; });
        var cv = res[1].data || [], handled = cv.filter(function (x) { return !x.needs_attention && !x.human_takeover; }).length;
        var rev = ap.reduce(function (t, a) { return t + priceOf(a.service); }, 0), hrs = Math.round(handled * 5 / 6) / 10;
        var p = panel('البوت عمل إيه الشهر ده', null, 'sparkles'); p.style.margin = '18px 0 0'; impBox.appendChild(p);
        var g = el('div', 'kpi-grid'); g.style.padding = '14px'; p.appendChild(g);
        g.appendChild(kpiCard(ap.length, 'حجوزات بالبوت', 'مواعيد حجزها لوحده', 'cal'));
        g.appendChild(kpiCard(egp(rev), 'قيمة الحجوزات', 'حسب أسعار الخدمات', 'chart'));
        g.appendChild(kpiCard(handled, 'محادثات خلّصها', 'من غير تدخل من الفريق', 'chat'));
        g.appendChild(kpiCard(hrs, 'ساعات استقبال', 'وفّرها (تقدير 5 دقايق للمحادثة)', 'clock'));
      }).catch(function () {});
    })();

    var kpis = el('div', 'kpi-grid stagger');
    kpis.appendChild(kpiCard(td.length, 'النهارده', td.length ? (tdDone + ' مكتمل · ' + (td.length - tdDone) + ' متبقي') : 'لا توجد مواعيد اليوم', 'cal', { href: '#/appts' }));
    kpis.appendChild(kpiCard(upc.length, 'الجاية', 'خلال الأيام القادمة', 'clock', { href: '#/appts' }));
    var attnN = R.attnCount();
    kpis.appendChild(kpiCard(attnN, 'محتاجة رد', attnN ? 'رسائل بانتظار تدخل الفريق' : 'البوت متابع كل المحادثات', 'bell', { href: '#/chats', alert: attnN > 0 }));
    kpis.appendChild(kpiCard(st.convs.length, 'المحادثات', 'آخر المحادثات على واتساب', 'users', { href: '#/patients' }));
    box.appendChild(kpis);

    var cols = el('div', 'cols'); cols.style.marginTop = '18px'; box.appendChild(cols);
    var left = el('div', 'stack'); var right = el('div', 'stack'); cols.appendChild(left); cols.appendChild(right);

    var allBtn = el('a', 'btn ghost xs', 'كل الحجوزات'); allBtn.href = '#/appts';
    var tp = panel('جدول النهارده', allBtn, 'cal'); left.appendChild(tp);
    if (!td.length) {
      tp.appendChild(empty('مفيش حجوزات النهارده', 'أول ما البوت يحجز لمريض هتلاقيه هنا.', 'cal'));
    } else {
      renderTimeline(tp, td, c);
    }

    if (upc.length) {
      var up = panel('أقرب المواعيد الجاية', badge(String(upc.length), 'brand'), 'clock');
      left.appendChild(up);
      upc.slice(0, 4).forEach(function (a) {
        var r = el('button', 'item'); r.type = 'button';
        r.appendChild(avatar(a.patient_name || a.patient_phone, 'sm'));
        var g = el('div', 'grow');
        var t1 = el('div', 't1'); t1.appendChild(el('b', null, a.patient_name || ('+' + a.patient_phone))); t1.appendChild(el('small', 'muted', R.dayLabel(R.dayKey(a.starts_at)) + ' · ' + R.timeLabel(a.starts_at)));
        g.appendChild(t1);
        g.appendChild(el('div', 't2', [a.service, a.doctor].filter(Boolean).join(' — ')));
        r.appendChild(g);
        r.addEventListener('click', function () { openApptModal(a); });
        up.appendChild(r);
      });
    }

    var attn = st.convs.filter(function (x) { return x.needs_attention; });
    if (attn.length) {
      var ap = panel('محتاجة رد منك', badge(String(attn.length), 'warn'), 'bell'); right.appendChild(ap);
      var lst = el('div', 'list'); ap.appendChild(lst);
      attn.slice(0, 5).forEach(function (cv) {
        var it = el('button', 'item'); it.type = 'button'; it.appendChild(avatar(cv.patient_name || cv.phone));
        var g = el('div', 'grow'); var t1 = el('div', 't1'); t1.appendChild(el('b', null, R.who(cv))); t1.appendChild(el('small', 'muted', R.ago(cv.last_message_at))); g.appendChild(t1); g.appendChild(el('div', 't2', cv.last_text || '')); it.appendChild(g);
        it.appendChild(el('span', 'dot pulse'));
        it.addEventListener('click', function () { location.hash = '#/chats/' + encodeURIComponent(cv.phone); }); lst.appendChild(it);
      });
    }

    var steps = [
      [true, 'بيانات العيادة', 'الدكاترة والخدمات والمواعيد جاهزة.', null],
      [!!c.wa_phone_id, 'ربط واتساب العيادة', 'من غيره البوت مش هيستقبل رسايل المرضى.', ['اربط الرقم', '#/clinic']],
      [c.status === 'active', 'تفعيل الاشتراك', c.status === 'pending' ? 'اشترك عشان البوت يبدأ يرد على المرضى.' : c.status === 'limit' ? 'وصلت لحد المحادثات. جدد عشان البوت يرجع يرد.' : 'اشتراكك منتهي. جدده عشان البوت يرجع يرد.', ['الباقات', '#/billing']]
    ];
    var needs = steps.some(function (s) { return !s[0]; });
    if (needs && st.role !== 'staff') {
      var doneCount = steps.filter(function (s) { return s[0]; }).length;
      var cp = panel('جهّز عيادتك', badge(doneCount + ' / ' + steps.length, 'brand'), 'sparkles'); right.appendChild(cp);
      var mwrap = el('div'); mwrap.style.cssText = 'padding:12px 20px 0';
      var mt = el('div', 'meter'); var mi = el('i'); mi.style.width = Math.round(doneCount / steps.length * 100) + '%'; mt.appendChild(mi);
      mwrap.appendChild(mt); cp.appendChild(mwrap);
      var ul = el('ul', 'check'); cp.appendChild(ul);
      steps.forEach(function (s) {
        var li = el('li', s[0] ? 'done' : ''); var mk = el('span', 'mark'); if (s[0]) mk.appendChild(R.icon('check')); li.appendChild(mk);
        var d = el('div'); d.appendChild(el('b', null, s[1])); d.appendChild(el('span', null, s[2]));
        if (!s[0] && s[3]) { var a = el('a', 'btn sm soft', s[3][0]); a.href = s[3][1]; a.style.marginTop = '8px'; a.style.display = 'inline-flex'; d.appendChild(a); }
        li.appendChild(d); ul.appendChild(li);
      });
    }

    // Doctors available today
    var todayWeekday = new Date().toLocaleDateString('ar-EG', { timeZone: R.TZ, weekday: 'long' });
    var docsToday = st.doctors.filter(function (doc) { return !doc.days || doc.days.indexOf(todayWeekday) > -1; });
    if (docsToday.length) {
      var dp = panel('الدكاترة المتاحين اليوم', badge(String(docsToday.length), 'ok'), 'doctor');
      right.appendChild(dp);
      docsToday.forEach(function (doc) {
        var docCount = td.filter(function (a) { return a.doctor === doc.name; }).length;
        var it = el('div', 'item');
        it.appendChild(avatar(doc.name, 'sm'));
        var g = el('div', 'grow');
        g.appendChild(el('b', null, doc.name));
        g.appendChild(el('div', 't2', doc.specialty || 'كل التخصصات'));
        it.appendChild(g);
        it.appendChild(badge(docCount + ' حجز', docCount ? 'brand' : ''));
        dp.appendChild(it);
      });
    }

    if (!attn.length && !needs && !docsToday.length) {
      right.appendChild(panel('كله تمام', null, 'checkCircle')).appendChild(empty('مفيش حاجة محتاجة تدخلك', 'البوت شغال والمحادثات متابَعة.', 'checkCircle'));
    }
  } };

  // ================= CHATS =================
  var cf = 'all', cq = '';
  function parseHist(h) { try { var a = JSON.parse(h || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  V.chats = { title: 'المحادثات', render: function (box, phone) {
    var st = R.state;
    box.appendChild(pageH('المحادثات', 'كل رسايل المرضى مع البوت.', [refreshBtn()]));
    var split = el('div', 'split' + (phone ? ' chat-open' : '')); box.appendChild(split);
    var lp = el('section', 'panel pane-list'); split.appendChild(lp);
    var fl = el('div', 'filters'); lp.appendChild(fl);
    var attnTotal = st.convs.filter(function (c) { return c.needs_attention; }).length;
    var humanTotal = st.convs.filter(function (c) { return c.human_takeover; }).length;
    [['all', 'الكل (' + st.convs.length + ')'], ['attn', 'محتاجة رد (' + attnTotal + ')'], ['human', 'مع الفريق (' + humanTotal + ')']].forEach(function (f) {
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
        var q = cq.trim().toLowerCase(); return !q || (c.patient_name || '').toLowerCase().indexOf(q) > -1 || c.phone.indexOf(q) > -1;
      });
      if (!rows.length) { sc.appendChild(empty(st.convs.length ? 'مفيش نتايج' : 'لسه مفيش محادثات', st.convs.length ? 'جرب فلتر تاني.' : 'أول ما مريض يكلم البوت هتظهر هنا.', 'chat')); return; }
      rows.forEach(function (c) {
        var it = el('button', 'item' + (c.phone === phone ? ' on' : '')); it.type = 'button'; it.appendChild(avatar(c.patient_name || c.phone));
        var g = el('div', 'grow'); var t1 = el('div', 't1'); t1.appendChild(el('b', null, R.who(c))); t1.appendChild(el('small', 'muted', c.last_message_at ? R.ago(c.last_message_at) : '')); g.appendChild(t1);
        g.appendChild(el('div', 't2', c.last_text || '')); var cbb = R.branchBadge(c.branch_id); if (cbb) g.appendChild(cbb); it.appendChild(g);
        if (c.needs_attention) it.appendChild(el('span', 'dot pulse')); else if (c.human_takeover) it.appendChild(badge('الفريق', 'brand'));
        it.addEventListener('click', function () { location.hash = '#/chats/' + encodeURIComponent(c.phone); }); sc.appendChild(it);
      });
    }
    paintList();
    var cp = el('section', 'panel pane-chat'); split.appendChild(cp);
    var cv = phone && st.convs.filter(function (c) { return c.phone === phone; })[0];
    if (!cv) { cp.appendChild(empty('اختار محادثة', 'دوس على محادثة من القايمة عشان تشوفها.', 'chat')); return; }

    var h = el('div', 'chat-h');
    var back = el('button', 'btn ghost sm back', 'رجوع'); back.type = 'button'; back.addEventListener('click', function () { location.hash = '#/chats'; }); h.appendChild(back);
    h.appendChild(avatar(cv.patient_name || cv.phone));
    var g = el('div', 'grow'); g.appendChild(el('b', null, R.who(cv)));
    var ph = el('small', 'muted ltr', '+' + cv.phone); ph.style.display = 'block'; ph.style.textAlign = 'start'; g.appendChild(ph); h.appendChild(g);
    var pAppts = st.appts.filter(function (a) { return a.patient_phone === cv.phone; });
    if (pAppts.length) h.appendChild(badge(pAppts.length + ' حجز', 'brand'));
    if (cv.human_takeover) h.appendChild(badge('انت اللي بترد', 'brand'));
    var bkb = el('button', 'btn soft xs', 'احجزله'); bkb.type = 'button'; bkb.addEventListener('click', function () { R.x.openBook({ name: cv.patient_name || '', phone: '+' + cv.phone, branch: cv.branch_id }); }); h.appendChild(bkb);
    if (R.multiBranch()) {
      if (st.myBranch || st.role !== 'owner') { var cb0 = R.branchBadge(cv.branch_id) || (cv.branch_id ? badge(R.branchName(cv.branch_id), 'brand') : null); if (cb0) h.appendChild(cb0); }
      else {
        var bsel = el('select', 'br-mini'); bsel.setAttribute('aria-label', 'فرع المحادثة');
        R.activeBranches().forEach(function (b) { var o = el('option', null, b.name); o.value = b.id; if (b.id === cv.branch_id) o.selected = true; bsel.appendChild(o); });
        bsel.addEventListener('change', async function () {
          try { await R.update('conversations', { clinic_id: st.clinicId, phone: cv.phone }, { branch_id: bsel.value }); R.toast('اتنقلت المحادثة لفرع ' + R.branchName(bsel.value) + '.'); await R.loadLive(); R.rerender(); }
          catch (e) { R.toast(R.err(e)); }
        });
        h.appendChild(bsel);
      }
    }
    cp.appendChild(h);

    var ms = el('div', 'msgs scroll'); cp.appendChild(ms);
    var hist = parseHist(cv.history); if (!hist.length) ms.appendChild(empty('مفيش رسايل محفوظة', null, 'chat'));
    hist.forEach(function (m) { var bb = el('div', 'bubble ' + (m.role === 'user' ? 'in' : 'out')); if (m.media) { bb.appendChild(R.x.mediaNode(m.media)); if (m.content && !/^\[(مرفق|صورة|ملف|رسالة صوتية|فيديو)\]$/.test(m.content)) bb.appendChild(el('div', null, String(m.content))); } else bb.textContent = String(m.content || ''); ms.appendChild(bb); });
    setTimeout(function () { ms.scrollTop = ms.scrollHeight; }, 0);

    var f = el('div', 'chat-f'); cp.appendChild(f);
    var wa = el('a', 'btn sm', 'افتح واتساب وردّ'); wa.href = waLink(cv.phone); wa.target = '_blank'; wa.rel = 'noopener'; f.appendChild(wa);
    var tk = el('button', 'btn ghost sm', cv.human_takeover ? 'رجّع البوت يرد' : 'أنا هتولى الرد'); tk.type = 'button';
    tk.addEventListener('click', async function () {
      tk.disabled = true; try { var p = { human_takeover: !cv.human_takeover }; if (p.human_takeover) p.last_message_at = new Date().toISOString(); await R.update('conversations', { clinic_id: st.clinicId, phone: cv.phone }, p); await R.loadLive(); R.rerender(); R.toast(p.human_takeover ? 'البوت وقف رد على المحادثة دي.' : 'البوت رجع يرد.'); } catch (e) { R.toast(R.err(e)); tk.disabled = false; }
    }); f.appendChild(tk);
    if (cv.needs_attention) {
      var ok = el('button', 'btn soft sm', 'تمام، اتعاملت'); ok.type = 'button';
      ok.addEventListener('click', async function () { ok.disabled = true; try { await R.update('conversations', { clinic_id: st.clinicId, phone: cv.phone }, { needs_attention: false }); await R.loadLive(); R.rerender(); } catch (e) { R.toast(R.err(e)); ok.disabled = false; } });
      f.appendChild(ok);
    }
    if (cv.human_takeover) { var hnt = el('p', 'hint', 'البوت واقف على المحادثة دي لحد ما ترجعه.'); hnt.style.width = '100%'; f.appendChild(hnt); }

    if (st.clinic.wa_phone_id) {
      var fresh = cv.last_message_at && (Date.now() - new Date(cv.last_message_at).getTime()) < 24 * 3600e3;
      var cm = el('form', 'chat-f'); cm.style.alignItems = 'flex-end';
      var ta = el('textarea'); ta.rows = 2; ta.maxLength = 1500; ta.placeholder = 'اكتب ردك للمريض…'; ta.setAttribute('aria-label', 'رسالة'); ta.style.flex = '1'; ta.style.minWidth = '0'; ta.style.minHeight = '54px';
      var sd = el('button', 'btn sm', 'إرسال'); sd.type = 'submit'; sd.disabled = true; sd.appendChild(R.icon('send'));
      var fi = el('input'); fi.type = 'file'; fi.accept = 'image/jpeg,image/png,image/webp,application/pdf'; fi.style.display = 'none';
      var at = el('button', 'btn ghost sm', 'مرفق'); at.type = 'button'; at.setAttribute('aria-label', 'إرفاق صورة أو ملف'); at.appendChild(R.icon('plus'));
      at.addEventListener('click', function () { fi.click(); });
      fi.addEventListener('change', async function () {
        var file = fi.files && fi.files[0]; fi.value = ''; if (!file || sending) return;
        sending = true; sd.disabled = true; at.disabled = true; R.toast('بنرفع المرفق…');
        try {
          var oid = await R.x.sendMedia(cv.phone, file, ta.value.trim()); ta.value = '';
          var tries = 0; (function pl() { setTimeout(async function () {
            var r = await R.sb.from('outbox').select('status').eq('id', oid).single(); tries++;
            if (r.data && r.data.status === 'sent') { R.toast('اتبعتت.'); await R.loadLive(); R.rerender(); }
            else if (r.data && r.data.status === 'failed') { R.toast('المرفق ماتبعتش. جرب من واتساب.'); sending = false; at.disabled = false; sd.disabled = !ta.value.trim(); }
            else if (tries < 12) pl(); else { sending = false; at.disabled = false; sd.disabled = !ta.value.trim(); }
          }, 1500); })();
        } catch (e) { R.toast(/10 ميجا|مش مدعوم/.test(e.message || '') ? e.message : 'مقدرناش نبعت المرفق. جرب تاني.'); sending = false; at.disabled = false; sd.disabled = !ta.value.trim(); }
      });
      cm.appendChild(at); cm.appendChild(fi); cm.appendChild(ta); cm.appendChild(sd);
      var sending = false; ta.addEventListener('input', function () { sd.disabled = sending || !ta.value.trim(); });
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!sd.disabled) cm.requestSubmit(); } });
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
  var selDay = null, cancelArm = null, apView = 'list', apQ = '', apDoc = 'all', apStat = 'all';
  V.appts = { title: 'الحجوزات', render: function (box) {
    var st = R.state, c = R.effClinic();
    var seg = el('div', 'seg'); seg.style.width = 'auto';
    [['list', 'قائمة'], ['tl', 'الجدول']].forEach(function (v) {
      var b = el('button', null, v[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(apView === v[0]));
      b.addEventListener('click', function () { apView = v[0]; R.rerender(); }); seg.appendChild(b);
    });
    var nbk = el('button', 'btn sm', 'حجز جديد'); nbk.type = 'button'; nbk.addEventListener('click', function () { R.x.openBook({ date: selDay }); });
    box.appendChild(pageH('الحجوزات', 'المواعيد اللي البوت حجزها، وتقدر تضيف حجز بنفسك.', [seg, nbk, refreshBtn()]));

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

    var dayAll = st.appts.filter(function (a) { return R.dayKey(a.starts_at) === selDay; });
    var dayConfirmed = dayAll.filter(live).length;
    var dayCancelled = dayAll.length - dayConfirmed;

    var fb = el('div', 'filter-bar');
    var si = el('input'); si.type = 'search'; si.value = apQ; si.placeholder = 'ابحث باسم المريض أو الرقم أو الخدمة…'; si.setAttribute('aria-label', 'بحث في الحجوزات');
    fb.appendChild(si);
    var ds = el('select'); ds.setAttribute('aria-label', 'تصفية حسب الدكتور');
    var optAll = el('option', null, 'كل الدكاترة'); optAll.value = 'all'; ds.appendChild(optAll);
    R.doctorsAt(R.curBranch()).forEach(function (doc) { var o = el('option', null, doc.name); o.value = doc.name; if (apDoc === doc.name) o.selected = true; ds.appendChild(o); });
    fb.appendChild(ds);
    var ss = el('select'); ss.setAttribute('aria-label', 'تصفية حسب الحالة');
    [['all', 'كل الحالات'], ['live', 'مؤكد'], ['cancelled', 'ملغي']].forEach(function (x) { var o = el('option', null, x[1]); o.value = x[0]; if (apStat === x[0]) o.selected = true; ss.appendChild(o); });
    fb.appendChild(ss);
    box.appendChild(fb);

    var summary = el('div'); summary.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px';
    summary.appendChild(badge(R.dayLabel(selDay), 'brand'));
    summary.appendChild(badge('مؤكد: ' + dayConfirmed, 'ok'));
    if (dayCancelled) summary.appendChild(badge('ملغي: ' + dayCancelled, 'bad'));
    box.appendChild(summary);

    var p = panel(R.dayLabel(selDay), badge(String(dayAll.length), ''), 'cal'); box.appendChild(p);
    var listHost = el('div'); p.appendChild(listHost);

    function drawRows() {
      R.clear(listHost);
      var q = apQ.trim().toLowerCase();
      var rows = dayAll.filter(function (a) {
        if (apStat === 'live' && !live(a)) return false;
        if (apStat === 'cancelled' && live(a)) return false;
        if (apDoc !== 'all' && a.doctor !== apDoc) return false;
        if (!q) return true;
        return (a.patient_name || '').toLowerCase().indexOf(q) > -1 || String(a.patient_phone || '').indexOf(q) > -1 || (a.service || '').toLowerCase().indexOf(q) > -1;
      });
      if (!rows.length) {
        listHost.appendChild(empty('مفيش حجوزات في اليوم ده', dayAll.length ? 'جرب تغيير الفلتر أو البحث.' : 'الحجوزات اللي البوت بيعملها بتظهر هنا.', 'cal'));
        return;
      }
      if (apView === 'tl') {
        renderTimeline(listHost, rows.filter(live), c);
        if (!rows.filter(live).length) listHost.appendChild(empty('كل الحجوزات في اليوم ده ملغية', null, 'cal'));
        return;
      }
      rows.forEach(function (a) {
        var r = el('div', 'appt' + (live(a) ? '' : ' off'));
        r.appendChild(el('span', 'tm', R.timeLabel(a.starts_at)));
        var w = el('div', 'who');
        w.appendChild(el('b', null, a.patient_name || a.patient_phone));
        w.appendChild(el('span', null, [a.service, a.doctor].filter(Boolean).join(' — ')));
        var abb = R.branchBadge(a.branch_id); if (abb) w.appendChild(abb);
        w.style.cursor = 'pointer';
        w.addEventListener('click', function () { openApptModal(a); });
        r.appendChild(w);
        var ac = el('div', 'acts'); r.appendChild(ac);
        if (!live(a)) ac.appendChild(badge('ملغي', 'bad'));
        else {
          var det = el('button', 'btn soft sm', 'تفاصيل'); det.type = 'button';
          det.addEventListener('click', function () { openApptModal(a); }); ac.appendChild(det);
          var wa = el('a', 'btn ghost sm', 'واتساب'); wa.href = waLink(a.patient_phone); wa.target = '_blank'; wa.rel = 'noopener'; ac.appendChild(wa);
          var cb = el('button', 'btn danger sm', cancelArm === a.id ? 'أكيد؟ دوس تاني' : 'إلغاء'); cb.type = 'button';
          cb.addEventListener('click', async function () {
            if (cancelArm !== a.id) { cancelArm = a.id; drawRows(); return; }
            cb.disabled = true; try { await R.update('appointments', { id: a.id, clinic_id: st.clinicId }, { status: 'cancelled' }); cancelArm = null; await R.loadLive(); R.rerender(); R.toast('اتلغى الحجز.'); } catch (e) { R.toast(R.err(e)); cb.disabled = false; }
          }); ac.appendChild(cb);
        }
        listHost.appendChild(r);
      });
    }
    si.addEventListener('input', function () { apQ = si.value; drawRows(); });
    ds.addEventListener('change', function () { apDoc = ds.value; drawRows(); });
    ss.addEventListener('change', function () { apStat = ss.value; drawRows(); });
    drawRows();
  } };

  // ================= PATIENTS DIRECTORY =================
  var patQ = '', patF = 'all';
  V.patients = { title: 'المرضى', render: function (box) {
    var st = R.state;
    box.appendChild(pageH('دليل المرضى', 'كل المرضى اللي تواصلوا أو حجزوا مع العيادة.', [refreshBtn()]));
    var holder = el('div'); box.appendChild(holder);
    holder.appendChild(skelCards(3));

    Promise.all([
      R.sb.from('conversations').select('phone,patient_name,last_text,last_message_at,needs_attention,human_takeover,created_at').eq('clinic_id', st.clinicId).order('last_message_at', { ascending: false }).limit(500),
      R.sb.from('appointments').select('id,patient_phone,patient_name,service,doctor,starts_at,status').eq('clinic_id', st.clinicId).order('starts_at', { ascending: false }).limit(1000)
    ]).then(function (res) {
      if (!R.$('view') || !R.$('view').contains(holder)) return;
      R.clear(holder);
      var convs = res[0].data || [], appts = res[1].data || [];
      var map = {};
      function getP(phone) {
        if (!map[phone]) map[phone] = { phone: phone, name: '', lastMsg: '', lastAt: null, needs: false, human: false, appts: [] };
        return map[phone];
      }
      convs.forEach(function (c) {
        var p = getP(c.phone);
        if (c.patient_name) p.name = c.patient_name;
        p.lastMsg = c.last_text || '';
        p.lastAt = c.last_message_at || c.created_at;
        p.needs = !!c.needs_attention;
        p.human = !!c.human_takeover;
      });
      appts.forEach(function (a) {
        var p = getP(a.patient_phone);
        if (!p.name && a.patient_name) p.name = a.patient_name;
        p.appts.push(a);
      });
      var list = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
        var ta = a.lastAt ? new Date(a.lastAt).getTime() : (a.appts[0] ? new Date(a.appts[0].starts_at).getTime() : 0);
        var tb = b.lastAt ? new Date(b.lastAt).getTime() : (b.appts[0] ? new Date(b.appts[0].starts_at).getTime() : 0);
        return tb - ta;
      });

      var withAppts = list.filter(function (p) { return p.appts.some(live); }).length;
      var attnCount = list.filter(function (p) { return p.needs; }).length;
      var kpis = el('div', 'kpi-grid stagger');
      kpis.appendChild(kpiCard(list.length, 'إجمالي المرضى', 'مسجلين من واتساب والحجوزات', 'users'));
      kpis.appendChild(kpiCard(withAppts, 'مرضى بحجوزات', 'لديهم موعد مؤكد على الأقل', 'cal'));
      kpis.appendChild(kpiCard(attnCount, 'يحتاجون متابعة', 'محادثات بانتظار رد الفريق', 'bell', { alert: attnCount > 0 }));
      holder.appendChild(kpis);

      var lapsedDays = 90, lpHost = el('div'); holder.appendChild(lpHost);
      function paintLapsed() {
        R.clear(lpHost); var nowT = Date.now(), cut = nowT - lapsedDays * 864e5;
        var rows = list.map(function (q) {
          var vs = q.appts.filter(function (a) { return a.status !== 'cancelled' && a.status !== 'no_show'; });
          var fut = vs.some(function (a) { return new Date(a.starts_at).getTime() > nowT; });
          var past = vs.filter(function (a) { return new Date(a.starts_at).getTime() <= nowT; }).sort(function (a, b) { return new Date(b.starts_at) - new Date(a.starts_at); });
          return { q: q, fut: fut, last: past[0] || null, n: past.length };
        }).filter(function (r) { return !r.fut && r.last && new Date(r.last.starts_at).getTime() < cut; }).sort(function (a, b) { return new Date(a.last.starts_at) - new Date(b.last.starts_at); });
        var seg = el('div', 'seg');
        [[90, '3 شهور'], [180, '6 شهور']].forEach(function (o) { var b = el('button', null, o[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(o[0] === lapsedDays)); b.addEventListener('click', function () { lapsedDays = o[0]; paintLapsed(); }); seg.appendChild(b); });
        var lp = panel('مرضى انقطعوا', seg, 'users'); lp.style.marginTop = '18px'; lpHost.appendChild(lp);
        if (!rows.length) lp.appendChild(empty('مفيش مرضى منقطعين المدة دي', 'اللي زاروا قبل كده ومالهمش ميعاد جاي هيظهروا هنا.', 'users'));
        rows.slice(0, 40).forEach(function (r) {
          var it = el('div', 'item'); it.style.flexWrap = 'wrap'; var g = el('div', 'grow');
          g.appendChild(el('b', null, r.q.name || ('+' + r.q.phone)));
          g.appendChild(el('div', 'muted small', 'آخر زيارة ' + R.dateLong(r.last.starts_at) + (r.last.service ? ' · ' + r.last.service : '') + ' · ' + r.n + ' زيارة')); it.appendChild(g);
          var msg = 'أهلاً' + (r.q.name ? ' ' + r.q.name : '') + '، معاك ' + ((R.state.clinic || {}).name || 'العيادة') + '. وحشتنا زيارتك، تحب نحجزلك ميعاد؟';
          var wa = el('a', 'btn soft sm', 'ابعتله واتساب'); wa.href = waLink(r.q.phone) + '?text=' + encodeURIComponent(msg); wa.target = '_blank'; wa.rel = 'noopener'; it.appendChild(wa);
          lp.appendChild(it);
        });
      }
      paintLapsed();

      var p = panel('سجل المرضى', badge(String(list.length), 'brand'), 'users');
      p.style.marginTop = '18px';
      holder.appendChild(p);

      var fl = el('div', 'filters'); p.appendChild(fl);
      [['all', 'الكل'], ['booked', 'حجزوا موعد'], ['attn', 'محتاجة رد']].forEach(function (f) {
        var l = el('label', 'chip'); var i = el('input'); i.type = 'radio'; i.name = 'pf'; i.checked = patF === f[0];
        i.addEventListener('change', function () { patF = f[0]; draw(); });
        l.appendChild(i); l.appendChild(el('span', null, f[1])); fl.appendChild(l);
      });
      var sr = el('div', 'search'); var si = el('input'); si.type = 'search'; si.value = patQ; si.placeholder = 'ابحث باسم المريض أو رقم الموبايل…'; si.setAttribute('aria-label', 'بحث في المرضى');
      sr.appendChild(si); p.appendChild(sr);

      var tblHost = el('div'); p.appendChild(tblHost);

      function openPatientModal(pt) {
        var b = el('div', 'stack');
        var hd = el('div'); hd.style.cssText = 'display:flex;align-items:center;gap:12px';
        hd.appendChild(avatar(pt.name || pt.phone, 'lg'));
        var g = el('div', 'grow');
        g.appendChild(el('b', null, pt.name || ('+' + pt.phone)));
        var ph = el('div', 'muted small ltr', '+' + pt.phone); ph.style.textAlign = 'start'; g.appendChild(ph);
        hd.appendChild(g);
        if (pt.needs) hd.appendChild(badge('محتاجة رد', 'warn'));
        b.appendChild(hd);

        var apPanel = panel('سجل الحجوزات (' + pt.appts.length + ')', null, 'cal');
        if (!pt.appts.length) apPanel.appendChild(empty('لا توجد حجوزات مسجلة', 'تواصل عبر واتساب فقط.', 'cal'));
        pt.appts.slice(0, 12).forEach(function (a) {
          var it = el('div', 'item');
          var gg = el('div', 'grow');
          gg.appendChild(el('b', null, (a.service || 'كشف') + (a.doctor ? ' — ' + a.doctor : '')));
          gg.appendChild(el('div', 't2', R.dateLong(a.starts_at) + ' · ' + R.timeLabel(a.starts_at)));
          it.appendChild(gg);
          it.appendChild(live(a) ? badge('مؤكد', 'ok') : badge('ملغي', 'bad'));
          apPanel.appendChild(it);
        });
        b.appendChild(apPanel);

        var chatBtn = el('a', 'btn soft sm', 'فتح المحادثة');
        chatBtn.href = '#/chats/' + encodeURIComponent(pt.phone);
        chatBtn.addEventListener('click', R.closeModal);
        var wa = el('a', 'btn sm', 'واتساب');
        wa.href = waLink(pt.phone); wa.target = '_blank'; wa.rel = 'noopener';
        R.modal('ملف المريض', b, [chatBtn, wa]);
      }

      function draw() {
        R.clear(tblHost);
        var q = patQ.trim().toLowerCase();
        var rows = list.filter(function (pt) {
          if (patF === 'booked' && !pt.appts.some(live)) return false;
          if (patF === 'attn' && !pt.needs) return false;
          return !q || (pt.name || '').toLowerCase().indexOf(q) > -1 || pt.phone.indexOf(q) > -1;
        });
        if (!rows.length) {
          tblHost.appendChild(empty('مفيش مرضى مطابقين', 'جرب تغيير البحث أو الفلتر.', 'users'));
          return;
        }
        var wrap = el('div', 'table-wrap'); tblHost.appendChild(wrap);
        var tbl = el('table', 'tbl'); wrap.appendChild(tbl);
        var thead = el('thead'), hr = el('tr');
        ['المريض', 'الحجوزات', 'آخر موعد', 'آخر تواصل', 'إجراءات'].forEach(function (col) { hr.appendChild(el('th', null, col)); });
        thead.appendChild(hr); tbl.appendChild(thead);
        var tbody = el('tbody'); tbl.appendChild(tbody);
        rows.slice(0, 120).forEach(function (pt) {
          var tr = el('tr');
          var td1 = el('td');
          var row = el('div'); row.style.cssText = 'display:flex;align-items:center;gap:10px';
          row.appendChild(avatar(pt.name || pt.phone, 'sm'));
          var nm = el('div'); nm.appendChild(el('b', null, pt.name || ('+' + pt.phone)));
          var sub = el('div', 'muted small ltr', '+' + pt.phone); sub.style.textAlign = 'start'; nm.appendChild(sub);
          row.appendChild(nm); td1.appendChild(row); tr.appendChild(td1);

          var liveN = pt.appts.filter(live).length;
          var td2 = el('td'); td2.appendChild(badge(liveN + ' حجز', liveN ? 'brand' : '')); tr.appendChild(td2);

          var lastAp = pt.appts[0];
          var td3 = el('td', 'small', lastAp ? (R.dateLong(lastAp.starts_at) + (lastAp.service ? ' · ' + lastAp.service : '')) : '—');
          tr.appendChild(td3);

          var td4 = el('td', 'small muted', pt.lastAt ? R.ago(pt.lastAt) : '—');
          tr.appendChild(td4);

          var td5 = el('td');
          var act = el('div'); act.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
          var vb = el('button', 'btn soft xs', 'الملف'); vb.type = 'button';
          vb.addEventListener('click', function () { openPatientModal(pt); }); act.appendChild(vb);
          var cb = el('a', 'btn ghost xs', 'المحادثة'); cb.href = '#/chats/' + encodeURIComponent(pt.phone); act.appendChild(cb);
          td5.appendChild(act); tr.appendChild(td5);
          tbody.appendChild(tr);
        });
      }
      si.addEventListener('input', function () { patQ = si.value; draw(); });
      draw();
    }).catch(function () {
      R.clear(holder);
      holder.appendChild(empty('مقدرناش نحمّل البيانات', 'جرب تاني.', 'users'));
    });
  } };

  // ================= CLINIC & DOCTORS =================
  var WSTAT = { requested: 'استلمنا رقمك. حد من فريقنا هيتواصل معاك قريب عشان يأكد معاك الكود ويكمل الربط. خليك قريب من التليفون.', linking: 'بنكمل الربط دلوقتي، هيخلص خلال دقايق.', failed: 'حصلت مشكلة في الربط. هنكلمك نحلها.' };
  V.clinic = { title: 'العيادة', render: function (box) {
    var st = R.state, c = st.clinic;
    var eb = el('button', 'btn sm', 'تعديل بيانات العيادة'); eb.type = 'button';
    eb.appendChild(R.icon('edit'));
    eb.addEventListener('click', function () { R.stopPolling(); R.showSetup(true); });

    var hero = el('section', 'hero-card');
    var ht = el('div');
    ht.appendChild(el('h1', null, c.name || 'العيادة'));
    ht.appendChild(el('p', null, [c.specialty, c.address].filter(Boolean).join(' · ') || 'إدارة بيانات العيادة والأطباء والخدمات'));
    var hb = el('div', 'hero-badges');
    hb.appendChild(el('span', 'hero-pill', 'مساعد الاستقبال: ' + (c.bot_name || 'سلمى')));
    hb.appendChild(el('span', 'hero-pill', st.doctors.length + ' دكاترة · ' + st.services.length + ' خدمات'));
    if (c.wa_phone_id) hb.appendChild(el('span', 'hero-pill', 'واتساب مربوط'));
    ht.appendChild(hb);
    var ha = el('div'); ha.style.marginTop = '14px';
    var ebHero = el('button', 'btn sm'); ebHero.type = 'button'; ebHero.style.cssText = 'background:#fff;color:#0a2e2a';
    ebHero.appendChild(R.icon('edit')); ebHero.appendChild(el('span', null, 'تعديل البيانات'));
    ebHero.addEventListener('click', function () { R.stopPolling(); R.showSetup(true); });
    ha.appendChild(ebHero);
    ht.appendChild(ha);
    hero.appendChild(ht);

    var teamImg = el('img', 'hero-illu');
    teamImg.src = 'assets/medical-team.webp'; teamImg.alt = 'فريق أطباء العيادة';
    hero.appendChild(teamImg);
    box.appendChild(hero);

    var cols = el('div', 'cols'); box.appendChild(cols);
    var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);

    L.appendChild(R.x.branchPanel(panel));
    // Doctors cards panel
    var dp = panel('الدكاترة', badge(String(st.doctors.length), 'brand'), 'doctor');
    L.appendChild(dp);
    var dwrap = el('div', 'panel-b'); dp.appendChild(dwrap);
    var dgrid = el('div', 'cards-grid'); dwrap.appendChild(dgrid);
    var todayKey = R.dayKey(Date.now());
    R.doctorsAt(R.curBranch()).forEach(function (d) {
      var card = el('div', 'doc-card');
      var dh = el('div', 'doc-head');
      dh.appendChild(avatar(d.name, 'lg'));
      var dg = el('div', 'grow');
      dg.appendChild(el('h3', null, d.name));
      dg.appendChild(el('span', null, d.specialty || 'تخصص عام'));
      dh.appendChild(dg);
      var docTodayCount = st.appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) === todayKey && a.doctor === d.name; }).length;
      if (docTodayCount) dh.appendChild(badge(docTodayCount + ' اليوم', 'brand'));
      card.appendChild(dh);

      var dots = el('div', 'day-dots');
      var docDays = d.days ? String(d.days).split('،').map(function (s) { return s.trim(); }) : [];
      WEEKDAYS.forEach(function (wd) {
        var active = !docDays.length || docDays.indexOf(wd) > -1;
        dots.appendChild(el('span', 'day-dot' + (active ? ' on' : ''), wd));
      });
      card.appendChild(dots);

      var ob = el('button', 'btn ghost sm', 'إجازات الدكتور'); ob.type = 'button';
      card.appendChild(ob);

      var pnl = el('div', 'stack'); pnl.hidden = true; pnl.style.cssText = 'border-top:1px solid var(--line);padding-top:12px';
      card.appendChild(pnl);
      function loadOff() {
        R.sb.from('doctor_timeoff').select('id,off_date').eq('doctor_id', d.id).gte('off_date', new Date().toISOString().slice(0, 10)).order('off_date').then(function (r) {
          R.clear(pnl); pnl.appendChild(el('p', 'hint', 'الأيام اللي د. ' + d.name + ' مش موجود فيها. البوت مش هيحجز فيها.'));
          (r.data || []).forEach(function (o) {
            var row = el('div', 'item'); row.style.padding = '8px 4px';
            row.appendChild(el('div', 'grow small', R.dateLong(o.off_date + 'T12:00:00')));
            var x = el('button', 'btn danger xs', 'حذف'); x.type = 'button';
            x.addEventListener('click', async function () { await R.sb.from('doctor_timeoff').delete().eq('id', o.id); loadOff(); });
            row.appendChild(x); pnl.appendChild(row);
          });
          if (!(r.data || []).length) pnl.appendChild(el('p', 'muted small', 'مفيش إجازات جاية.'));
          var wr = el('div', 'copyrow'); var di = el('input'); di.type = 'date'; di.min = new Date().toISOString().slice(0, 10); di.style.minHeight = '36px'; wr.appendChild(di);
          var ab = el('button', 'btn sm', 'ضيف إجازة'); ab.type = 'button';
          ab.addEventListener('click', async function () {
            if (!di.value) { R.toast('اختار التاريخ.'); return; }
            var rr = await R.sb.from('doctor_timeoff').upsert({ clinic_id: st.clinicId, doctor_id: d.id, off_date: di.value }, { onConflict: 'doctor_id,off_date' });
            if (rr.error) { R.toast(R.err(rr.error)); return; } loadOff();
          }); wr.appendChild(ab); pnl.appendChild(wr);
        });
      }
      ob.addEventListener('click', function () { pnl.hidden = !pnl.hidden; if (!pnl.hidden) loadOff(); });
      dgrid.appendChild(card);
    });

    // Services table panel
    var sp = panel('الخدمات والأسعار', badge(String(st.services.length), ''), 'sparkles'); L.appendChild(sp);
    var tw = el('div', 'table-wrap'); sp.appendChild(tw);
    var tbl = el('table', 'tbl'); tw.appendChild(tbl);
    var thead = el('thead'), thr = el('tr');
    ['الخدمة', 'المدة', 'السعر'].forEach(function (col) { thr.appendChild(el('th', null, col)); });
    thead.appendChild(thr); tbl.appendChild(thead);
    var tbody = el('tbody'); tbl.appendChild(tbody);
    R.servicesAt(R.curBranch()).forEach(function (s) {
      var tr = el('tr');
      tr.appendChild(el('td', null, s.name));
      tr.appendChild(el('td', 'muted small', s.duration_min + ' دقيقة'));
      var pr = el('td'); pr.appendChild(el('b', null, s.price_egp != null ? s.price_egp + ' ج' : '—')); tr.appendChild(pr);
      tbody.appendChild(tr);
    });

    // Clinic details panel
    var p = panel('بيانات العيادة', eb, 'clinic'); Rr.appendChild(p);
    var ls = el('div', 'list'); p.appendChild(ls);
    [['العنوان', c.address], ['رقم العيادة', c.clinic_phone], ['المواعيد', c.hours_text], ['مساعد الاستقبال', c.bot_name]].forEach(function (x) {
      var it = el('div', 'item'); var g = el('div', 'grow'); g.appendChild(el('div', 't2', x[0])); g.appendChild(el('b', null, x[1] || '—')); it.appendChild(g); ls.appendChild(it);
    });
    if (c.maps_link) {
      var mi = el('div', 'item'); var mg = el('div', 'grow'); mg.appendChild(el('div', 't2', 'الخريطة'));
      var ma = el('a', 'link small', 'افتح الموقع على الخريطة'); ma.href = c.maps_link; ma.target = '_blank'; ma.rel = 'noopener';
      mg.appendChild(ma); mi.appendChild(mg); ls.appendChild(mi);
    }

    // booking poster
    (function () {
      var pp = panel('بوستر الحجز', null, 'chat'); Rr.appendChild(pp); var pb = el('div', 'panel-b stack'); pp.appendChild(pb);
      if (!c.wa_phone_id) { pb.appendChild(el('p', 'muted', 'هيظهر هنا بعد ما رقم الواتساب يتربط، وفيه QR يفتح محادثة البوت.')); return; }
      pb.appendChild(el('p', 'muted', 'بوستر للطباعة على مكتب الاستقبال. المريض يمسح الكود فيفتح محادثة مع بوت العيادة ويحجز.'));
      var pbtn = el('button', 'btn sm', 'افتح البوستر للطباعة'); pbtn.type = 'button'; pb.appendChild(pbtn);
      pbtn.addEventListener('click', async function () {
        pbtn.disabled = true;
        try {
          var r = await R.sb.from('wa_requests').select('phone').eq('clinic_id', st.clinicId).eq('status', 'connected').order('created_at', { ascending: false }).limit(1);
          var num = r.data && r.data[0] && String(r.data[0].phone || '').replace(/\D/g, '');
          if (num && num.charAt(0) === '0') num = '20' + num.slice(1);
          if (!num) { R.toast('رقم البوت لسه مش متسجّل. كلّم الدعم.'); pbtn.disabled = false; return; }
          if (!window.qrcode) await new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'assets/qrcode.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
          var url = 'https://wa.me/' + num + '?text=' + encodeURIComponent('أهلاً، عايز أحجز ميعاد');
          var q = window.qrcode(0, 'M'); q.addData(url); q.make();
          var svg = q.createSvgTag({ cellSize: 10, margin: 0, scalable: true });
          var esc = function (t) { return String(t).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
          var w = window.open('', '_blank');
          if (!w) { R.toast('المتصفح منع النافذة. اسمح بالنوافذ المنبثقة.'); pbtn.disabled = false; return; }
          w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>بوستر الحجز</title><style>body{font-family:Tahoma,Arial,sans-serif;text-align:center;margin:0;padding:48px 32px;color:#0a2e2a}h1{font-size:44px;margin:0 0 8px}h2{font-size:28px;margin:0 0 32px;font-weight:600}.qr{width:380px;height:380px;margin:0 auto 24px}.qr svg{width:100%;height:100%}p{font-size:24px;margin:8px 0}.n{direction:ltr;font-size:26px;font-weight:700;margin-top:18px}.f{margin-top:40px;font-size:16px;color:#5b706c}@media print{button{display:none}}</style></head><body><h1>' + esc(c.name || '') + '</h1><h2>احجز موعدك على واتساب</h2><div class="qr">' + svg + '</div><p>امسح الكود بكاميرا التليفون</p><p>وابعت رسالة، والمساعدة ' + esc(c.bot_name || 'سلمى') + ' هتحجزلك في ثواني</p><div class="n">+' + num + '</div><div class="f">مدعوم من رَدّ</div><button id="pb" style="margin-top:28px;font-size:18px;padding:10px 24px">اطبع</button></body></html>');
          w.document.close(); var pb = w.document.getElementById('pb'); if (pb) pb.addEventListener('click', function () { w.print(); });
        } catch (e) { R.toast('مقدرناش نفتح البوستر.'); }
        pbtn.disabled = false;
      });
    })();

    // WhatsApp connection panel
    var wp = panel('واتساب العيادة', badge(c.wa_phone_id ? 'مربوط' : 'غير مربوط', c.wa_phone_id ? 'ok' : 'warn'), 'chat'); Rr.appendChild(wp);
    var wb = el('div', 'panel-b stack'); wp.appendChild(wb);
    if (c.wa_phone_id) {
      var okBox = el('div', 'wa-step');
      okBox.appendChild(R.icon('checkCircle'));
      okBox.appendChild(el('span', null, 'الواتساب مربوط والبوت شغال ويرد على رسائل المرضى تلقائياً.'));
      wb.appendChild(okBox);
      return;
    }
    var info = el('div', 'skel'); wb.appendChild(info);
    R.sb.from('wa_requests').select('phone,status,created_at').eq('clinic_id', st.clinicId).order('created_at', { ascending: false }).limit(1).then(function (r) {
      var last = r.data && r.data[0]; R.clear(wb);
      if (last && last.status !== 'connected' && last.status !== 'failed') {
        var n = el('p', 'hint', 'الرقم: ' + last.phone); n.dir = 'auto';
        wb.appendChild(badge(last.status === 'requested' ? 'تم استلام الرقم' : 'جاري الربط', 'brand'));
        wb.appendChild(el('p', null, WSTAT[last.status] || ''));
        wb.appendChild(n);
        return;
      }
      if (last && last.status === 'failed') wb.appendChild(el('p', 'msg err', WSTAT.failed));
      R.waGuide(wb, st, function () { V.clinic.render(R.clear(R.$('view'))); });
    });
  } };

  // ================= BILLING =================
  var bPlan = null, bMonths = 1;
  var PNAME = { starter: 'الأساسية', pro: 'المتقدمة' };
  var PSTAT = { pending: ['بانتظار التأكيد', 'warn'], confirmed: ['اتأكد', 'ok'], approved: ['اتأكد', 'ok'], rejected: ['مرفوض', 'bad'] };
  function receipt(p, c) {
    var w = window.open('', '_blank'); if (!w) { R.toast('اسمح بالنوافذ المنبثقة عشان يفتح الإيصال.'); return; }
    function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
    var no = 'RD-' + String(p.id).padStart(5, '0'), dt = R.dateLong(p.confirmed_at || p.created_at);
    var rows = [['رقم الإيصال', no], ['التاريخ', dt], ['العيادة', c.name], ['الخدمة', 'اشتراك رَدّ — ' + (p.months === 12 ? 'سنة' : p.months + (p.months === 1 ? ' شهر' : ' شهور'))], ['طريقة الدفع', 'إنستاباي'], ['المرجع', p.reference || '—']];
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>' + no + '</title><style>body{font-family:system-ui,Tahoma,sans-serif;max-width:560px;margin:32px auto;padding:0 20px;color:#0b1f1c}h1{font-size:26px;margin:0;color:#0f766e}small{color:#5b6b67}table{width:100%;border-collapse:collapse;margin:24px 0}td{padding:10px 0;border-bottom:1px solid #dbe4e1}td:first-child{color:#5b6b67;width:38%}.t{font-size:22px;font-weight:700;display:flex;justify-content:space-between;padding:14px 0}button{margin-top:20px;padding:10px 18px;font:inherit}@media print{button{display:none}}</style><h1>رَدّ</h1><small>إيصال دفع</small><table>' +
      rows.map(function (r) { return '<tr><td>' + x(r[0]) + '</td><td>' + x(r[1]) + '</td></tr>'; }).join('') + '</table><div class="t"><span>المبلغ المدفوع</span><span>' + x(p.amount_egp) + ' جنيه</span></div><button id="pb">طباعة / حفظ PDF</button></html>');
    w.document.close(); var pb = w.document.getElementById('pb'); if (pb) pb.addEventListener('click', function () { w.print(); });
  }
  V.billing = { title: 'الاشتراك', render: function (box) {
    var st = R.state, c = st.clinic; box.appendChild(pageH('الاشتراك', 'مدة الاشتراك وسجل الدفع.'));
    var holder = el('div'); box.appendChild(holder); holder.appendChild(skelCards(2));
    Promise.all([R.loadPlans(), R.loadUsage().catch(function () { return null; }), R.sb.from('payments').select('id,plan,months,amount_egp,status,reference,created_at,confirmed_at').eq('clinic_id', st.clinicId).order('created_at', { ascending: false }).limit(8), R.sb.rpc('branch_pricing', { p_clinic: st.clinicId })]).then(function (res) {
      if (!R.$('view') || !R.$('view').contains(holder)) return;
      R.clear(holder); var plans = res[0], usage = res[1], pays = res[2].data || []; var bpr = res[3] && res[3].data || { extra_price: 700, active: R.activeBranches().length };
      bPlan = bPlan && plans.some(function (p) { return p.code === bPlan; }) ? bPlan : (plans.some(function (p) { return p.code === c.plan; }) ? c.plan : 'pro'); bMonths = 1;
      var firstPay = !pays.some(function (p) { return p.status === 'confirmed' || p.status === 'approved'; });
      var cols = el('div', 'cols'); holder.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);

      var s = panel('حالة الاشتراك', badge(c.status === 'pending' ? 'بانتظار الاشتراك' : c.status === 'active' ? 'شغال' : c.status === 'past_due' ? 'منتهي' : c.status === 'limit' ? 'وصل الحد' : 'موقوف', c.status === 'active' ? 'ok' : c.status === 'pending' ? 'warn' : 'bad'), 'shield'); Rr.appendChild(s);
      var sb = el('div', 'panel-b stack'); s.appendChild(sb);
      sb.appendChild(el('p', null, c.paid_until ? 'ينتهي في ' + R.dateLong(c.paid_until) : 'مفيش اشتراك مدفوع لسه.'));
      if (usage) {
        var pl = plans.filter(function (p) { return p.code === c.plan; })[0] || plans[0];
        [['محادثات الشهر ده', usage.patients_month, pl.patient_limit], ['الدكاترة', usage.doctors, 0], ['الفروع الشغالة', bpr.active || 1, pl.branch_limit || 1]].forEach(function (u) {
          var d = el('div'); var t = el('div', 't1'); t.style.display = 'flex'; t.style.justifyContent = 'space-between'; t.appendChild(el('span', null, u[0])); t.appendChild(el('b', null, u[1] + (u[2] ? ' / ' + u[2] : (u[0] === 'محادثات الشهر ده' ? '' : ' (مفتوح)')))); d.appendChild(t);
          if (u[2]) { var pct = Math.min(100, Math.round(u[1] / u[2] * 100)); var m = el('div', 'meter' + (pct >= 100 ? ' bad' : pct >= 80 ? ' warn' : '')); var i = el('i'); i.style.width = pct + '%'; m.appendChild(i); m.style.marginTop = '6px'; d.appendChild(m); }
          sb.appendChild(d);
        });
        if (usage.limit && !usage.hard && usage.over > 0) sb.appendChild(el('p', 'hint', 'عديت الحد بـ ' + usage.over + ' محادثة. البوت شغال، والزيادة المستحقة ' + usage.over_amount + ' ج (' + usage.overage_price + ' ج لكل 100 محادثة).'));
        else if (usage.limit && !usage.hard) sb.appendChild(el('p', 'hint', 'لو عديت الحد البوت بيكمل شغل، وكل 100 محادثة زيادة ' + (usage.overage_price || 0) + ' ج.'));
      }
      var hp = panel('سجل الدفع', null, 'card'); Rr.appendChild(hp);
      if (!pays.length) hp.appendChild(empty('مفيش مدفوعات لسه', null, 'card'));
      pays.forEach(function (p) {
        var it = el('div', 'item'); var g = el('div', 'grow'); g.appendChild(el('b', null, (PNAME[p.plan] || p.plan) + ' — ' + p.months + ' شهر')); g.appendChild(el('div', 't2', R.dateLong(p.created_at))); it.appendChild(g);
        it.appendChild(el('b', null, p.amount_egp + ' ج')); var sv = PSTAT[p.status] || [p.status, '']; it.appendChild(badge(sv[0], sv[1]));
        if (p.status === 'confirmed' || p.status === 'approved') { var rb = el('button', 'btn ghost sm', 'إيصال'); rb.type = 'button'; rb.addEventListener('click', function () { receipt(p, c); }); it.appendChild(rb); }
        hp.appendChild(it);
      });

      var pp = panel('اختار اشتراكك', null, 'sparkles'); L.appendChild(pp); var pb = el('div', 'panel-b'); pp.appendChild(pb);
      var list = el('div', 'plans'); pb.appendChild(list); var sum = el('div', 'sum'); pb.appendChild(sum);
      var FEAT = { starter: ['رد وحجز تلقائي على واتساب 24 ساعة، 7 أيام في الأسبوع', 'لوحة تحكم كاملة على موبايلك', 'تقارير الحجوزات والمحادثات', 'إدارة المواعيد والدكاترة والخدمات', 'تذكير تلقائي للمرضى قبل الميعاد', 'تحويل أي محادثة لفريقك بضغطة', 'حتى 500 محادثة في الشهر'], pro: ['كل مزايا الأساسية', 'محادثات بلا حدود، من غير ما تقلق من العدد', 'حسابات لفريق العيادة بصلاحيات لكل فرد', 'أولوية في الدعم والمتابعة', 'مناسبة للعيادات المزدحمة وتعدد الدكاترة'] };
      (function () { var sp = plans.filter(function (p) { return p.code === 'starter'; })[0], pp = plans.filter(function (p) { return p.code === 'pro'; })[0];
        if (sp && sp.patient_limit) FEAT.starter[FEAT.starter.length - 1] = 'حتى ' + sp.patient_limit + ' محادثة في الشهر';
        if (pp && pp.patient_limit) FEAT.pro[1] = 'حتى ' + pp.patient_limit + ' محادثة في الشهر' + (pp.overage_per_100_egp ? '، وأي زيادة ' + pp.overage_per_100_egp + ' ج لكل 100 محادثة' : ''); })();
      function paint() {
        R.clear(list);
        plans.forEach(function (p) {
          var l = el('label', 'plan'); var i = el('input'); i.type = 'radio'; i.name = 'plan'; i.checked = p.code === bPlan; i.addEventListener('change', function () { bPlan = p.code; paint(); }); l.appendChild(i);
          var bx = el('div', 'box');
          var hdr = el('div'); hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px';
          hdr.appendChild(el('b', null, p.name));
          var prb = el('span', 'pr'); if (offerOn(p)) { var oldp = el('s', 'was', p.regular_egp + ''); prb.appendChild(oldp); prb.appendChild(document.createTextNode(' ')); } prb.appendChild(document.createTextNode(planPrice(p) + ' ج / شهر')); hdr.appendChild(prb);
          if (offerOn(p)) { var ob = el('div', 'offer-b', 'عرض الإطلاق، السعر ده لغاية ' + offerDateAr(p) + ' وبعدها ' + p.regular_egp + ' ج / شهر'); bx.appendChild(hdr); bx.appendChild(ob); } else { bx.appendChild(hdr); }
          var ul = el('ul', 'feat'); (FEAT[p.code] || []).forEach(function (t) { ul.appendChild(el('li', null, t)); }); ul.appendChild(el('li', null, 'بتشمل ' + (p.branch_limit || 1) + (p.branch_limit > 1 ? ' فروع' : ' فرع') + '، وكل فرع زيادة ' + (bpr.extra_price || 700) + ' ج في الشهر')); bx.appendChild(ul);
          l.appendChild(bx); list.appendChild(l);
        });
        var cur = plans.filter(function (p) { return p.code === bPlan; })[0]; var dp = c.referral_discount_pct || 0, fee = firstPay ? (cur.setup_fee || 0) : 0, exN = Math.max(0, (bpr.active || 1) - (cur.branch_limit || 1)), exT = exN * (bpr.extra_price || 700), mo2 = Math.round((planPrice(cur) + exT) * (100 - dp) / 100); R.clear(sum);
        function srow(a, b, strong) { var r2 = el('div'); r2.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; r2.appendChild(el('span', null, a)); r2.appendChild(el(strong ? 'b' : 'span', null, b)); sum.appendChild(r2); }
        if (exN) srow('فروع زيادة (' + exN + ' × ' + (bpr.extra_price || 700) + ')', exT + ' ج'); srow(dp ? 'الاشتراك الشهري (بعد خصم ' + dp + '%)' : 'الاشتراك الشهري', mo2 + ' ج'); if (fee) { srow('رسوم التجهيز (مرة واحدة)', fee + ' ج'); } srow('الإجمالي', (mo2 + fee) + ' ج', true); if (fee) { var fn = el('p', 'hint', 'رسوم التجهيز بتتدفع مرة واحدة بس مع أول اشتراك، وبتغطي مراجعة بيانات عيادتك وربط واتساب وتجربة البوت. من الشهر الجاي بتدفع الاشتراك الشهري بس.'); fn.style.margin = '4px 0 0'; sum.appendChild(fn); }
      }
      paint();
      var steps = el('div', 'stack'); steps.style.marginTop = '12px'; pb.appendChild(steps);
      steps.appendChild(el('p', 'hint', '1. حوّل المبلغ على إنستاباي:'));
      var cr = el('div', 'copyrow'); var code = el('code', null, R.cfg.INSTAPAY); cr.appendChild(code); var cb = el('button', 'btn ghost sm', 'نسخ'); cb.type = 'button';
      cb.appendChild(R.icon('copy'));
      cb.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(R.cfg.INSTAPAY) : Promise.reject()).then(function () { R.toast('اتنسخ.'); }, function () { R.toast('انسخه يدوي.'); }); }); cr.appendChild(cb); steps.appendChild(cr);
      steps.appendChild(el('p', 'hint', '2. اكتب رقم العملية أو رقم الموبايل اللي حوّلت منه، وبعدين دوس "حوّلت". هنفعّل اشتراكك خلال ساعات.'));
      var ref = el('input'); ref.dir = 'ltr'; ref.maxLength = 60; ref.id = 'ref'; var rf = el('div', 'field'); var rl = el('label', null, 'رقم العملية / موبايل المحوِّل'); rl.htmlFor = 'ref'; rf.appendChild(rl); rf.appendChild(ref); steps.appendChild(rf);
      var go = el('button', 'btn block', 'حوّلت'); go.type = 'button'; steps.appendChild(go); var msg = el('p', 'msg'); steps.appendChild(msg);
      go.addEventListener('click', async function () {
        if (ref.value.trim().length < 4) { R.setMsg(msg, 'اكتب رقم العملية أو الموبايل.', 'err'); return; }
        var cur = plans.filter(function (p) { return p.code === bPlan; })[0]; go.disabled = true;
        var r = await R.sb.from('payments').insert({ clinic_id: st.clinicId, plan: bPlan, months: bMonths, amount_egp: Math.round((planPrice(cur) + Math.max(0, (bpr.active || 1) - (cur.branch_limit || 1)) * (bpr.extra_price || 700)) * (100 - (c.referral_discount_pct || 0)) / 100) + (firstPay ? (cur.setup_fee || 0) : 0), method: 'instapay', reference: ref.value.trim() });
        if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); go.disabled = false; return; }
        R.toast('وصلنا. هنفعّل اشتراكك قريب.'); V.billing.render(R.clear(R.$('view')));
      });
    }).catch(function (e) { try { console.error('billing', e && e.message); } catch (_) {} R.clear(holder); holder.appendChild(empty('مقدرناش نحمّل البيانات', 'جرب تاني.', 'card')); });
  } };

  // ================= STATS =================
  function barRows(host, rows) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    var g = el('div', 'bars'); host.appendChild(g);
    rows.forEach(function (r) { var d = el('div', 'bar-row'); d.appendChild(el('span', null, r[0])); var t = el('div', 'tr'), i = el('i'); i.style.width = Math.round(r[1] / mx * 100) + '%'; t.appendChild(i); d.appendChild(t); d.appendChild(el('b', null, String(r[1]))); g.appendChild(d); });
  }
  function svgTrendChart(appts) {
    var days = [];
    for (var i = 13; i >= 0; i--) days.push(R.dayKey(Date.now() - i * 864e5));
    var counts = days.map(function (dk) { return appts.filter(function (a) { return live(a) && R.dayKey(a.starts_at) === dk; }).length; });
    var W = 620, H = 190, pl = 12, pr = 12, pt = 14, pb = 26, n = days.length;
    var max = Math.max(4, Math.max.apply(null, counts));
    var step = (W - pl - pr) / n, bw = Math.min(24, step * 0.52);
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'الحجوزات اليومية خلال آخر 14 يوم');
    s.style.cssText = 'width:100%;height:auto;direction:ltr';
    function e(t, a) { var x = document.createElementNS(ns, t); Object.keys(a).forEach(function (k) { x.setAttribute(k, a[k]); }); s.appendChild(x); return x; }
    [0, 0.5, 1].forEach(function (f) {
      var y = pt + (H - pt - pb) * (1 - f);
      e('line', { x1: pl, x2: W - pr, y1: y, y2: y, stroke: 'var(--line)', 'stroke-width': 1 });
      var t = e('text', { x: W - pr, y: y - 4, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--muted)' });
      t.textContent = Math.round(max * f);
    });
    days.forEach(function (dk, idx) {
      var x = pl + step * idx + step / 2, val = counts[idx];
      var h1 = (H - pt - pb) * val / max, y1 = H - pb - h1;
      var rect = e('rect', { x: x - bw / 2, y: y1, width: bw, height: Math.max(h1, 2), rx: 4, fill: val ? 'var(--brand)' : 'var(--line)', opacity: val ? 0.88 : 0.45 });
      var tl = document.createElementNS(ns, 'title'); tl.textContent = dk + ': ' + val; rect.appendChild(tl);
      if (idx % 2 === 1 || idx === n - 1) {
        var lbl = e('text', { x: x, y: H - 7, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' });
        lbl.textContent = dk.slice(8) + '/' + dk.slice(5, 7);
      }
    });
    return s;
  }
  function svgDonut(botN, teamN) {
    var tot = botN + teamN || 1;
    var pct = Math.round((botN / tot) * 100);
    var r = 42, circ = 2 * Math.PI * r, dash = (botN / tot) * circ;
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 120 120'); s.style.cssText = 'width:116px;height:116px;flex:none';
    function e(t, a) { var x = document.createElementNS(ns, t); Object.keys(a).forEach(function (k) { x.setAttribute(k, a[k]); }); s.appendChild(x); return x; }
    e('circle', { cx: 60, cy: 60, r: r, fill: 'none', stroke: 'var(--surface-3)', 'stroke-width': 12 });
    e('circle', { cx: 60, cy: 60, r: r, fill: 'none', stroke: 'var(--brand)', 'stroke-width': 12, 'stroke-dasharray': dash + ' ' + circ, 'stroke-linecap': 'round', transform: 'rotate(-90 60 60)' });
    var tx = e('text', { x: 60, y: 65, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: 'var(--ink)' });
    tx.textContent = pct + '%';
    return s;
  }

  V.stats = { title: 'التقارير', render: function (box) {
    var st = R.state; box.appendChild(pageH('التقارير والإحصائيات', 'آخر 30 يوم'));
    var holder = el('div'); box.appendChild(holder); holder.appendChild(skelCards(4));
    var since = new Date(Date.now() - 30 * 864e5).toISOString();
    Promise.all([
      R.sb.from('appointments').select('service,doctor,starts_at,status,source').eq('clinic_id', st.clinicId).gte('starts_at', since).limit(2000),
      R.sb.from('conversations').select('needs_attention,human_takeover,created_at').eq('clinic_id', st.clinicId).gte('created_at', since).limit(2000)
    ]).then(function (res) {
      if (!R.$('view') || !R.$('view').contains(holder)) return; R.clear(holder);
      var ap = res[0].data || [], cv = res[1].data || [];
      var ok = ap.filter(live), canc = ap.length - ok.length;
      var botHandled = cv.filter(function (c) { return !c.needs_attention && !c.human_takeover; }).length;
      var bot = cv.length ? Math.round(botHandled / cv.length * 100) : 0;

      var kpis = el('div', 'kpi-grid stagger'); holder.appendChild(kpis);
      kpis.appendChild(kpiCard(ok.length, 'حجوزات', 'مواعيد مؤكدة آخر 30 يوم', 'cal'));
      kpis.appendChild(kpiCard(canc, 'ملغية', 'حجوزات تم إلغاؤها', 'x'));
      kpis.appendChild(kpiCard(cv.length, 'محادثات جديدة', 'مرضى تواصلوا عبر واتساب', 'chat'));
      kpis.appendChild(kpiCard(bot + '%', 'بوت لوحده', 'محادثات أتمّها البوت بالكامل', 'sparkles'));

      var cols = el('div', 'cols'); cols.style.marginTop = '18px'; holder.appendChild(cols);
      var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);

      var trp = panel('الحجوزات اليومية (آخر 14 يوم)', null, 'chart'); L.appendChild(trp);
      var cb = el('div', 'chart-wrap'); cb.appendChild(svgTrendChart(ap)); trp.appendChild(cb);

      var days = {}; ok.forEach(function (a) { var w = new Date(R.dayKey(a.starts_at) + 'T12:00:00Z').getUTCDay(); days[w] = (days[w] || 0) + 1; });
      var NM = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
      var dp = panel('أكتر الأيام ازدحامًا', null, 'cal'); L.appendChild(dp);
      if (!ok.length) dp.appendChild(empty('مفيش بيانات كفاية لسه.', null, 'cal'));
      else barRows(dp, NM.map(function (n, i) { return [n, days[i] || 0]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 7));

      var done = ok.filter(function (a) { return a.status === 'done'; }), ns = ok.filter(function (a) { return a.status === 'no_show'; });
      var atp = panel('الحضور والغياب (آخر 30 يوم)', null, 'users'); Rr.appendChild(atp);
      if (!done.length && !ns.length) atp.appendChild(empty('لسه مفيش بيانات.', 'افتح أي حجز عدّى ميعاده ودوس «حضر» أو «ما حضرش» عشان تظهر هنا.', 'users'));
      else {
        var lost = ns.reduce(function (t, a) { return t + priceOf(a.service); }, 0), rate = Math.round(ns.length / (done.length + ns.length) * 100);
        var ab2 = el('div', 'panel-b stack'); atp.appendChild(ab2);
        ab2.appendChild(el('div', null, 'حضروا: ' + done.length + ' · ما حضروش: ' + ns.length));
        ab2.appendChild(el('div', 'muted', 'نسبة الغياب ' + rate + '%' + (lost ? ' · إيراد ضايع تقريبي ' + egp(lost) : '')));
      }

      var bp = panel('كفاءة الرد الآلي', null, 'sparkles'); Rr.appendChild(bp);
      var bb = el('div', 'panel-b'); bb.style.cssText = 'display:flex;align-items:center;gap:20px;flex-wrap:wrap';
      bb.appendChild(svgDonut(botHandled, Math.max(0, cv.length - botHandled)));
      var blg = el('div', 'stack');
      blg.appendChild(el('div', null, 'بوت لوحده: ' + botHandled));
      blg.appendChild(el('div', 'muted', 'مع الفريق / تحتاج رد: ' + Math.max(0, cv.length - botHandled)));
      bp.appendChild(bb); bb.appendChild(blg);

      var sv = {}; ok.forEach(function (a) { var k = a.service || '—'; sv[k] = (sv[k] || 0) + 1; });
      var sp = panel('أكتر الخدمات حجزًا', null, 'chart'); Rr.appendChild(sp);
      var rows = Object.keys(sv).map(function (k) { return [k, sv[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
      if (!rows.length) sp.appendChild(empty('مفيش بيانات كفاية لسه.', null, 'chart')); else barRows(sp, rows);

      var dc = {}; ok.forEach(function (a) { if (a.doctor) dc[a.doctor] = (dc[a.doctor] || 0) + 1; });
      var docRows = Object.keys(dc).map(function (k) { return [k, dc[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
      if (docRows.length) {
        var docP = panel('توزيع الحجوزات على الدكاترة', null, 'doctor'); Rr.appendChild(docP);
        barRows(docP, docRows);
      }
    }).catch(function () { R.clear(holder); holder.appendChild(empty('مقدرناش نحمّل البيانات', null, 'chart')); });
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
    var st = R.state; box.appendChild(pageH('الإعدادات', 'تفضيلات النظام، الفريق، والبيانات.'));
    var cols = el('div', 'cols even'); box.appendChild(cols); var L = el('div', 'stack'), Rr = el('div', 'stack'); cols.appendChild(L); cols.appendChild(Rr);
    L.appendChild(R.x.pushPanel(panel));
    if (st.role !== 'staff') L.appendChild(R.x.followupPanel(panel));
    if (st.role !== 'staff') {
      var tp = panel('الفريق', null, 'users'); Rr.appendChild(tp); var tb = el('div', 'panel-b stack'); tp.appendChild(tb);
      tb.appendChild(el('p', 'hint', 'ضيف موظفين يتابعوا المحادثات والحجوزات من غير ما يشوفوا الاشتراك أو بيانات العيادة.'));
      var tl = el('div', 'list'); tb.appendChild(tl);
      var loadT = function () {
        R.sb.rpc('list_team', { p_clinic: st.clinicId }).then(function (r) {
          R.clear(tl); (r.data || []).forEach(function (m) {
            var it = el('div', 'item'); it.appendChild(avatar(m.full_name || m.email, 'sm'));
            var g = el('div', 'grow'); var e = el('b', null, m.role !== 'owner' && m.full_name ? m.full_name : m.email); if (!(m.role !== 'owner' && m.full_name)) e.dir = 'ltr'; g.appendChild(e); g.appendChild(el('div', 't2', m.role === 'owner' ? 'صاحب العيادة' : ['موظف', m.full_name, m.phone].filter(Boolean).join(' — '))); it.appendChild(g);
            if (m.role !== 'owner' && R.multiBranch()) {
              var ms = el('select', 'br-mini'); ms.setAttribute('aria-label', 'فرع الموظف');
              var o0 = el('option', null, 'كل الفروع'); o0.value = ''; ms.appendChild(o0);
              R.activeBranches().forEach(function (b) { var o = el('option', null, b.name); o.value = b.id; ms.appendChild(o); });
              ms.value = m.branch_id || '';
              ms.addEventListener('change', async function () { var rr = await R.sb.rpc('set_member_branch', { p_clinic: st.clinicId, p_user: m.user_id, p_branch: ms.value || null }); if (rr.error) { R.toast(R.err(rr.error)); loadT(); return; } R.toast('اتحفظ فرع الموظف.'); });
              it.appendChild(ms);
            }
            if (m.role !== 'owner') { var rm = el('button', 'btn danger xs', 'إزالة'); rm.type = 'button'; rm.addEventListener('click', async function () { if (!confirm('تشيل ' + m.email + '؟')) return; await R.sb.rpc('remove_member', { p_clinic: st.clinicId, p_user: m.user_id }); loadT(); }); it.appendChild(rm); }
            tl.appendChild(it);
          });
        });
      };
      loadT();
      var invBr = null;
      if (R.multiBranch()) { invBr = el('select'); var ob0 = el('option', null, 'الموظف يشوف كل الفروع'); ob0.value = ''; invBr.appendChild(ob0); R.activeBranches().forEach(function (b) { var o = el('option', null, 'الموظف في ' + b.name); o.value = b.id; invBr.appendChild(o); }); tb.appendChild(invBr); }
      var inv = el('button', 'btn', 'دعوة موظف'); inv.type = 'button'; tb.appendChild(inv); var invOut = el('div', 'stack'); tb.appendChild(invOut);
      inv.addEventListener('click', async function () {
        var r = await R.sb.rpc('create_invite', { p_clinic: st.clinicId, p_branch: invBr && invBr.value ? invBr.value : null });
        if (r.error) { R.toast(/pro only/.test(r.error.message || '') ? 'حسابات الموظفين متاحة في اشتراك المتقدمة.' : R.err(r.error)); return; }
        R.clear(invOut);
        var cr = el('div', 'copyrow'); cr.appendChild(el('code', null, r.data));
        var cp = el('button', 'btn ghost sm', 'نسخ'); cp.type = 'button';
        cp.addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(r.data).then(function () { R.toast('اتنسخ.'); }); });
        cr.appendChild(cp); invOut.appendChild(cr);
        invOut.appendChild(el('p', 'hint', 'الكود صالح 7 أيام ولمرة واحدة — الموظف يعمل حساب جديد من رابط التطبيق، وبعدين يدوس "عندي كود دعوة".'));
      });
    }
    if (st.role !== 'staff' && st.clinic && st.clinic.referral_code) {
      var rp = panel('ادعُ عيادة واحصل على خصم 10%', null, 'sparkles'); Rr.appendChild(rp); var rb2 = el('div', 'panel-b stack'); rp.appendChild(rb2);
      rb2.appendChild(el('p', 'hint', 'ابعت الرابط لأي عيادة. لما تشترك، بتاخد خصم 10% على دفعتك الجاية (لحد 40%).'));
      var link = location.origin + '/?ref=' + st.clinic.referral_code;
      var lr = el('div', 'copyrow'); var lc = el('code', null, link); lc.dir = 'ltr'; lc.style.overflowWrap = 'anywhere'; lr.appendChild(lc);
      var lb = el('button', 'btn ghost sm', 'نسخ'); lb.type = 'button'; lb.addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { R.toast('اتنسخ.'); }, function () { R.toast('انسخه يدوي.'); }); }); lr.appendChild(lb); rb2.appendChild(lr);
      var rs = el('p', 'muted small'); rb2.appendChild(rs);
      R.sb.rpc('referral_stats', { p_clinic: st.clinicId }).then(function (r) { if (r.data) rs.textContent = r.data.signed_up + ' عيادة سجّلت من رابطك، و' + r.data.rewarded + ' اشتركت.' + (st.clinic.referral_discount_pct ? ' خصمك الحالي ' + st.clinic.referral_discount_pct + '%.' : ''); });
    }
    var ap = panel('المظهر واللغة', null, 'gear'); L.appendChild(ap);
    var curT = 'light'; try { curT = localStorage.getItem('radd_theme') || 'light'; } catch (e) {}
    ap.appendChild(segGroup('الثيم', [['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']], curT, function (t) {
      try { localStorage.setItem('radd_theme', t); } catch (e) {}
      if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
    }));
    ap.appendChild(segGroup('اللغة', [['ar', 'العربية'], ['en', 'English']], R.lang, function (l) { if (l !== R.lang) R.setLang(l); }));

    var dp = panel('بياناتك', null, 'download'); L.appendChild(dp);
    [['تصدير الحجوزات', async function () { var r = await R.sb.from('appointments').select('patient_name,patient_phone,service,doctor,starts_at,status,source,created_at').eq('clinic_id', st.clinicId).order('starts_at', { ascending: false }).limit(5000); if (r.error) throw r.error; dl('appointments', r.data, [['patient_name', 'name'], ['patient_phone', 'phone'], ['service', 'service'], ['doctor', 'doctor'], ['starts_at', 'starts_at'], ['status', 'status'], ['source', 'source'], ['created_at', 'created_at']]); }],
      ['تصدير المرضى', async function () { var r = await R.sb.from('conversations').select('patient_name,phone,last_message_at,created_at').eq('clinic_id', st.clinicId).limit(5000); if (r.error) throw r.error; dl('patients', r.data, [['patient_name', 'name'], ['phone', 'phone'], ['last_message_at', 'last_message_at'], ['created_at', 'created_at']]); }]].forEach(function (x) {
      var r = el('div', 'set-row'); r.appendChild(el('span', null, x[0])); var b = el('button', 'btn ghost sm', 'CSV'); b.type = 'button'; b.appendChild(R.icon('download')); b.addEventListener('click', async function () { b.disabled = true; try { await x[1](); } catch (e) { R.toast(R.err(e)); } b.disabled = false; }); r.appendChild(b); dp.appendChild(r);
    });
    var lg = panel('قانوني', null, 'shield'); L.appendChild(lg);
    [['الشروط', 'terms.html'], ['الخصوصية', 'privacy.html'], ['حذف البيانات', 'data-deletion.html']].forEach(function (x) { var r = el('div', 'set-row'); r.appendChild(el('span', null, x[0])); var a = el('a', 'btn ghost sm', x[0]); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener'; r.appendChild(a); lg.appendChild(r); });

    var ac = panel('الحساب', null, 'user'); Rr.appendChild(ac); var body = el('div', 'panel-b stack'); ac.appendChild(body);
    var em = el('p', 'muted ltr'); em.style.textAlign = 'start'; em.textContent = '…'; body.appendChild(em);
    R.sb.auth.getUser().then(function (u) { if (u.data && u.data.user) em.textContent = u.data.user.email; });
    var f = el('form'); body.appendChild(f); var pw = el('input'); pw.type = 'password'; pw.id = 'npw2'; pw.minLength = 8; pw.autocomplete = 'new-password'; pw.dir = 'ltr'; pw.required = true;
    var fd = el('div', 'field'), lb = el('label', null, 'كلمة السر الجديدة'); lb.htmlFor = 'npw2'; fd.appendChild(lb); fd.appendChild(pw); fd.appendChild(el('p', 'hint', '8 حروف على الأقل.')); f.appendChild(fd);
    var sb = el('button', 'btn', 'حفظ كلمة السر'); sb.type = 'submit'; f.appendChild(sb); var ms = el('p', 'msg'); f.appendChild(ms);
    f.addEventListener('submit', async function (e) { e.preventDefault(); sb.disabled = true; var r = await R.sb.auth.updateUser({ password: pw.value }); if (r.error) { R.setMsg(ms, R.err(r.error), 'err'); sb.disabled = false; return; } pw.value = ''; R.setMsg(ms, 'اتغيرت كلمة السر.', 'ok'); sb.disabled = false; });
    var lo = el('button', 'btn danger', 'خروج'); lo.type = 'button'; lo.addEventListener('click', R.logout); body.appendChild(lo);

    if (st.role !== 'staff') {
      var dz = panel('حذف الحساب', null, 'trash'); Rr.appendChild(dz); var db = el('div', 'panel-b stack'); dz.appendChild(db);
      db.appendChild(el('p', 'muted', 'بيمسح عيادتك وكل بياناتها نهائيًا: الحجوزات والمحادثات والمرضى والدكاترة والخدمات وحسابات الموظفين. مينفعش نرجعها بعد كده.'));
      var dbtn = el('button', 'btn danger', 'حذف حسابي وبياناتي'); dbtn.type = 'button'; db.appendChild(dbtn);
      dbtn.addEventListener('click', function () {
        var bd = el('div', 'stack');
        bd.appendChild(el('p', null, 'هتتمسح عيادتك وكل بياناتها نهائيًا. لو متأكد اكتب كلمة «حذف» عشان تكمّل.'));
        var ci = el('input'); ci.type = 'text'; ci.id = 'delc'; ci.autocomplete = 'off'; ci.placeholder = 'حذف'; bd.appendChild(ci);
        var cm = el('p', 'msg'); bd.appendChild(cm);
        var no = el('button', 'btn ghost', 'إلغاء'); no.type = 'button'; no.addEventListener('click', R.closeModal);
        var yes = el('button', 'btn danger', 'تأكيد الحذف'); yes.type = 'button'; yes.disabled = true;
        ci.addEventListener('input', function () { yes.disabled = ci.value.trim() !== 'حذف'; });
        yes.addEventListener('click', async function () {
          yes.disabled = true; no.disabled = true; R.setMsg(cm, 'بنحذف…');
          var r = await R.sb.rpc('delete_my_account');
          if (r.error) { R.setMsg(cm, 'مقدرناش نحذف الحساب. جرب تاني أو كلمنا على واتساب.', 'err'); no.disabled = false; ci.dispatchEvent(new Event('input')); return; }
          try { await R.sb.auth.signOut(); } catch (e) {}
          location.hash = ''; location.reload();
        });
        R.modal('تأكيد حذف الحساب', bd, [no, yes]); ci.focus();
      });
    }
  } };
})();
