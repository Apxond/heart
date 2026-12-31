(function () {
  if (window.__mcOpenRemake) return;
  var ov = null, frame = null, btn = null, wasPlaying = false;

  function isStatic() {
    return typeof window.__mcStaticShareUrl === 'function' || !!document.querySelector('script[src*="static-bridge"]');
  }
  function makerUrl() {
    // 第二十轮：静态站给 iframe 地址带上构建版本号，绕开 GitHub Pages 对 heart.html 约 10 分钟的缓存，
    // 避免手机拿到旧版 heart.html / 旧版 heart-maker.js（旧版没有手机端默认音乐逻辑）。
    var v = (isStatic() && window.__mcBuild) ? '&v=' + encodeURIComponent(window.__mcBuild) : '';
    return (isStatic() ? 'heart.html' : '/heart') + '?remake=1' + v;
  }
  function build() {
    ov = document.createElement('div');
    ov.id = 'mcRemakeOverlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '定制祝福');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482900;background:#0b0919;opacity:0;transition:opacity .26s ease;' +
      'transform:translateY(18px);transition:opacity .26s ease,transform .34s cubic-bezier(.22,.8,.26,1);will-change:transform,opacity;';
    frame = document.createElement('iframe');
    frame.id = 'mcRemakeFrame';
    frame.title = '定制祝福';
    frame.setAttribute('allow', 'autoplay; fullscreen; camera; microphone; clipboard-write');
    frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#0b0919;display:block;';
    frame.src = makerUrl();
    ov.appendChild(frame);
    btn = document.createElement('button');
    btn.id = 'mcRemakeClose';
    btn.type = 'button';
    btn.setAttribute('aria-label', '返回');
    btn.title = '返回';
    btn.innerHTML = '&times;';
    btn.style.cssText = 'position:absolute;top:calc(10px + env(safe-area-inset-top,0px));right:12px;z-index:2;width:40px;height:40px;' +
      'border:0;border-radius:50%;background:rgba(16,12,36,.78);color:#fff;font:300 26px/38px system-ui,-apple-system,"PingFang SC",sans-serif;' +
      'text-align:center;padding:0;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.4);-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px);';
    btn.addEventListener('click', function (e) { e.preventDefault(); close(); });
    ov.appendChild(btn);
    document.body.appendChild(ov);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && ov && ov.style.display !== 'none') close();
    });
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
      if (e.data.type === 'mc-remake-close') close();
    });
  }

  function open() {
    if (!ov) build();
    var a = window.__mcAudio;
    wasPlaying = !!(a && !a.paused);
    if (a && !a.paused) { try { window.GiftPlayback ? window.GiftPlayback.pause(a) : a.pause(); } catch (e) {} }
    ov.style.display = 'block';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    // 让已加载过的 iframe 重新回到「定制抽屉打开」状态
    try {
      var w = frame.contentWindow;
      if (w && w.__mcOpenStudio) w.__mcOpenStudio();
    } catch (e) {}
    requestAnimationFrame(function () {
      ov.style.opacity = '1';
      ov.style.transform = 'translateY(0)';
    });
  }

  function close() {
    if (!ov) return;
    // 第十九轮：定制浮层里（手机端）的默认背景音乐在关闭浮层时一并停掉，避免与首页音乐重叠
    try { var w = frame && frame.contentWindow; if (w && w.__mcDraftMusicStop) w.__mcDraftMusicStop(); } catch (e) {}
    // 第二十轮：浮层打开期间若首页那只 audio 被用来给预览放歌，关闭时先停下，再按打开前的状态恢复
    try { if (window.__mcPreviewMusicStop) window.__mcPreviewMusicStop(); } catch (e) {}
    ov.style.opacity = '0';
    ov.style.transform = 'translateY(18px)';
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    setTimeout(function () { if (ov) ov.style.display = 'none'; }, 280);
    var a = window.__mcAudio;
    if (a && wasPlaying) {
      try {
        if (window.GiftPlayback) window.GiftPlayback.play(a).catch(function () {});
        else a.play().catch(function () {});
      } catch (e) {}
    }
    wasPlaying = false;
  }

  window.__mcOpenRemake = function () { open(); return true; };
  window.__mcCloseRemake = close;
  // 第二十轮：手机端在定制浮层（iframe）里点「应用并重播」时，由 iframe 调用这里，
  // 直接用首页那只已经通过用户手势解锁、刚刚还在播放的 audio 元素出声，避免 iframe 内新建音频被手机浏览器拦截。
  window.__mcPreviewMusicStart = function (reset) {
    var a = window.__mcAudio;
    if (!a) return false;
    try {
      a.loop = true;
      a.muted = false;
      if (reset) { try { a.currentTime = 0; } catch (e) {} }
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () {});
      return true;
    } catch (e) { return false; }
  };
  window.__mcPreviewMusicStop = function () {
    var a = window.__mcAudio;
    if (!a) return;
    try {
      if (!a.paused) { if (window.GiftPlayback) window.GiftPlayback.pause(a); else a.pause(); }
    } catch (e) {}
  };
})();
