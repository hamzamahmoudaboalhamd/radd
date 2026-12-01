/* Illustrated WhatsApp connection guide (clinic side). Drawings are original simplified mock-ups, not Meta screenshots. */
(function () {
  'use strict';
  var R = window.R;
  var el = function (t, c, x) { return R.el(t, c, x); };

  var C = { chrome: '#e9edf1', bar: '#d5dbe1', page: '#f4f6f8', card: '#ffffff', line: '#d3d9df', ink: '#1c2b33', soft: '#7b8a94', blue: '#2f6fed', hi: '#f0b44c', hiInk: '#7a4a00', brand: '#0f766e' };
  var FONT = 'font-family="Segoe UI, Tahoma, Arial, sans-serif"';

  function frame(url, inner) {
    return '<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" role="img" ' + FONT + '>' +
      '<rect x="1" y="1" width="638" height="258" rx="14" fill="' + C.page + '" stroke="' + C.line + '" stroke-width="2"/>' +
      '<path d="M1 15a14 14 0 0 1 14-14h610a14 14 0 0 1 14 14v26H1z" fill="' + C.chrome + '"/>' +
      '<circle cx="22" cy="21" r="5" fill="#ef6b5f"/><circle cx="40" cy="21" r="5" fill="#f5bd4f"/><circle cx="58" cy="21" r="5" fill="#62c655"/>' +
      '<rect x="84" y="10" width="520" height="22" rx="11" fill="#fff" stroke="' + C.bar + '"/>' +
      '<text x="100" y="25" font-size="12" fill="' + C.soft + '" direction="ltr">' + url + '</text>' +
      inner + '</svg>';
  }
  // highlight ring + Arabic callout
  function ring(x, y, w, h, label, lx, ly) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="9" fill="none" stroke="' + C.hi + '" stroke-width="3" stroke-dasharray="7 4"/>' +
      (label ? '<g transform="translate(' + lx + ' ' + ly + ')"><rect x="-52" y="-14" width="104" height="26" rx="13" fill="' + C.hi + '"/><text x="0" y="4" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.hiInk + '" direction="rtl">' + label + '</text></g>' : '');
  }
  function btn(x, y, w, h, t, fill) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="' + (fill || C.blue) + '"/><text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 4.5) + '" text-anchor="middle" font-size="13" font-weight="600" fill="#fff">' + t + '</text>';
  }
  function line(x, y, w) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="8" rx="4" fill="' + C.bar + '"/>'; }
  function field(x, y, w, label, val, rtl) {
    return '<text x="' + x + '" y="' + (y - 7) + '" font-size="11.5" fill="' + C.soft + '">' + label + '</text>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="32" rx="7" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="' + (x + 12) + '" y="' + (y + 21) + '" font-size="13" fill="' + C.ink + '"' + (rtl ? ' direction="rtl" text-anchor="end" x="' + (x + w - 12) + '"' : '') + '>' + val + '</text>';
  }

  function mock1() {
    return frame('business.facebook.com',
      '<rect x="14" y="52" width="150" height="194" rx="8" fill="#fff" stroke="' + C.line + '"/>' + line(28, 70, 90) + line(28, 92, 70) + line(28, 114, 100) + line(28, 136, 60) +
      '<rect x="190" y="62" width="436" height="176" rx="10" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="408" y="104" text-anchor="middle" font-size="19" font-weight="700" fill="' + C.ink + '">Create a business portfolio</text>' +
      line(250, 122, 316) + line(290, 140, 236) +
      btn(338, 174, 140, 36, 'Create') + ring(330, 166, 156, 52, 'اضغط هنا', 408, 242));
  }
  function mock2() {
    return frame('business.facebook.com / settings',
      '<rect x="14" y="52" width="190" height="194" rx="8" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="30" y="78" font-size="13" font-weight="700" fill="' + C.ink + '">Users</text>' +
      '<text x="30" y="104" font-size="13" font-weight="700" fill="' + C.ink + '">Accounts</text>' +
      '<text x="46" y="128" font-size="12.5" fill="' + C.soft + '">Pages</text>' +
      '<text x="46" y="150" font-size="12.5" fill="' + C.soft + '">Ad accounts</text>' +
      '<rect x="36" y="162" width="160" height="26" rx="6" fill="#e6efff"/><text x="46" y="180" font-size="12.5" font-weight="700" fill="' + C.blue + '">WhatsApp accounts</text>' +
      ring(32, 158, 168, 34, '', 0, 0) +
      '<text x="226" y="82" font-size="16" font-weight="700" fill="' + C.ink + '">WhatsApp accounts</text>' +
      btn(520, 62, 90, 32, '+ Add') + ring(512, 56, 106, 44, 'اضغط Add', 565, 116) +
      '<rect x="300" y="138" width="304" height="76" rx="9" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="316" y="164" font-size="12.5" fill="' + C.soft + '">Connect existing account</text>' +
      '<rect x="308" y="176" width="288" height="30" rx="6" fill="#e6efff"/><text x="318" y="196" font-size="12.5" font-weight="700" fill="' + C.blue + '">Create a new WhatsApp business account</text>' +
      '');
  }
  function mock3() {
    var boxes = ''; for (var i = 0; i < 6; i++) boxes += '<rect x="' + (360 + i * 40) + '" y="190" width="32" height="38" rx="7" fill="#fff" stroke="' + C.line + '"/><text x="' + (376 + i * 40) + '" y="215" text-anchor="middle" font-size="16" fill="' + C.soft + '">•</text>';
    return frame('business.facebook.com / whatsapp manager',
      '<rect x="60" y="56" width="520" height="192" rx="12" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="84" y="84" font-size="15" font-weight="700" fill="' + C.ink + '">Add phone number</text>' +
      field(84, 112, 230, 'Display name', 'اسم عيادتك', true) + field(84, 170, 230, 'Phone number', '+20 1x xxxx xxxx') +
      ring(78, 104, 242, 50, '', 0, 0) + ring(78, 162, 242, 50, '', 0, 0) +
      '<text x="360" y="178" font-size="11.5" fill="' + C.soft + '">Verification code</text>' + boxes);
  }
  function mock4(id) {
    return frame('business.facebook.com / settings / partners',
      '<rect x="110" y="54" width="420" height="196" rx="12" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="132" y="82" font-size="15" font-weight="700" fill="' + C.ink + '">Add a partner</text>' +
      '<text x="132" y="108" font-size="11.5" fill="' + C.soft + '">Partner\'s Business ID</text>' +
      '<rect x="132" y="114" width="376" height="32" rx="7" fill="#fff" stroke="' + C.line + '"/><text x="146" y="135" font-size="14" font-weight="700" fill="' + C.ink + '" direction="ltr">' + id + '</text>' +
      ring(126, 108, 388, 44, 'رقم رَدّ', 320, 100) +
      '<rect x="132" y="162" width="376" height="34" rx="7" fill="#f4f6f8" stroke="' + C.line + '"/>' +
      '<rect x="144" y="171" width="16" height="16" rx="4" fill="' + C.blue + '"/><path d="M148 179l3 3 6-7" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<text x="170" y="184" font-size="12.5" fill="' + C.ink + '">Your WhatsApp account — Manage (Full control)</text>' +
      ring(130, 158, 380, 42, 'فعّل الخيار', 240, 222) +
      btn(412, 206, 96, 30, 'Assign'));
  }
  function mock5() {
    return frame('…/whatsapp_manager/phone_numbers?business_id=…&asset_id=<tspan font-weight="700" fill="' + C.ink + '">1234567890123456</tspan>',
      '<rect x="14" y="52" width="150" height="194" rx="8" fill="#fff" stroke="' + C.line + '"/>' + line(28, 70, 90) + line(28, 92, 70) +
      '<rect x="28" y="112" width="122" height="24" rx="6" fill="#e6efff"/><text x="38" y="129" font-size="12" font-weight="700" fill="' + C.blue + '">Phone numbers</text>' + line(28, 154, 80) +
      '<rect x="190" y="62" width="436" height="176" rx="10" fill="#fff" stroke="' + C.line + '"/>' +
      '<text x="208" y="92" font-size="15" font-weight="700" fill="' + C.ink + '">Phone numbers</text>' +
      '<rect x="208" y="110" width="400" height="44" rx="8" fill="#f4f6f8" stroke="' + C.line + '"/><text x="224" y="137" font-size="13" fill="' + C.ink + '" direction="ltr">+20 1x xxxx xxxx</text>' +
      '<rect x="520" y="122" width="72" height="20" rx="10" fill="#dcfce7"/><text x="556" y="136" text-anchor="middle" font-size="11" font-weight="700" fill="#15803d">Connected</text>' +
      '<rect x="84" y="3" width="520" height="36" rx="6" fill="none"/>' +
      '<rect x="428" y="8" width="168" height="26" rx="8" fill="none" stroke="' + C.hi + '" stroke-width="3" stroke-dasharray="7 4"/>' +
      '<g transform="translate(400 200)"><rect x="-190" y="-15" width="380" height="30" rx="15" fill="' + C.hi + '"/><text x="0" y="5" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + C.hiInk + '" direction="rtl">الرقم الطويل بعد asset_id= هو الـ WABA ID</text></g>');
  }

  var STEPS = [
    { t: 'اعمل حساب Business للعيادة', d: 'ادخل على business.facebook.com بحساب فيسبوك صاحب العيادة. لو مفيش حساب Business، اضغط Create a business portfolio واكتب اسم العيادة.', svg: mock1, link: ['افتح business.facebook.com', 'https://business.facebook.com'] },
    { t: 'اعمل حساب واتساب للأعمال', d: 'من Settings ← Accounts ← WhatsApp accounts اضغط Add، واختار Create a new WhatsApp business account.', svg: mock2 },
    { t: 'ضيف رقم العيادة', d: 'اكتب اسم العيادة والرقم، وهيجيلك كود تأكيد. الأفضل شريحة جديدة. لو الرقم عليه واتساب عادي أو واتساب بيزنس، امسح الحساب منه الأول، وهتفقد المحادثات القديمة على الرقم ده.', svg: mock3 },
    { t: 'ضيف رَدّ كشريك', d: 'من Settings ← Users ← Partners ← Add. اكتب رقم رَدّ تحت، واختار حساب الواتساب بصلاحية Manage (Full control).', svg: mock4, copyId: true },
    { t: 'انسخ رقم حساب الواتساب (WABA ID)', d: 'افتح WhatsApp Manager ← Phone numbers. في رابط الصفحة هتلاقي asset_id= وبعده رقم طويل. انسخه واكتبه في الاستمارة تحت.', svg: mock5 }
  ];

  R.waGuide = function (host, st, onSent) {
    var bizId = (window.RADD_CONFIG && window.RADD_CONFIG.META_BUSINESS_ID) || '1424029964120327';
    var wrap = el('div', 'wag'); host.appendChild(wrap);
    var intro = el('p', 'hint', 'عشان البوت يرد على مرضاك، لازم يبقى عندك حساب واتساب للأعمال باسم العيادة وتضيف رَدّ كشريك عليه. بتعمله مرة واحدة، وبياخد حوالي 15 دقيقة. ومش محتاج كارت دفع في البداية.');
    wrap.appendChild(intro);
    STEPS.forEach(function (s, i) {
      var card = el('div', 'wag-card');
      var head = el('div', 'wag-head'); head.appendChild(el('b', null, String(i + 1))); head.appendChild(el('h4', null, s.t)); card.appendChild(head);
      card.appendChild(el('p', null, s.d));
      var fig = el('div', 'wag-fig'); fig.innerHTML = s.svg(bizId); // static, app-authored markup only
      card.appendChild(fig);
      var tools = el('div', 'wag-tools');
      if (s.link) { var a = el('a', 'btn ghost sm', s.link[0]); a.href = s.link[1]; a.target = '_blank'; a.rel = 'noopener'; tools.appendChild(a); }
      if (s.copyId) {
        var code = el('code', null, bizId); code.dir = 'ltr'; tools.appendChild(code);
        var cp = el('button', 'btn sm', 'انسخ الرقم'); cp.type = 'button';
        cp.addEventListener('click', function () { try { navigator.clipboard.writeText(bizId).then(function () { R.toast('اتنسخ رقم رَدّ.'); }); } catch (e) { R.toast(bizId); } });
        tools.appendChild(cp);
      }
      if (tools.childNodes.length) card.appendChild(tools);
      wrap.appendChild(card);
    });

    var fm = el('div', 'wag-card wag-form'); wrap.appendChild(fm);
    fm.appendChild(el('h4', null, 'بعد ما تخلص، ابعتلنا بيانات الحساب'));
    var f1 = el('div', 'field'); var l1 = el('label', null, 'رقم واتساب العيادة'); l1.htmlFor = 'wap'; var i1 = el('input'); i1.id = 'wap'; i1.type = 'tel'; i1.dir = 'ltr'; i1.inputMode = 'tel'; i1.placeholder = '01xxxxxxxxx'; f1.appendChild(l1); f1.appendChild(i1); fm.appendChild(f1);
    var f2 = el('div', 'field'); var l2 = el('label', null, 'رقم حساب الواتساب (WABA ID)'); l2.htmlFor = 'wab'; var i2 = el('input'); i2.id = 'wab'; i2.type = 'text'; i2.dir = 'ltr'; i2.inputMode = 'numeric'; i2.placeholder = '1234567890123456'; f2.appendChild(l2); f2.appendChild(i2); fm.appendChild(f2);
    var b = el('button', 'btn block', 'ابعت الطلب'); b.type = 'button'; fm.appendChild(b);
    var m = el('p', 'msg'); fm.appendChild(m);
    b.addEventListener('click', async function () {
      var ph = i1.value.replace(/\D/g, ''); if (ph.indexOf('00') === 0) ph = ph.slice(2); if (/^01\d{9}$/.test(ph)) ph = '2' + ph;
      var wb = i2.value.replace(/\D/g, '');
      if (!/^20\d{10}$/.test(ph)) { R.setMsg(m, 'اكتب رقم موبايل مصري صحيح (01xxxxxxxxx).', 'err'); return; }
      if (wb.length < 10 || wb.length > 20) { R.setMsg(m, 'رقم الحساب (WABA ID) لازم يبقى أرقام بس، من رابط الصفحة بعد asset_id=.', 'err'); return; }
      b.disabled = true;
      var x = await R.sb.from('wa_requests').insert({ clinic_id: st.clinicId, phone: ph, waba_id: wb });
      if (x.error) { R.setMsg(m, R.err(x.error), 'err'); b.disabled = false; return; }
      onSent();
    });
  };
})();
