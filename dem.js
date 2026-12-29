/* Đếm lượt xem và lượt nhấp cho web bio. Không cookie, không lưu IP hay thông tin cá nhân.
   Cách gắn: <script defer src=".../dem.js" data-site="mã" data-api="địa chỉ /exec"></script> */
(function () {
  'use strict';
  var the = document.currentScript || document.querySelector('script[data-site][data-api]');
  if (!the || window.__demBio) return;
  window.__demBio = true;
  var SITE = the.dataset.site;
  var API = the.dataset.api;
  var ua = navigator.userAgent;
  var kho = function (k, ten, v) {
    try {
      if (v === undefined) return window[k].getItem(ten);
      window[k].setItem(ten, v);
    } catch (e) { /* trình duyệt chặn lưu trữ */ }
    return null;
  };
  var q = new URLSearchParams(location.search);
  // Mở bio với ?khongdem=1 để bỏ máy này khỏi thống kê, ?khongdem=0 để đếm lại.
  if (q.has('khongdem')) kho('localStorage', 'dem.bo', q.get('khongdem') === '0' ? '0' : '1');
  if (kho('localStorage', 'dem.bo') === '1') return;
  if (navigator.webdriver || /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|vercel/i.test(ua)) return;

  var khach = kho('localStorage', 'dem.khach');
  if (!/^[a-f0-9]{32}$/.test(khach || '')) {
    khach = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    kho('localStorage', 'dem.khach', khach);
  }

  var TEN = [
    [/facebook|fb\.|^fb$|messenger/, 'Facebook'], [/tiktok/, 'TikTok'], [/youtu/, 'YouTube'], [/zalo/, 'Zalo'], [/threads/, 'Threads'],
    [/instagram|^ig$/, 'Instagram'], [/google/, 'Google'], [/bing|coccoc|yahoo|duckduckgo/, 'Tìm kiếm khác'], [/t\.me|telegram/, 'Telegram'], [/linkedin/, 'LinkedIn']
  ];
  var tenNguon = function (s) {
    s = String(s || '').toLowerCase();
    for (var i = 0; i < TEN.length; i += 1) if (TEN[i][0].test(s)) return TEN[i][1];
    return s.slice(0, 40);
  };
  // Link bio riêng của từng kênh có dạng ?src=fb-ten-kenh (trang bio cũng dùng src để chọn nhóm Zalo). Phần đầu cho biết nền tảng.
  var ma = String(q.get('src') || q.get('k') || '').toLowerCase();
  if (!/^[a-z0-9]+([-_][a-z0-9]+)*$/.test(ma) || ma.length > 40) ma = '';
  var DAU = { tiktok: 'TikTok', youtube: 'YouTube', threads: 'Threads', instagram: 'Instagram', facebook: 'Facebook', zalo: 'Zalo', fb: 'Facebook', tt: 'TikTok', yt: 'YouTube', zl: 'Zalo', th: 'Threads', ig: 'Instagram', sp: 'Shopee', tg: 'Telegram' };
  function timNguon() {
    var dauMa = ma.split(/[-_]/)[0];
    if (ma && Object.prototype.hasOwnProperty.call(DAU, dauMa)) return DAU[dauMa];
    if (q.get('utm_source')) return tenNguon(q.get('utm_source'));
    var may = '';
    try { may = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { may = ''; }
    if (may && may !== location.hostname) return tenNguon(may.replace(/^(www|m|l|lm)\./, ''));
    if (q.has('ttclid') || /BytedanceWebview|musical_ly|TikTok/i.test(ua)) return 'TikTok';
    if (/Barcelona/i.test(ua)) return 'Threads';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/Zalo/i.test(ua)) return 'Zalo';
    if (q.has('fbclid') || /FBAN|FBAV/i.test(ua)) return 'Facebook';
    return 'Trực tiếp';
  }
  // Nguồn và chiến dịch giữ nguyên suốt lượt ghé thăm, kể cả khi khách sang trang con.
  var luot = null;
  try { luot = JSON.parse(kho('sessionStorage', 'dem.luot') || 'null'); } catch (e) { luot = null; }
  if (!luot || ma || q.get('utm_source')) {
    luot = ma ? { g: timNguon(), c: 'kenh', d: ma } : { g: timNguon(), c: q.get('utm_medium') || '', d: q.get('utm_campaign') || '' };
    kho('sessionStorage', 'dem.luot', JSON.stringify(luot));
  }
  var tablet = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var may = tablet ? 'Máy tính bảng' : /Mobi|iPhone|Android/i.test(ua) ? 'Điện thoại' : 'Máy tính';
  var he = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/i.test(ua) ? 'Android' : /Mac/i.test(ua) ? 'Mac' : /Windows/i.test(ua) ? 'Windows' : 'Khác';

  function trang() {
    return (location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/(.)\/$/, '$1') || '/').slice(0, 120);
  }
  function gui(them) {
    var goi = { s: SITE, k: khach, t: trang(), g: luot.g, c: luot.c, d: luot.d, m: may, o: he };
    for (var x in them) goi[x] = them[x];
    var chu = JSON.stringify(goi);
    try {
      fetch(API, { method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: chu }).catch(function () {});
    } catch (e) {
      if (navigator.sendBeacon) navigator.sendBeacon(API, chu);
    }
  }

  var trangCuoi = '';
  function xem() {
    if (document.visibilityState === 'hidden' || trangCuoi === trang()) return;
    trangCuoi = trang();
    gui({ l: 'xem' });
  }
  xem();
  document.addEventListener('visibilitychange', xem);
  window.addEventListener('popstate', xem);
  window.addEventListener('pageshow', function (e) { if (e.persisted) { trangCuoi = ''; xem(); } });
  ['pushState', 'replaceState'].forEach(function (k) {
    var cu = history[k];
    history[k] = function () { var r = cu.apply(this, arguments); setTimeout(xem, 0); return r; };
  });

  function viTri(el) {
    var o = el.closest('[data-vi-tri]');
    if (o) return o.getAttribute('data-vi-tri');
    if (el.closest('nav')) return 'Menu';
    if (el.closest('footer')) return 'Chân trang';
    if (el.closest('header')) return 'Đầu trang';
    o = el.closest('section[id],div[id]');
    if (o && !/^(top|app|root|__next)$/.test(o.id)) return o.id;
    // Không có id thì lấy vị trí theo chiều dọc của trang.
    var y = el.getBoundingClientRect().top + window.scrollY;
    var p = y / Math.max(1, document.documentElement.scrollHeight);
    return p < 0.34 ? 'Phần đầu' : p < 0.67 ? 'Phần giữa' : 'Phần cuối';
  }
  function linkGon(a) {
    if (!a.href) return '';
    try {
      var u = new URL(a.href);
      if (/^(tel|mailto):$/.test(u.protocol)) return u.protocol + u.pathname;
      return (u.host === location.host ? '' : u.host.replace(/^www\./, '')) + decodeURI(u.pathname);
    } catch (e) { return ''; }
  }
  var nhapCuoi = '';
  var lucNhap = 0;
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href],[data-dem]');
    if (!el || /^#/.test(el.getAttribute('href') || '')) return;
    var ten = (el.getAttribute('data-dem') || el.getAttribute('aria-label') || (el.innerText || '').split('\n').filter(function (x) { return /[\p{L}\p{N}]{2}/u.test(x); })[0] || (el.querySelector('img[alt]') || {}).alt || 'Nút không tên').replace(/^[^\p{L}\p{N}@#]+|[^\p{L}\p{N})!?%]+$/gu, '').slice(0, 80);
    var link = linkGon(el);
    var khoa = ten + link;
    if (khoa === nhapCuoi && Date.now() - lucNhap < 800) return; // nhấp đúp
    nhapCuoi = khoa;
    lucNhap = Date.now();
    gui({ l: 'nhap', n: ten, h: link, v: viTri(el) });
  }, true);
})();
