(function () {
  if (window.__mcOpenRemake) return;
  var ov = null, frame = null, btn = null, wasPlaying = false;

  function isStatic() {
    return typeof window.__mcStaticShareUrl === 'function' || !!document.querySelector('script[src*="static-bridge"]');
  }
  function makerUrl() {
    return (isStatic() ? 'heart.html' : '/heart') + '?remake=1';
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
})();
