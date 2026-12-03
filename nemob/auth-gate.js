/* NEMOB 내부 사이트 로그인: @nemoz.io 구글 계정만 열람 */
(function () {
  var CLIENT_ID = '';
  var DOMAIN = 'nemoz.io';
  var KEY = 'nemob-auth';
  var KEEP_DAYS = 30;

  function readSession() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.exp > Date.now() && s.email && s.email.toLowerCase().slice(-DOMAIN.length - 1) === '@' + DOMAIN) return s;
    } catch (e) {}
    return null;
  }
  if (readSession()) return;

  var root = document.documentElement;
  root.classList.add('nemob-locked');
  var css = document.createElement('style');
  css.textContent =
    'html.nemob-locked,html.nemob-locked body{overflow:hidden!important}' +
    'html.nemob-locked body>*:not(#nemob-gate){display:none!important}' +
    '#nemob-gate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px 16px;background:#fff;color:#222;' +
    'font-family:Pretendard,"Noto Sans KR","Noto Sans JP","Noto Sans SC",system-ui,sans-serif;word-break:keep-all}' +
    '#nemob-gate .g-box{width:100%;max-width:360px;text-align:center}' +
    '#nemob-gate .g-logo{font-size:28px;font-weight:800;letter-spacing:.02em;margin:0 0 12px}' +
    '#nemob-gate .g-text{font-size:15px;line-height:1.6;color:#555;margin:0 0 28px}' +
    '#nemob-gate .g-btn{display:flex;justify-content:center;min-height:44px}' +
    '#nemob-gate .g-err{font-size:14px;line-height:1.6;color:#c62828;margin:20px 0 0;min-height:22px}';
  (document.head || root).appendChild(css);

  var lang = (root.getAttribute('lang') || '').toLowerCase();
  if (!/^(ko|ja|zh)/.test(lang)) {
    try { lang = localStorage.getItem('nemo-lang') || 'ko'; } catch (e) { lang = 'ko'; }
  }
  lang = lang.slice(0, 2);
  var T = {
    ko: { text: '네모즈랩 계정으로 로그인해 주세요', domain: '네모즈랩(@nemoz.io) 계정만 접속할 수 있습니다', fail: '로그인하지 못했습니다. 다시 시도해 주세요', setup: '로그인 설정을 준비하고 있습니다' },
    ja: { text: 'NEMOZ LAB のアカウントでログインしてください', domain: 'NEMOZ LAB(@nemoz.io)のアカウントのみアクセスできます', fail: 'ログインできませんでした。もう一度お試しください', setup: 'ログイン設定を準備しています' },
    zh: { text: '请使用 NEMOZ LAB 账号登录', domain: '仅限 NEMOZ LAB(@nemoz.io)账号访问', fail: '登录失败，请重试', setup: '登录设置准备中' }
  }[lang] || null;
  if (!T) T = { text: '네모즈랩 계정으로 로그인해 주세요', domain: '네모즈랩(@nemoz.io) 계정만 접속할 수 있습니다', fail: '로그인하지 못했습니다. 다시 시도해 주세요', setup: '로그인 설정을 준비하고 있습니다' };

  function decode(jwt) {
    var p = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    while (p.length % 4) p += '=';
    var bin = atob(p), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function showError(msg) {
    var el = document.querySelector('#nemob-gate .g-err');
    if (el) el.textContent = msg;
  }

  function onCredential(res) {
    try {
      var c = decode(res.credential);
      var email = String(c.email || '').toLowerCase();
      if (c.aud !== CLIENT_ID || c.hd !== DOMAIN || !c.email_verified || email.slice(-DOMAIN.length - 1) !== '@' + DOMAIN) {
        showError(T.domain);
        if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
        return;
      }
      localStorage.setItem(KEY, JSON.stringify({ email: email, name: c.name || '', exp: Date.now() + KEEP_DAYS * 864e5 }));
      location.reload();
    } catch (e) {
      showError(T.fail);
    }
  }

  function mount() {
    if (document.getElementById('nemob-gate')) return;
    var gate = document.createElement('div');
    gate.id = 'nemob-gate';
    gate.innerHTML = '<div class="g-box"><p class="g-logo">NEMOB</p><p class="g-text"></p><div class="g-btn"></div><p class="g-err" role="alert"></p></div>';
    gate.querySelector('.g-text').textContent = T.text;
    document.body.appendChild(gate);
    if (!CLIENT_ID) { showError(T.setup); return; }
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = function () {
      google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onCredential, hd: DOMAIN, auto_select: true, ux_mode: 'popup' });
      google.accounts.id.renderButton(gate.querySelector('.g-btn'), { theme: 'outline', size: 'large', shape: 'rectangular', text: 'signin_with', locale: lang, width: 280 });
      google.accounts.id.prompt();
    };
    s.onerror = function () { showError(T.fail); };
    document.head.appendChild(s);
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
