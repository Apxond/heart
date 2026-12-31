(function () {
  // 手机版制作页/定制浮层：默认背景音乐直接播放随站点打包的《如果的事》，不再用合成音轨、不显示曲目切换。
  // 只在手机（粗指针 / 移动 UA）生效，桌面端保持原站合成音轨与曲目按钮。
  if (!window.__mcDefaultMusic || !window.__mcMobileMusic) return;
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
    try { var p = el().play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  window.__mcDraftMusicStart = function (reset) {
    want = true;
    var m = el();
    if (reset) { try { m.currentTime = 0; } catch (e) {} }
    tryPlay();
  };
  window.__mcDraftMusicStop = function () {
    want = false;
    if (a) { try { a.pause(); } catch (e) {} }
  };
  window.__mcDraftMusicPause = function () {
    if (a) { try { a.pause(); } catch (e) {} }
  };
  window.__mcDraftMusicState = function () {
    return a ? { paused: a.paused, t: a.currentTime, loop: a.loop, src: a.src } : null;
  };
  function resume() { if (want && a && a.paused) tryPlay(); }
  document.addEventListener('pointerdown', resume, true);
  document.addEventListener('touchstart', resume, { capture: true, passive: true });
  document.addEventListener('click', resume, true);
  document.addEventListener('keydown', resume, true);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (a) { try { a.pause(); } catch (e) {} } } else resume();
  });
})();
