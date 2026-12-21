(function () {
  'use strict';
  var R = window.R, el = R.el;

  function field(label, input, hint) {
    var f = el('div', 'field');
    var l = el('label', null, label); l.htmlFor = input.id;
    f.appendChild(l);
    if (input.type === 'password') {
      var wrap = el('div', 'input-wrap');
      if (input.dir) wrap.dir = input.dir;
      wrap.appendChild(input);
      var tg = el('button', 'pw-toggle');
      tg.type = 'button';
      tg.setAttribute('aria-label', 'إظهار كلمة السر');
      tg.appendChild(R.icon('eyeOff'));
      tg.addEventListener('click', function () {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        R.clear(tg);
        tg.appendChild(R.icon(show ? 'eye' : 'eyeOff'));
        tg.setAttribute('aria-label', show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر');
      });
      wrap.appendChild(tg);
      f.appendChild(wrap);
    } else {
      f.appendChild(input);
    }
    if (hint) f.appendChild(el('p', 'hint', hint));
    return f;
  }

  function inp(id, type, ac) {
    var i = el('input');
    i.id = id; i.type = type; i.autocomplete = ac || 'off';
    if (type === 'email' || type === 'password') i.dir = 'ltr';
    return i;
  }

  function buildBrand(a) {
    var brand = el('aside', 'auth-brand'); a.appendChild(brand);
    var bl = R.logo('رَدّ');
    bl.style.color = '#fff';
    brand.appendChild(bl);
    var mid = el('div'); brand.appendChild(mid);
    mid.appendChild(el('h2', null, 'العيادة قفلت. رَدّ لسه بيردّ.'));
    mid.appendChild(el('p', null, 'موظف استقبال ذكي على واتساب عيادتك. بيرد على المرضى ويحجز المواعيد على مدار الساعة.'));
    var art = el('img', 'auth-art');
    art.src = 'assets/clinic-hero.webp';
    art.alt = 'عيادة حديثة متصلة بنظام رَدّ';
    art.loading = 'eager';
    mid.appendChild(art);
    var mini = el('div', 'mini'); brand.appendChild(mini);
    mini.appendChild(el('div', 'bubble in', 'عايز أحجز كشف بكرة بعد المغرب'));
    mini.appendChild(el('div', 'bubble out', 'أهلاً بحضرتك. متاح بكرة الساعة 7:30 أو 8:00. أحجزلك أنهي ميعاد؟'));
  }

  function shell(title, sub) {
    var root = R.$('root');
    // Reuse the .auth wrapper if it already exists so the brand aside is never torn down
    var a = root.querySelector('.auth');
    var main;
    if (!a) {
      R.clear(root);
      a = el('div', 'auth'); root.appendChild(a);
      main = el('div', 'auth-main'); a.appendChild(main);
      buildBrand(a);
    } else {
      main = a.querySelector('.auth-main');
      R.clear(main);
      main.removeAttribute('style'); // drop the centered loading-skeleton styles from index.html
      if (!a.querySelector('.auth-brand')) buildBrand(a);
      // Re-trigger entrance animation
      main.classList.remove('anim-fresh');
      void main.offsetWidth; // reflow
      main.classList.add('anim-fresh');
    }
    var top = el('div'); top.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:24px';
    top.appendChild(R.logo('رَدّ'));
    var home = el('a', 'link small', 'الصفحة الرئيسية'); home.href = (R.cfg && R.cfg.LANDING_URL) || 'welcome.html';
    top.appendChild(home);
    main.appendChild(top);
    main.appendChild(el('h1', null, title));
    if (sub) main.appendChild(el('p', 'muted', sub));
    return main;
  }

  R.showAuth = function (mode) {
    mode = mode || 'signup';
    var main = shell(mode === 'signup' ? 'اعمل حساب لعيادتك' : 'أهلاً بيك تاني', mode === 'signup' ? 'جهّز البيانات في دقايق وبعدها اشترك والبوت يبدأ يرد.' : 'ادخل بحسابك.');
    var seg = el('div', 'seg'); seg.style.margin = '18px 0 20px';
    [['signup', 'حساب جديد'], ['login', 'دخول']].forEach(function (m) {
      var b = el('button', null, m[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(m[0] === mode));
      b.addEventListener('click', function () { R.showAuth(m[0]); }); seg.appendChild(b);
    });
    main.appendChild(seg);
    var form = el('form'); main.appendChild(form);
    var email = inp('email', 'email', 'email'); email.required = true; email.placeholder = 'clinic@example.com';
    var pw = inp('password', 'password', mode === 'signup' ? 'new-password' : 'current-password'); pw.required = true; pw.minLength = 8;
    form.appendChild(field('الإيميل', email));
    form.appendChild(field('كلمة السر', pw, mode === 'signup' ? '8 حروف على الأقل.' : null));
    var btn = el('button', 'btn block', mode === 'signup' ? 'إنشاء حساب' : 'دخول'); btn.type = 'submit'; form.appendChild(btn);
    var msg = el('p', 'msg'); msg.setAttribute('role', 'status'); form.appendChild(msg);
    if (mode === 'login') {
      var fg = el('button', 'link', 'نسيت كلمة السر؟'); fg.type = 'button'; fg.style.marginTop = '12px';
      fg.addEventListener('click', R.showForgot); main.appendChild(fg);
    }
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); btn.disabled = true; R.setMsg(msg, '');
      try {
        var r = mode === 'signup' ? await R.sb.auth.signUp({ email: email.value.trim(), password: pw.value }) : await R.sb.auth.signInWithPassword({ email: email.value.trim(), password: pw.value });
        if (r.error) throw r.error;
        if (mode === 'signup' && !r.data.session) { R.setMsg(msg, 'بعتنا لك رسالة تأكيد على الإيميل. دوس على اللينك وارجع هنا.', 'ok'); btn.disabled = false; return; }
        await R.afterLogin();
      } catch (er) { R.setMsg(msg, R.err(er), 'err'); btn.disabled = false; }
    });
  };

  R.showForgot = function () {
    var main = shell('نسيت كلمة السر', 'اكتب إيميلك وهنبعتلك لينك تختار منه كلمة جديدة.');
    var form = el('form'); form.style.marginTop = '18px'; main.appendChild(form);
    var email = inp('email', 'email', 'email'); email.required = true; email.placeholder = 'clinic@example.com';
    form.appendChild(field('الإيميل', email));
    var btn = el('button', 'btn block', 'ابعت اللينك'); btn.type = 'submit'; form.appendChild(btn);
    var msg = el('p', 'msg'); msg.setAttribute('role', 'status'); form.appendChild(msg);
    var back = el('button', 'link', 'رجوع للدخول'); back.type = 'button'; back.style.marginTop = '12px'; back.addEventListener('click', function () { R.showAuth('login'); }); main.appendChild(back);
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); btn.disabled = true;
      var r = await R.sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + location.pathname });
      if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); btn.disabled = false; return; }
      R.setMsg(msg, 'لو الإيميل ده مسجل عندنا، بعتنالك لينك إعادة تعيين كلمة السر على الإيميل (' + email.value.trim() + '). افتح صندوق الإيميل واضغط اللينك خلال دقيقة، وراجع الـSpam لو ما لقيتوش.', 'ok');
    });
  };

  R.showRecovery = function () {
    var main = shell('اختار كلمة سر جديدة');
    var form = el('form'); form.style.marginTop = '18px'; main.appendChild(form);
    var pw = inp('npw', 'password', 'new-password'); pw.required = true; pw.minLength = 8;
    form.appendChild(field('كلمة السر الجديدة', pw, '8 حروف على الأقل.'));
    var btn = el('button', 'btn block', 'حفظ ودخول'); btn.type = 'submit'; form.appendChild(btn);
    var msg = el('p', 'msg'); msg.setAttribute('role', 'status'); form.appendChild(msg);
    form.addEventListener('submit', async function (e) {
      e.preventDefault(); btn.disabled = true;
      var r = await R.sb.auth.updateUser({ password: pw.value });
      if (r.error) { R.setMsg(msg, R.err(r.error), 'err'); btn.disabled = false; return; }
      history.replaceState(null, '', location.pathname); await R.afterLogin();
    });
  };
})();
