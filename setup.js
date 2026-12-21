(function () {
  'use strict';
  var R = window.R, el = R.el;
  var DAYS = [[6, 'السبت'], [0, 'الأحد'], [1, 'الإثنين'], [2, 'الثلاثاء'], [3, 'الأربعاء'], [4, 'الخميس'], [5, 'الجمعة']];
  var SPEC = ['أسنان', 'جلدية وتجميل', 'أطفال', 'نساء وتوليد', 'عظام', 'عيون', 'باطنة', 'أنف وأذن وحنجرة', 'مسالك بولية', 'مخ وأعصاب', 'قلب', 'علاج طبيعي'];
  var STEPS = ['العيادة', 'المواعيد', 'الدكاترة', 'الخدمات'];

  function F(label, node, hint) {
    var f = el('div', 'field'); var l = el('label', null, label); if (!node.id) node.id = 'f' + Math.random().toString(36).slice(2, 8); l.htmlFor = node.id;
    f.appendChild(l); f.appendChild(node); if (hint) f.appendChild(el('p', 'hint', hint)); return f;
  }
  function I(val, type, extra) { var i = el('input'); i.type = type || 'text'; i.value = val == null ? '' : val; if (extra) Object.keys(extra).forEach(function (k) { i[k] = extra[k]; }); return i; }
  function chip(text, checked, onchg) {
    var l = el('label', 'chip'); var c = el('input'); c.type = 'checkbox'; c.checked = !!checked; l.appendChild(c); l.appendChild(el('span', null, text));
    if (onchg) c.addEventListener('change', onchg); return l;
  }

  R.showSetup = function (edit) {
    var st = R.state, c = st.clinic || {};
    var d = {
      name: c.name || '', specialty: c.specialty || '', address: c.address || '', maps: c.maps_link || '', phone: c.clinic_phone || '', bot: c.bot_name || 'سلمى',
      days: c.open_days ? String(c.open_days).split(',').map(Number) : [6, 0, 1, 2, 3, 4],
      open: (c.open_time || '12:00').slice(0, 5), close: (c.close_time || '21:00').slice(0, 5), slot: c.slot_minutes || 30,
      doctors: st.doctors.length ? st.doctors.map(function (x) { return { name: x.name, specialty: x.specialty || '', days: x.days ? String(x.days).split('،').map(function (s) { return s.trim(); }) : [] }; }) : [{ name: '', specialty: '', days: [] }],
      services: st.services.length ? st.services.map(function (x) { return { name: x.name, price: x.price_egp, dur: x.duration_min }; }) : [{ name: '', price: '', dur: 30 }],
      extra: c.extra_info || '',
      branches: []
    };
    var step = 0, STEPS_ = edit ? STEPS : STEPS.concat(['الفروع']);
    var root = R.clear(R.$('root'));
    var wiz = el('div', 'wiz'); root.appendChild(wiz);
    var top = el('div', 'wiz-top'); wiz.appendChild(top);
    top.appendChild(R.logo('رَدّ'));
    var out = el('button', 'btn ghost sm', edit ? 'إلغاء' : 'خروج'); out.type = 'button';
    out.addEventListener('click', function () { if (edit) { R.startApp(); location.hash = '#/clinic'; } else R.logout(); });
    top.appendChild(out);

    if (!edit && !st.clinic && st.mode !== 'new') {
      var ch = el('div', 'anim-in'); wiz.appendChild(ch);
      var mode = st.mode === 'join' ? 'join' : 'choose';
      if (mode === 'choose') {
        ch.appendChild(el('h1', null, 'أهلاً بيك في رَدّ')); ch.appendChild(el('p', 'sub', 'اختار اللي ينطبق عليك:'));
        function card(t, desc, primary, ic, fn) {
          var b2 = el('button', 'choice' + (primary ? ' primary' : '')); b2.type = 'button';
          var icBox = el('span', 'choice-ic'); icBox.appendChild(R.icon(ic)); b2.appendChild(icBox);
          var txt = el('div'); txt.appendChild(el('b', null, t)); txt.appendChild(el('span', null, desc)); b2.appendChild(txt);
          b2.addEventListener('click', fn); ch.appendChild(b2);
        }
        card('سجّل عيادتك', 'بتجهّز البوت في حوالي 5 دقايق وبعدها تختار اشتراكك.', true, 'clinic', function () { st.mode = 'new'; R.showSetup(false); });
        card('انضم لعيادة موجودة', 'معاك كود دعوة من صاحب العيادة.', false, 'users', function () { st.mode = 'join'; R.showSetup(false); });
        return;
      }
      ch.appendChild(el('h1', null, 'الانضمام لعيادة')); ch.appendChild(el('p', 'sub', 'اكتب بياناتك والكود اللي صاحب العيادة بعته لك.'));
      var pnl = el('section', 'panel'); ch.appendChild(pnl);
      var fm = el('div', 'panel-b stack'); pnl.appendChild(fm);
      function fld(l, i) { var w = el('div', 'field'); var lb = el('label', null, l); lb.htmlFor = i.id; w.appendChild(lb); w.appendChild(i); fm.appendChild(w); }
      var jn = el('input'); jn.id = 'jn'; jn.maxLength = 80; jn.autocomplete = 'name'; fld('اسمك', jn);
      var jp = el('input'); jp.id = 'jp'; jp.type = 'tel'; jp.dir = 'ltr'; jp.maxLength = 20; jp.autocomplete = 'tel'; jp.placeholder = '01xxxxxxxxx'; fld('رقم موبايلك (اختياري)', jp);
      var jc = el('input'); jc.id = 'jc'; jc.dir = 'ltr'; jc.maxLength = 12; jc.autocapitalize = 'characters'; jc.placeholder = 'XXXXXXXX'; jc.style.letterSpacing = '2px'; fld('كود الدعوة', jc);
      var jm = el('p', 'msg'); fm.appendChild(jm);
      var go2 = el('button', 'btn block', 'انضم'); go2.type = 'button'; fm.appendChild(go2);
      var bk = el('button', 'link', 'رجوع'); bk.type = 'button'; bk.addEventListener('click', function () { st.mode = null; R.showSetup(false); }); fm.appendChild(bk);
      go2.addEventListener('click', async function () {
        if (jn.value.trim().length < 2) { R.setMsg(jm, 'اكتب اسمك.', 'err'); return; }
        if (jc.value.trim().length < 6) { R.setMsg(jm, 'اكتب كود الدعوة كامل.', 'err'); return; }
        go2.disabled = true; R.setMsg(jm, 'ثواني…');
        var r = await R.sb.rpc('join_clinic', { p_code: jc.value.trim(), p_name: jn.value.trim(), p_phone: jp.value.trim() || null });
        if (r.error) { R.setMsg(jm, 'الكود مش صحيح أو منتهي أو اتستخدم قبل كده. اطلب كود جديد من صاحب العيادة.', 'err'); go2.disabled = false; return; }
        st.mode = null; R.toast('اتضفت للعيادة.'); R.afterLogin();
      });
      return;
    }

    var steps = el('ol', 'steps'); wiz.appendChild(steps);
    var body = el('div'); wiz.appendChild(body);

    function draw() {
      R.clear(steps);
      STEPS_.forEach(function (s, i) { steps.appendChild(el('li', i < step ? 'done' : i === step ? 'on' : '', s)); });
      R.clear(body);
      body.classList.remove('anim-in');
      void body.offsetWidth;
      body.classList.add('anim-in');
      [s1, s2, s3, s4, s5][step]();
      window.scrollTo(0, 0);
    }
    function nav(form, last) {
      var n = el('div', 'nav');
      if (step > 0) { var b = el('button', 'btn ghost', 'رجوع'); b.type = 'button'; b.addEventListener('click', function () { step--; draw(); }); n.appendChild(b); }
      var nx = el('button', 'btn', last ? 'حفظ وإنهاء' : 'التالي'); nx.type = 'submit'; nx.id = 'nx'; n.appendChild(nx); form.appendChild(n);
    }
    function head(t, s) { body.appendChild(el('h1', null, t)); body.appendChild(el('p', 'sub', s)); }

    function s1() {
      head(edit ? 'تعديل بيانات العيادة' : 'عيادتك', 'البوت بيستخدم البيانات دي في ردوده.');
      var f = el('form'); body.appendChild(f);
      var pnl = el('section', 'panel'); f.appendChild(pnl);
      var pb = el('div', 'panel-b'); pnl.appendChild(pb);
      var n = I(d.name, 'text', { required: true, maxLength: 80 }), sp = I(d.specialty, 'text', { maxLength: 60, placeholder: 'مثلاً: أسنان، جلدية، أطفال' });
      var dl = el('datalist'); dl.id = 'spl'; SPEC.forEach(function (s) { var o = el('option'); o.value = s; dl.appendChild(o); }); sp.setAttribute('list', 'spl');
      var ad = I(d.address, 'text', { maxLength: 200 }), mp = I(d.maps, 'url', { placeholder: 'https://maps.google.com/…' }); mp.dir = 'ltr';
      var ph = I(d.phone, 'tel', { placeholder: '01xxxxxxxxx' }); ph.dir = 'ltr'; ph.inputMode = 'tel';
      var bt = I(d.bot, 'text', { maxLength: 30 });
      pb.appendChild(F('اسم العيادة', n)); pb.appendChild(F('التخصص', sp)); pb.appendChild(dl);
      pb.appendChild(F('العنوان', ad)); pb.appendChild(F('رابط الموقع على الخريطة (اختياري)', mp)); pb.appendChild(F('رقم العيادة', ph));
      pb.appendChild(F('اسم موظفة الاستقبال الذكية', bt, 'ده الاسم اللي المرضى هيشوفوه في الرد.'));
      nav(f);
      f.addEventListener('submit', function (e) { e.preventDefault(); d.name = n.value.trim(); d.specialty = sp.value.trim(); d.address = ad.value.trim(); d.maps = mp.value.trim(); d.phone = ph.value.trim(); d.bot = bt.value.trim() || 'سلمى'; step = 1; draw(); });
    }
    function s2() {
      head('مواعيد العمل', 'البوت مش هيحجز غير جوه المواعيد دي.');
      var f = el('form'); body.appendChild(f);
      var pnl = el('section', 'panel'); f.appendChild(pnl);
      var pb = el('div', 'panel-b'); pnl.appendChild(pb);
      var fs = el('div', 'field'); fs.appendChild(el('label', null, 'أيام العمل'));
      var cs = el('div', 'chips'); DAYS.forEach(function (x) { cs.appendChild(chip(x[1], d.days.indexOf(x[0]) > -1, function () { var i = d.days.indexOf(x[0]); if (i > -1) d.days.splice(i, 1); else d.days.push(x[0]); })); });
      fs.appendChild(cs); pb.appendChild(fs);
      var r = el('div', 'row2'); var o = I(d.open, 'time', { required: true }), c = I(d.close, 'time', { required: true }); o.dir = c.dir = 'ltr';
      r.appendChild(F('من', o)); r.appendChild(F('إلى', c)); pb.appendChild(r);
      var sl = el('select'); [15, 20, 30, 45, 60].forEach(function (m) { var op = el('option', null, m + ' دقيقة'); op.value = m; if (m === +d.slot) op.selected = true; sl.appendChild(op); });
      pb.appendChild(F('مدة الكشف الافتراضية', sl));
      var msg = el('p', 'msg'); pb.appendChild(msg);
      nav(f);
      f.addEventListener('submit', function (e) {
        e.preventDefault(); if (!d.days.length) { R.setMsg(msg, 'اختار يوم عمل واحد على الأقل.', 'err'); return; }
        if (o.value >= c.value) { R.setMsg(msg, 'ميعاد الإغلاق لازم يكون بعد الفتح.', 'err'); return; }
        d.open = o.value; d.close = c.value; d.slot = +sl.value; step = 2; draw();
      });
    }
    function s3() {
      head('الدكاترة', 'اضف كل دكتور واختار أيامه.');
      var f = el('form'); body.appendChild(f); var list = el('div'); f.appendChild(list);
      function paint() {
        R.clear(list);
        d.doctors.forEach(function (x, i) {
          var card = el('div', 'card-i'); list.appendChild(card);
          var n = I(x.name, 'text', { maxLength: 80 }); n.addEventListener('input', function () { x.name = n.value; });
          var s = I(x.specialty, 'text', { maxLength: 60 }); s.addEventListener('input', function () { x.specialty = s.value; });
          var r = el('div', 'row2');
          r.appendChild(F('اسم الدكتور', n)); r.appendChild(F('التخصص (اختياري)', s));
          card.appendChild(r);
          var cs = el('div', 'chips'); DAYS.forEach(function (dd) { cs.appendChild(chip(dd[1], x.days.indexOf(dd[1]) > -1, function () { var k = x.days.indexOf(dd[1]); if (k > -1) x.days.splice(k, 1); else x.days.push(dd[1]); })); });
          var fl = el('div', 'field'); fl.appendChild(el('label', null, 'أيام الدكتور (سيبها فاضية لو كل أيام العيادة)')); fl.appendChild(cs); card.appendChild(fl);
          if (d.doctors.length > 1) { var rm = el('button', 'rm', 'حذف الدكتور'); rm.type = 'button'; rm.addEventListener('click', function () { d.doctors.splice(i, 1); paint(); }); card.appendChild(rm); }
        });
      }
      paint();
      var add = el('button', 'btn ghost', '+ إضافة دكتور'); add.type = 'button'; add.addEventListener('click', function () { d.doctors.push({ name: '', specialty: '', days: [] }); paint(); }); f.appendChild(add);
      var msg = el('p', 'msg'); f.appendChild(msg); nav(f);
      f.addEventListener('submit', function (e) { e.preventDefault(); d.doctors = d.doctors.filter(function (x) { return x.name.trim(); }); if (!d.doctors.length) { d.doctors = [{ name: '', specialty: '', days: [] }]; R.setMsg(msg, 'اكتب اسم دكتور واحد على الأقل.', 'err'); paint(); return; } step = 3; draw(); });
    }
    function s4() {
      head('الخدمات والأسعار', 'البوت بيرد على المرضى بالأسعار دي.');
      var f = el('form'); body.appendChild(f); var list = el('div'); f.appendChild(list);
      function paint() {
        R.clear(list);
        d.services.forEach(function (x, i) {
          var card = el('div', 'card-i'); list.appendChild(card);
          var n = I(x.name, 'text', { maxLength: 80 }); n.addEventListener('input', function () { x.name = n.value; });
          card.appendChild(F('اسم الخدمة', n));
          var r = el('div', 'row2'); var p = I(x.price, 'number', { min: 0, inputMode: 'numeric' }); p.dir = 'ltr'; p.addEventListener('input', function () { x.price = p.value; });
          var du = I(x.dur, 'number', { min: 5, max: 240 }); du.dir = 'ltr'; du.addEventListener('input', function () { x.dur = du.value; });
          r.appendChild(F('السعر (جنيه)', p)); r.appendChild(F('المدة (دقيقة)', du)); card.appendChild(r);
          if (d.services.length > 1) { var rm = el('button', 'rm', 'حذف الخدمة'); rm.type = 'button'; rm.addEventListener('click', function () { d.services.splice(i, 1); paint(); }); card.appendChild(rm); }
        });
      }
      paint();
      var acts = el('div'); acts.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px';
      var add = el('button', 'btn ghost', '+ إضافة خدمة'); add.type = 'button'; add.addEventListener('click', function () { d.services.push({ name: '', price: '', dur: d.slot }); paint(); }); acts.appendChild(add);
      var imp = el('button', 'btn ghost', 'استيراد من Excel / CSV'); imp.type = 'button';
      var fi = el('input'); fi.type = 'file'; fi.accept = '.csv,.tsv,.txt,text/csv'; fi.hidden = true; f.appendChild(fi);
      imp.addEventListener('click', function () { fi.click(); });
      fi.addEventListener('change', function () {
        var file = fi.files && fi.files[0]; if (!file) return; var rd = new FileReader();
        rd.onload = function () {
          var lines = String(rd.result).replace(/^\uFEFF/, '').split(/\r?\n/).filter(function (l) { return l.trim(); }), rows = [];
          lines.forEach(function (l, i) {
            var sep = l.indexOf('\t') >= 0 ? '\t' : l.indexOf(';') >= 0 ? ';' : ',';
            var p = l.split(sep).map(function (x) { return x.replace(/^"|"$/g, '').trim(); }); if (!p[0]) return;
            var pr = (p[1] || '').replace(/[٠-٩]/g, function (d2) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d2); }).replace(/[^\d.]/g, ''), du = (p[2] || '').replace(/[٠-٩]/g, function (d2) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d2); }).replace(/[^\d]/g, '');
            if (i === 0 && p.length > 1 && pr === '' && /[a-zA-Z\u0600-\u06FF]/.test(p[1])) return;
            rows.push({ name: p[0].slice(0, 80), price: pr, dur: du ? +du : d.slot });
          });
          if (!rows.length) { R.toast('الملف فاضي أو شكله مش مظبوط.'); return; }
          d.services = d.services.filter(function (x) { return x.name.trim(); }).concat(rows.slice(0, 100)); paint(); R.toast('اتضاف ' + rows.length + ' خدمة. راجعهم.');
        };
        rd.readAsText(file); fi.value = '';
      });
      acts.appendChild(imp); f.appendChild(acts);
      f.appendChild(el('p', 'hint', 'الملف: عمود الاسم، وبعده السعر، وبعده المدة بالدقايق. من Excel اختار حفظ باسم ← CSV.'));
      var ex = el('textarea'); ex.rows = 3; ex.maxLength = 800; ex.value = d.extra; ex.placeholder = 'مثلاً: بنقبل فيزا، في جراج قدام العيادة…';
      var exp = el('section', 'panel'); exp.style.marginTop = '16px';
      var epb = el('div', 'panel-b'); epb.appendChild(F('معلومات تانية يعرفها البوت (اختياري)', ex)); exp.appendChild(epb); f.appendChild(exp);
      var msg = el('p', 'msg'); f.appendChild(msg); nav(f, edit);
      f.addEventListener('submit', async function (e) {
        e.preventDefault(); d.extra = ex.value.trim();
        var sv = d.services.filter(function (x) { return x.name.trim(); });
        if (!sv.length) { R.setMsg(msg, 'اكتب خدمة واحدة على الأقل.', 'err'); return; }
        d.services = sv;
        if (!edit) { step = 4; draw(); return; }
        var b = R.$('nx'); b.disabled = true; R.setMsg(msg, 'بنحفظ…');
        try { await save(d); await R.loadClinic(); if (edit) { R.toast('اتحفظت.'); } R.afterSetup(edit); }
        catch (er) { R.setMsg(msg, R.err(er), 'err'); b.disabled = false; }
      });
    }
    function s5() {
      head('الفروع', 'عندك فروع تانية؟ ضيفها هنا، أو دوس "حفظ وإنهاء" لو عيادتك فرع واحد.');
      var f = el('form'); body.appendChild(f); var list = el('div'); f.appendChild(list);
      var dn = d.doctors.map(function (x) { return x.name.trim(); }), sn = d.services.map(function (x) { return x.name.trim(); });
      function paint() {
        R.clear(list);
        d.branches.forEach(function (x, i) {
          var card = el('div', 'card-i'); list.appendChild(card);
          var n = I(x.name, 'text', { maxLength: 60, placeholder: 'مثلاً: فرع المعادي' }); n.addEventListener('input', function () { x.name = n.value; });
          var a = I(x.address, 'text', { maxLength: 200 }); a.addEventListener('input', function () { x.address = a.value; });
          var m = I(x.maps, 'url', { placeholder: 'https://maps.google.com/…' }); m.dir = 'ltr'; m.addEventListener('input', function () { x.maps = m.value; });
          var p = I(x.phone, 'tel'); p.dir = 'ltr'; p.addEventListener('input', function () { x.phone = p.value; });
          var r = el('div', 'row2'); r.appendChild(F('اسم الفرع', n)); r.appendChild(F('رقم الفرع (اختياري)', p)); card.appendChild(r);
          card.appendChild(F('العنوان', a)); card.appendChild(F('رابط الخريطة (اختياري)', m));
          var own = chip('مواعيد خاصة بالفرع ده', x.own, function () { x.own = !x.own; paint(); }); card.appendChild(own);
          if (x.own) {
            var rr = el('div', 'row2'); var o = I(x.open, 'time'), c2 = I(x.close, 'time'); o.dir = c2.dir = 'ltr';
            o.addEventListener('input', function () { x.open = o.value; }); c2.addEventListener('input', function () { x.close = c2.value; });
            rr.appendChild(F('من', o)); rr.appendChild(F('إلى', c2)); card.appendChild(rr);
            card.appendChild(el('p', 'hint', 'أيام العمل هي نفس أيام العيادة. تقدر تغيّرها بعد كده من صفحة العيادة.'));
          }
          var dc = el('div', 'chips'); dn.forEach(function (nm) { dc.appendChild(chip(nm, x.docs.indexOf(nm) > -1, function () { var k = x.docs.indexOf(nm); if (k > -1) x.docs.splice(k, 1); else x.docs.push(nm); })); });
          var fd = el('div', 'field'); fd.appendChild(el('label', null, 'الدكاترة في الفرع ده')); fd.appendChild(dc); card.appendChild(fd);
          var sc = el('div', 'chips'); sn.forEach(function (nm) { sc.appendChild(chip(nm, x.svcs.indexOf(nm) > -1, function () { var k = x.svcs.indexOf(nm); if (k > -1) x.svcs.splice(k, 1); else x.svcs.push(nm); })); });
          var fs2 = el('div', 'field'); fs2.appendChild(el('label', null, 'الخدمات في الفرع ده')); fs2.appendChild(sc); card.appendChild(fs2);
          var rm = el('button', 'rm', 'حذف الفرع'); rm.type = 'button'; rm.addEventListener('click', function () { d.branches.splice(i, 1); paint(); }); card.appendChild(rm);
        });
      }
      paint();
      var add = el('button', 'btn ghost', '+ إضافة فرع'); add.type = 'button';
      add.addEventListener('click', function () { if (d.branches.length >= 9) { R.toast('الحد الأقصى 10 فروع.'); return; } d.branches.push({ name: '', address: '', maps: '', phone: '', own: false, open: d.open, close: d.close, docs: dn.slice(), svcs: sn.slice() }); paint(); });
      f.appendChild(add);
      f.appendChild(el('p', 'hint', 'الاشتراك بيشمل فرع واحد في الأساسية و3 فروع في المتقدمة. كل فرع زيادة +700 ج في الشهر. المرضى بيكلموا نفس رقم الواتساب والبوت بيسألهم على الفرع.'));
      var msg = el('p', 'msg'); f.appendChild(msg); nav(f, true);
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        var bs = d.branches.filter(function (x) { return x.name.trim(); });
        for (var i = 0; i < bs.length; i++) { if (x0(bs[i])) { R.setMsg(msg, 'مواعيد فرع "' + bs[i].name + '": الإغلاق لازم يكون بعد الفتح.', 'err'); return; } }
        d.branches = bs; var b = R.$('nx'); b.disabled = true; R.setMsg(msg, 'بنحفظ…');
        try { await save(d); await R.loadClinic(); if (bs.length) await saveBranches(d); R.afterSetup(edit); }
        catch (er) { R.setMsg(msg, R.err(er), 'err'); b.disabled = false; }
      });
      function x0(x) { return x.own && (!x.open || !x.close || x.open >= x.close); }
    }
    draw();
  };

  // branches created in the wizard: runs after clinic/doctors/services are saved and reloaded
  async function saveBranches(d) {
    var sb = R.sb, st = R.state, id = st.clinicId, main = R.mainBranch();
    var ids = [];
    for (var i = 0; i < d.branches.length; i++) {
      var x = d.branches[i];
      var r = await sb.from('branches').insert({ clinic_id: id, name: x.name.trim(), address: x.address.trim() || null, maps_link: x.maps.trim() || null, phone: x.phone.trim() || null,
        open_days: x.own ? d.days.join(',') : null, open_time: x.own ? x.open : null, close_time: x.own ? x.close : null, sort: i + 1 }).select('id').single();
      if (r.error) throw r.error; ids.push(r.data.id);
    }
    var all = [main.id].concat(ids);
    var dr = [];
    st.doctors.forEach(function (doc) {
      var at = [main.id]; d.branches.forEach(function (x, i) { if (x.docs.indexOf(doc.name) > -1) at.push(ids[i]); });
      if (at.length !== all.length) at.forEach(function (b) { dr.push({ doctor_id: doc.id, branch_id: b }); });
    });
    if (dr.length) { var q = await sb.from('doctor_branches').insert(dr); if (q.error) throw q.error; }
    for (var k = 0; k < st.services.length; k++) {
      var sv = st.services[k], at2 = [main.id]; d.branches.forEach(function (x, i) { if (x.svcs.indexOf(sv.name) > -1) at2.push(ids[i]); });
      if (at2.length !== all.length) { var u = await sb.from('services').update({ branch_ids: at2 }).eq('id', sv.id); if (u.error) throw u.error; }
    }
    await R.loadClinic();
  }

  async function save(d) {
    var sb = R.sb, st = R.state;
    if (!st.clinicId) {
      var r = await sb.rpc('register_clinic', { p_name: d.name, p_specialty: d.specialty, p_ref: (function () { try { return localStorage.getItem('radd_ref') || null; } catch (e) { return null; } })() }); if (r.error) throw r.error;
      var m = await sb.from('clinic_members').select('clinic_id').limit(1); if (m.error || !m.data.length) throw (m.error || new Error('x')); st.clinicId = m.data[0].clinic_id;
    }
    var id = st.clinicId;
    var names = DAYS.filter(function (x) { return d.days.indexOf(x[0]) > -1; }).map(function (x) { return x[1]; });
    var u = await sb.from('clinics').update({ name: d.name, specialty: d.specialty, bot_name: d.bot, address: d.address, maps_link: d.maps || null, clinic_phone: d.phone, open_days: d.days.join(','), open_time: d.open, close_time: d.close, slot_minutes: d.slot, hours_text: names.join('، ') + ' من ' + d.open + ' إلى ' + d.close, extra_info: d.extra }).eq('id', id);
    if (u.error) throw u.error;
    // keep branch assignments across the delete + re-insert (matched by name)
    var keepD = {}, keepS = {};
    (st.doctors || []).forEach(function (o) { var l = (st.docBr || {})[o.id]; if (l && l.length) keepD[o.name.trim()] = l.slice(); });
    (st.services || []).forEach(function (o) { if (o.branch_ids && o.branch_ids.length) keepS[o.name.trim()] = o.branch_ids.slice(); });
    var x = await sb.from('doctors').delete().eq('clinic_id', id); if (x.error) throw x.error;
    x = await sb.from('doctors').insert(d.doctors.map(function (o) { return { clinic_id: id, name: o.name.trim(), specialty: o.specialty.trim() || null, days: o.days.join('، ') || null }; })).select('id,name'); if (x.error) throw x.error;
    var dbr = []; (x.data || []).forEach(function (o) { (keepD[o.name.trim()] || []).forEach(function (b) { dbr.push({ doctor_id: o.id, branch_id: b }); }); });
    if (dbr.length) { var q = await sb.from('doctor_branches').insert(dbr); if (q.error) throw q.error; }
    x = await sb.from('services').delete().eq('clinic_id', id); if (x.error) throw x.error;
    x = await sb.from('services').insert(d.services.map(function (o) { return { clinic_id: id, name: o.name.trim(), price_egp: o.price === '' ? null : +o.price, duration_min: +o.dur || d.slot, branch_ids: keepS[o.name.trim()] || null }; })); if (x.error) throw x.error;
  }
})();
