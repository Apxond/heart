(function () {
  // 手机版制作页/定制浮层：默认背景音乐直接播放随站点打包的《如果的事》，不再用合成音轨、不显示曲目切换。
  // 只在手机（粗指针 / 移动 UA）生效，桌面端保持原站合成音轨与曲目按钮。
  // 第二十轮：在定制浮层（同源 iframe）里优先驱动「首页那一只已经解锁过的 audio」播放，
  // 避开 iOS Safari / 微信内置浏览器对 iframe 内新建 audio 自动播放的限制；独立打开制作页时仍用本页 audio。
  if (!window.__mcDefaultMusic || !window.__mcMobileMusic) return;
  var host = null;
  try {
    if (window.parent && window.parent !== window && window.parent.location.origin === location.origin &&
        typeof window.parent.__mcPreviewMusicStart === 'function') host = window.parent;
  } catch (e) { host = null; }
  var a = null, want = false;
  function el() {
    if (!a) {
      a = new Audio();
      a.preload = 'auto';
      a.loop = true;
      a.src = window.__mcDefaultMusic;
    }
    return a;
  }
  function tryPlay() {
    if (a) { try { var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} return; }
    if (host) { try { host.__mcPreviewMusicStart(false); } catch (e) {} }
  }
  function parentPaused() {
    try { var pa = host && host.__mcAudio; return !pa || pa.paused; } catch (e) { return true; }
  }
  window.__mcDraftMusicStart = function (reset) {
    want = true;
    if (host) {
      try { if (host.__mcPreviewMusicStart(reset)) return; } catch (e) {}
    }
    var m = el();
    if (reset) { try { m.currentTime = 0; } catch (e) {} }
    tryPlay();
  };
  window.__mcDraftMusicStop = function () {
    want = false;
    if (a) { try { a.pause(); } catch (e) {} }
    if (host) { try { if (host.__mcPreviewMusicStop) host.__mcPreviewMusicStop(); } catch (e) {} }
  };
  window.__mcDraftMusicPause = function () {
    if (a) { try { a.pause(); } catch (e) {} }
    if (host) { try { if (host.__mcPreviewMusicStop) host.__mcPreviewMusicStop(); } catch (e) {} }
  };
  window.__mcDraftMusicState = function () {
    if (a) return { paused: a.paused, t: a.currentTime, loop: a.loop, src: a.src };
    if (host) {
      try { var pa = host.__mcAudio; if (pa) return { paused: pa.paused, t: pa.currentTime, loop: pa.loop, src: pa.src, viaParent: true }; } catch (e) {}
    }
    return null;
  };
  function resume() {
    if (!want) return;
    if (a) { if (a.paused) tryPlay(); }
    else if (host && parentPaused()) { try { host.__mcPreviewMusicStart(false); } catch (e) {} }
  }
  document.addEventListener('pointerdown', resume, true);
  document.addEventListener('touchstart', resume, { capture: true, passive: true });
  document.addEventListener('touchend', resume, { capture: true, passive: true });
  document.addEventListener('click', resume, true);
  document.addEventListener('keydown', resume, true);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (a) { try { a.pause(); } catch (e) {} } } else resume();
  });
})();