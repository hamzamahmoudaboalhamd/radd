(function () {
  'use strict';
  var R = window.R;
  R.afterSetup = function () { location.hash = '#/today'; R.startApp(); };
  R.afterLogin = async function () {
    try {
      var a = /[?&]as=clinic/.test(location.search) ? { data: false } : await R.sb.rpc('is_admin');
      if (a.data === true) { location.replace('admin.html'); return; }
      var done = await R.loadClinic();
      if (!done) { R.showSetup(false); return; }
      if (!location.hash) location.hash = '#/today';
      R.startApp();
    } catch (e) { R.showAuth('login'); R.toast(R.err(e)); }
  };
  (async function () {
    if (/type=recovery/.test(location.hash + location.search)) { R.sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') R.showRecovery(); }); return; }
    R.sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') R.showRecovery(); });
    var s = await R.sb.auth.getSession();
    if (s.data && s.data.session) R.afterLogin(); else R.showAuth('signup');
  })();
})();
