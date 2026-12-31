/* 星语成心 · 公网静态版桥接脚本（GitHub Pages 没有 Node 后端时在浏览器里补齐）
 *   GET  /api/status        → 本地生成设备/会话令牌与额度
 *   POST /api/cards         → 不上传服务器：把整份礼物配置用 deflate-raw 压缩后放进分享链接的 #g= 片段
 *   GET  /api/cards/<id>    → 查看页从 #g= 片段还原配置（没有片段时交回原逻辑，首页走页面内嵌配置）
 *   GET  /api/boot/heart.js → 放行制作页启动（本来由服务端脚本触发 mc:ready）
 * 分享链接形如 <站点>/heart/index.html#g=<22位id>.<z|r><base64url>，不依赖任何服务器存储。
 * 自定义音乐体积太大放不进链接：静态版隐藏上传入口，创建时若带了 audio 也会被忽略。
 */
(function () {
  'use strict';
  var READY = 'mc:ready:251';
  var m = /^#g=([\w-]{22})\.([zr])([A-Za-z0-9_-]+)/.exec(location.hash || '');
  var giftId = m ? m[1] : null;
  var shareLinks = {};
  var audioDropped = false;

  // ---------- base64url / deflate-raw ----------
  function b64u(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; var bin = atob(str), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  async function inflate(bytes, mode) {
    if (mode !== 'z') return new TextDecoder().decode(bytes);
    var st = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new TextDecoder().decode(await new Response(st).arrayBuffer());
  }
  async function deflate(text) {
    var bytes = new TextEncoder().encode(text);
    if (!('CompressionStream' in window)) return ['r', bytes];
    var st = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return ['z', new Uint8Array(await new Response(st).arrayBuffer())];
  }
  function rand(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64u(a); }

  // ---------- 礼物链接片段 → 查看页 ----------
  var giftPromise = null;
  if (giftId) {
    giftPromise = inflate(unb64u(m[3]), m[2]).then(function (s) {
      var cfg = JSON.parse(s);
      try { if (cfg && cfg.to) document.title = cfg.to + '的新年祝福 · 星语成心'; } catch (e) {}
      return cfg;
    });
    // 分享链接直接展示信封（开场动画只属于首页）
    try {
      var usp = new URLSearchParams(location.search);
      if (!usp.get('intro')) { usp.set('intro', 'skip'); history.replaceState(null, '', location.pathname + '?' + usp.toString() + location.hash); }
    } catch (e) {}
    document.addEventListener('DOMContentLoaded', function () { var el = document.getElementById('mcIntro'); if (el) el.remove(); });
  }
  // 查看页用 window.__mcHomeCardId 取贺卡 id：有 #g= 时给礼物 id（且让服务器注入的首页 id 赋值失效），否则照常接收内联脚本赋值
  var homeId = giftId || undefined;
  try {
    Object.defineProperty(window, '__mcHomeCardId', { configurable: true, enumerable: true,
      get: function () { return homeId; },
      set: function (v) { if (!giftId) homeId = v; } });
  } catch (e) {}

  // ---------- 制作页启动（原为 /api/boot/heart.js 的 launchMaker） ----------
  try { window[READY] = function (edition, cb) { if (edition !== 'heart' || typeof cb !== 'function') return false; cb(); return true; }; } catch (e) {}

  function jsonRes(obj, status) { return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
  function jsRes(txt) { return new Response(txt, { status: 200, headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' } }); }
  function toast(msg) {
    try {
      var d = document.createElement('div'); d.textContent = msg;
      d.style.cssText = 'position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:2147483646;background:#1b1433ee;color:#ffe1bc;padding:10px 18px;border-radius:20px;font:14px/1.5 system-ui,sans-serif;max-width:86vw;text-align:center;box-shadow:0 6px 24px #0008;border:1px solid #ffdaba40';
      document.body.appendChild(d); setTimeout(function () { d.remove(); }, 6000);
    } catch (e) {}
  }

  function status() {
    var store = window.localStorage;
    var dev = null, ses = null;
    try { dev = store.getItem('mc.static.device'); ses = store.getItem('mc.static.session'); } catch (e) {}
    if (!/^[\w-]{43}\.[\w-]{43}$/.test(dev || '')) { dev = rand(32) + '.' + rand(32); try { store.setItem('mc.static.device', dev); } catch (e) {} }
    if (!ses) { ses = rand(32); try { store.setItem('mc.static.session', ses); } catch (e) {} }
    return { ready: true, siteKey: '', quota: { remaining: 99, resetAt: Date.now() + 10 * 864e5 }, deviceToken: dev, sessionToken: ses };
  }

  async function createCard(init) {
    var fd = init && init.body;
    var cfg;
    try { cfg = JSON.parse(fd.get('config')); } catch (e) { return jsonRes({ error: '请检查星语成心的动效和播放设置' }, 400); }
    if (fd.get('audio') || cfg.customMusic) { audioDropped = true; delete cfg.customMusic; }
    var id = rand(16);
    var packed = await deflate(JSON.stringify(cfg));
    var dir = location.pathname.replace(/[^\/]*$/, '');
    shareLinks[id] = location.origin + dir + 'index.html#g=' + id + '.' + packed[0] + b64u(packed[1]);
    if (audioDropped) setTimeout(function () { toast('公网版：自定义音乐不随链接分享，烟花、信笺和背景音乐都保留'); }, 300);
    return jsonRes({ id: id, adminToken: rand(32), expiresAt: Date.now() + 365 * 864e5, quota: { remaining: 99, resetAt: Date.now() + 10 * 864e5 } }, 201);
  }

  window.__mcStaticShareUrl = function (id) {
    if (shareLinks[id]) return shareLinks[id];
    if (giftId && id === giftId) return location.href;
    return location.origin + '/s/' + id;
  };

  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var abs = new URL(url, location.href);
      if (abs.origin === location.origin && abs.pathname.indexOf('/api/') === 0) {
        var rest = abs.pathname.slice(5);
        var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        var cg = /^cards\/([\w-]{22})\/?$/.exec(rest);
        if (method === 'GET' && cg) {
          if (giftId && cg[1] === giftId && giftPromise) {
            return giftPromise.then(function (cfg) { return jsonRes({ config: cfg, photos: [], expiresAt: Date.now() + 365 * 864e5 }); },
              function () { return jsonRes({ error: '这份礼物的链接已损坏' }, 404); });
          }
          return origFetch ? origFetch('/api/cards/' + cg[1], init) : Promise.reject(new TypeError('offline'));
        }
        if (method === 'GET' && rest === 'status') return Promise.resolve(jsonRes(status()));
        if (method === 'GET' && /^boot\/[a-z]+\.js$/.test(rest)) return Promise.resolve(jsRes('/* static bridge: boot 已由桥接脚本接管 */'));
        if (method === 'POST' && rest === 'cards') return createCard(init);
        if (rest === 'events') return Promise.resolve(new Response(null, { status: 204 }));
        return Promise.resolve(jsonRes({ error: '公网静态版不支持该接口' }, 404));
      }
    } catch (e) {}
    if (!origFetch) return Promise.reject(new TypeError('fetch unavailable'));
    return origFetch(input, init);
  };
})();
