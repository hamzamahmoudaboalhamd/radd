/* WhatsApp connection guide (clinic side) - simple flow: clinic gives its number, Radd links it. */
(function () {
  'use strict';
  var R = window.R;
  var el = function (t, c, x) { return R.el(t, c, x); };
  var STEPS = [
    ['جهّز الرقم', 'الرقم لازم يبقى مش شغال على تطبيق واتساب (العادي أو الـ Business)، لأن واتساب بيشغّل الرقم في مكان واحد بس. خد نسخة احتياطية من أي محادثات مهمة، وبعدها: واتساب ← الإعدادات ← الحساب ← حذف حسابي. ملحوظة: محادثات التطبيق القديمة بتتمسح من الموبايل، لكن مفيش قلق: بعد الربط هتلاقي كل المحادثات وتقدر تبعت وترد عليها من لوحة التحكم هنا.'],
    ['اكتب رقم العيادة', 'اكتب رقم الواتساب اللي هتستقبل عليه رسائل المرضى، وابعته. مش محتاج تعمل أي حساب على ميتا.'],
    ['هنتواصل معاك', 'بعد ما تبعت الرقم، حد من فريقنا هيتواصل معاك، يأكد معاك كود التفعيل ويربط الرقم. مش محتاج تعمل أي حاجة تانية.']
  ];
  R.waGuide = function (host, st, onSent) {
    var wrap = el('div', 'wag'); host.appendChild(wrap);
    wrap.appendChild(el('p', 'hint', 'عشان البوت يرد على مرضاك، هنربط رقم العيادة بـ رَدّ. بياخد دقايق، وإنت مش محتاج تعمل أي حساب أو إعدادات على ميتا.'));
    STEPS.forEach(function (s, i) {
      var card = el('div', 'wag-card');
      var head = el('div', 'wag-head'); head.appendChild(el('b', null, String(i + 1))); head.appendChild(el('h4', null, s[0])); card.appendChild(head);
      card.appendChild(el('p', null, s[1]));
      wrap.appendChild(card);
    });
    var fm = el('div', 'wag-card wag-form'); wrap.appendChild(fm);
    fm.appendChild(el('h4', null, 'ابعت رقم العيادة'));
    var f1 = el('div', 'field'); var l1 = el('label', null, 'رقم واتساب العيادة'); l1.htmlFor = 'wap';
    var i1 = el('input'); i1.id = 'wap'; i1.type = 'tel'; i1.dir = 'ltr'; i1.inputMode = 'tel'; i1.placeholder = '01xxxxxxxxx';
    f1.appendChild(l1); f1.appendChild(i1); fm.appendChild(f1);
    var b = el('button', 'btn block', 'ابعت الرقم'); b.type = 'button'; fm.appendChild(b);
    var m = el('p', 'msg'); fm.appendChild(m);
    b.addEventListener('click', async function () {
      var ph = i1.value.replace(/\D/g, ''); if (ph.indexOf('00') === 0) ph = ph.slice(2); if (/^01\d{9}$/.test(ph)) ph = '2' + ph;
      if (!/^20\d{10}$/.test(ph)) { R.setMsg(m, 'اكتب رقم موبايل مصري صحيح (01xxxxxxxxx).', 'err'); return; }
      b.disabled = true;
      var x = await R.sb.from('wa_requests').insert({ clinic_id: st.clinicId, phone: ph });
      if (x.error) { R.setMsg(m, R.err(x.error), 'err'); b.disabled = false; return; }
      onSent();
    });
  };
})();
