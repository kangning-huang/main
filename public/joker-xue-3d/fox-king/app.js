(function () {
  "use strict";
  window.__foxKingStarted = true;

  var FRAME_COUNT = 384;
  var FPS = 48;
  var BACK_FRAME = 192;
  var SCRUB_URL = "/joker-xue-3d/fox-king/assets/fox_king_360_scrub.mp4";
  var PREVIEW_URL = "/joker-xue-3d/fox-king/assets/fox_king_360_preview.mp4";
  var SCRUB_BYTES = 12834537;
  var PREVIEW_BYTES = 6101459;
  var VIDEO_W = 786;
  var VIDEO_H = 1048;
  var HEAD_MEAN_Y = 185.5;
  var HEAD_DX_96 = [-0.8, -0.7, 0.3, 2.2, 3.6, 2.9, 0.8, 0.1, 1.0, 1.7, 1.6, 1.2, 1.3, 1.9, 3.0, 4.3, 5.6, 6.3, 6.6, 7.0, 7.4, 7.7, 8.0, 8.0, 7.6, 7.1, 6.6, 5.8, 4.8, 3.9, 3.2, 2.6, 2.2, 2.0, 2.3, 2.9, 3.6, 4.2, 4.4, 4.3, 4.3, 4.7, 5.3, 5.6, 5.5, 4.7, 3.6, 2.7, 1.8, 0.5, -0.9, -1.9, -2.4, -3.0, -3.8, -4.7, -5.5, -6.1, -6.4, -6.4, -6.1, -5.7, -5.5, -5.4, -5.5, -5.6, -5.8, -6.1, -6.2, -6.0, -5.4, -4.8, -4.8, -5.5, -6.3, -6.4, -5.9, -5.2, -4.5, -4.3, -4.3, -4.2, -4.2, -4.0, -3.3, -2.5, -1.8, -1.3, -1.1, -1.1, -1.2, -1.3, -1.5, -1.5, -1.1, -0.8];
  var HEAD_DY_96 = [3.5, 3.0, 2.9, 3.0, 3.1, 2.9, 2.8, 2.7, 2.4, 1.7, 1.0, 0.4, 0.0, -0.4, -0.9, -1.6, -2.5, -3.3, -4.1, -4.7, -5.5, -6.2, -6.9, -7.3, -7.4, -7.3, -6.9, -6.3, -5.6, -4.9, -4.2, -3.5, -2.6, -1.6, -0.6, 0.5, 1.4, 2.2, 2.8, 3.3, 3.8, 4.5, 5.0, 5.4, 5.5, 5.5, 5.5, 5.5, 5.3, 5.2, 5.2, 5.4, 5.4, 5.3, 5.2, 5.0, 4.6, 4.1, 3.3, 2.5, 1.7, 0.9, 0.1, -0.7, -1.3, -1.9, -2.3, -2.8, -3.4, -4.0, -4.6, -5.1, -5.6, -5.8, -5.4, -4.9, -4.7, -4.7, -4.2, -3.3, -2.7, -2.1, -1.5, -0.9, -0.3, 0.2, 0.4, 1.0, 1.8, 2.7, 3.3, 3.5, 3.4, 3.4, 3.5, 3.6];

  var $ = function (s) { return document.querySelector(s); };
  var app = $("#app");
  var canvas = $("#stage");
  var video = $("#orbit-video");
  var loader = $("#loader");
  var loaderFill = $("#loader-fill");
  var loaderMeta = $("#loader-meta");
  var topProgress = $("#top-progress");
  var retryBtn = $("#retry");
  var stageError = $("#stage-error");
  var helpBtn = $("#help");
  var helpPopover = $("#help-popover");
  var dragHint = $("#drag-hint");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
  var keyCanvas = document.createElement("canvas");
  keyCanvas.width = VIDEO_W;
  keyCanvas.height = VIDEO_H;
  var keyCtx = keyCanvas.getContext("2d", { alpha: true, willReadFrequently: true });

  var theme = "obsidian";
  var busy = false;
  var auto = false;
  var frame = 0;
  var targetFrame = 0;
  var scale = 1;
  var targetScale = 1;
  var panX = 0;
  var panY = 0;
  var targetPanX = 0;
  var targetPanY = 0;
  var presetIndex = 0;
  var drawnFrame = -1;
  var seekBusy = false;
  var pendingSeek = null;
  var seekTimer = 0;
  var objectUrl = null;
  var lastTap = 0;
  var viewW = 1;
  var viewH = 1;
  var dpr = 1;
  var keyedReady = false;
  var userAdjusted = false;
  var mode = 1;
  var requestedMode = 1;
  var fullReady = false;
  var fullProgress = 0;
  var fullFailed = false;
  var initialLoading = true;
  var splat = null;
  var splatPromise = null;
  var splatProgress = 0;
  var splatFailed = false;
  var transitionTimer = 0;
  var fullLayer = $("#full-layer");
  var splatLayer = $("#splat-layer");
  var splatStatus = $("#splat-status");
  var splatStatusText = $("#splat-status-text");
  var splatRetry = $("#splat-retry");

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function wrapFrame(v) {
    var n = FRAME_COUNT;
    return ((v % n) + n) % n;
  }

  function formatMb(bytes) {
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function setTopProgress(ratio, active) {
    topProgress.classList.toggle("is-active", active);
    topProgress.style.transform = "scaleX(" + clamp(ratio, 0, 1) + ")";
  }

  function setProgress(loaded, total) {
    if (total > 0) {
      var ratio = Math.min(1, loaded / total);
      loaderFill.classList.remove("is-decoding");
      loaderFill.style.transform = "scaleX(" + Math.max(0.06, ratio) + ")";
      loaderMeta.textContent = Math.round(ratio * 100) + "% · " + formatMb(loaded) + " / " + formatMb(total);
      setTopProgress(ratio, true);
      return;
    }
    loaderFill.style.transform = "scaleX(0.18)";
    loaderMeta.textContent = loaded > 0 ? formatMb(loaded) : "正在载入";
    setTopProgress(loaded > 0 ? 0.18 : 0.04, true);
  }

  function setDecoding() {
    loaderFill.classList.add("is-decoding");
    loaderFill.style.transform = "scaleX(1)";
    loaderMeta.textContent = "正在准备画面";
    setTopProgress(1, true);
  }

  function showError(message) {
    window.__foxKingFailed = true;
    fullReady = false;
    fullFailed = true;
    $("#stage-error-detail").textContent = message;
  }

  function hideError() {
    window.__foxKingFailed = false;
    fullFailed = false;
    stageError.hidden = true;
  }

  function isMobile() {
    return window.innerWidth <= 860;
  }

  function fitScale() {
    var padTop = isMobile() ? 62 : 70;
    var padBot = isMobile() ? 112 : 100;
    var availH = Math.max(160, viewH - padTop - padBot);
    var availW = viewW * (isMobile() ? 0.96 : 0.78);
    return Math.min(availW / VIDEO_W, availH / VIDEO_H);
  }

  function isZoomed() {
    return targetScale > fitScale() * 1.08;
  }

  function faceScale() {
    return fitScale() * (isMobile() ? 2.15 : 2.45);
  }

  function lerpHeadTable(table, f) {
    var wrapped = wrapFrame(f);
    var pos = wrapped / 4;
    var i0 = Math.floor(pos) % 96;
    var i1 = (i0 + 1) % 96;
    var t = pos - Math.floor(pos);
    return table[i0] + (table[i1] - table[i0]) * t;
  }

  function headOffset(f) {
    return {
      x: lerpHeadTable(HEAD_DX_96, f),
      y: lerpHeadTable(HEAD_DY_96, f),
    };
  }

  function zoomWeight() {
    return clamp((scale / fitScale() - 1.0) / 0.8, 0, 1);
  }

  function shownFrame() {
    return drawnFrame >= 0 ? drawnFrame : frame;
  }

  function defaultPanForScale(nextScale, face) {
    if (!face) {
      var yBias = isMobile() ? -viewH * 0.012 : -viewH * 0.018;
      return { x: 0, y: yBias };
    }
    var faceY = HEAD_MEAN_Y;
    var screenY = viewH * (isMobile() ? 0.33 : 0.40);
    return {
      x: 0,
      y: screenY - viewH / 2 - (faceY - VIDEO_H / 2) * nextScale,
    };
  }

  function applyPreset(i, keepFrame) {
    stopAuto();
    presetIndex = i;
    if (i === 2) {
      targetFrame = BACK_FRAME;
      frame = BACK_FRAME;
    }
    if (i === 1) {
      userAdjusted = true;
      targetScale = faceScale();
      var facePan = defaultPanForScale(targetScale, true);
      targetPanX = facePan.x;
      targetPanY = facePan.y;
    } else {
      userAdjusted = false;
      targetScale = fitScale();
      var fullPan = defaultPanForScale(targetScale, false);
      targetPanX = fullPan.x;
      targetPanY = fullPan.y;
    }
    syncControls();
    requestSeek(Math.round(targetFrame));
  }

  function resetView() {
    targetFrame = 0;
    frame = 0;
    userAdjusted = false;
    applyPreset(0, true);
    requestSeek(0);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.75 : 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = viewW + "px";
    canvas.style.height = viewH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!userAdjusted) {
      if (presetIndex === 1) {
        targetScale = faceScale();
        var facePan = defaultPanForScale(targetScale, true);
        targetPanX = facePan.x;
        targetPanY = facePan.y;
      } else {
        targetScale = fitScale();
        var fullPan = defaultPanForScale(targetScale, false);
        targetPanX = fullPan.x;
        targetPanY = fullPan.y;
      }
    } else if (presetIndex === 1) {
      targetScale = faceScale();
      var facePanKeep = defaultPanForScale(targetScale, true);
      targetPanX = facePanKeep.x;
      targetPanY = facePanKeep.y;
    }
    drawScene();
  }

  function keyWhiteBackground(imageData) {
    var data = imageData.data;
    var w = VIDEO_W;
    var h = VIDEO_H;
    var n = w * h;
    var bg = keyWhiteBackground.bg || (keyWhiteBackground.bg = new Uint8Array(n));
    var stack = keyWhiteBackground.stack || (keyWhiteBackground.stack = new Int32Array(n));
    bg.fill(0);
    var sp = 0;

    function isWhite(idx) {
      var o = idx * 4;
      var r = data[o];
      var g = data[o + 1];
      var b = data[o + 2];
      var mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      var mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      return mn >= 238 && (mx - mn) <= 16;
    }

    function isShadow(idx) {
      var y = (idx / w) | 0;
      if (y < (h * 0.86) | 0) return false;
      var o = idx * 4;
      var r = data[o];
      var g = data[o + 1];
      var b = data[o + 2];
      var mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      var mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      return mn >= 118 && (mx - mn) <= 24;
    }

    function push(idx, shadow) {
      if (bg[idx]) return;
      if (isWhite(idx) || (shadow && isShadow(idx))) {
        bg[idx] = 1;
        stack[sp++] = idx;
      }
    }

    var x;
    var y;
    for (x = 0; x < w; x++) {
      push(x, false);
      push((h - 1) * w + x, true);
    }
    for (y = 0; y < h; y++) {
      push(y * w, y > h * 0.86);
      push(y * w + w - 1, y > h * 0.86);
    }

    while (sp) {
      var i = stack[--sp];
      var cx = i % w;
      var cy = (i / w) | 0;
      var shadow = cy > h * 0.86;
      if (cx > 0) push(i - 1, shadow);
      if (cx < w - 1) push(i + 1, shadow);
      if (cy > 0) push(i - w, shadow || cy - 1 > h * 0.86);
      if (cy < h - 1) push(i + w, true);
    }

    for (i = 0; i < n; i++) {
      var o = i * 4;
      if (bg[i]) {
        data[o + 3] = 0;
        continue;
      }
      var px = i % w;
      var py = (i / w) | 0;
      var near = false;
      if (px > 0 && bg[i - 1]) near = true;
      else if (px < w - 1 && bg[i + 1]) near = true;
      else if (py > 0 && bg[i - w]) near = true;
      else if (py < h - 1 && bg[i + w]) near = true;
      else if (px > 0 && py > 0 && bg[i - w - 1]) near = true;
      else if (px < w - 1 && py > 0 && bg[i - w + 1]) near = true;
      else if (px > 0 && py < h - 1 && bg[i + w - 1]) near = true;
      else if (px < w - 1 && py < h - 1 && bg[i + w + 1]) near = true;

      if (!near) {
        data[o + 3] = 255;
        continue;
      }

      var r = data[o];
      var g = data[o + 1];
      var b = data[o + 2];
      var mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      var mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      var chroma = mx - mn;
      var white = clamp((mn - 128) / 100, 0, 1) * clamp((26 - chroma) / 26, 0, 1);
      if (mn >= 228 && chroma <= 14) white = 1;
      var alpha = Math.round(255 * (1 - white));
      if (alpha < 18) {
        data[o + 3] = 0;
        bg[i] = 1;
        continue;
      }
      if (alpha < 255) {
        var af = alpha / 255;
        data[o] = clamp(Math.round((r - 255 * (1 - af)) / af), 0, 255);
        data[o + 1] = clamp(Math.round((g - 255 * (1 - af)) / af), 0, 255);
        data[o + 2] = clamp(Math.round((b - 255 * (1 - af)) / af), 0, 255);
      }
      data[o + 3] = alpha;
    }

    for (i = 0; i < n; i++) {
      if (bg[i] || data[i * 4 + 3] === 0) continue;
      px = i % w;
      py = (i / w) | 0;
      near = false;
      if (px > 0 && data[(i - 1) * 4 + 3] === 0) near = true;
      else if (px < w - 1 && data[(i + 1) * 4 + 3] === 0) near = true;
      else if (py > 0 && data[(i - w) * 4 + 3] === 0) near = true;
      else if (py < h - 1 && data[(i + w) * 4 + 3] === 0) near = true;
      if (!near) continue;
      o = i * 4;
      r = data[o];
      g = data[o + 1];
      b = data[o + 2];
      mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      if (mn >= 188 && (mx - mn) <= 20) {
        data[o + 3] = 0;
      }
    }
  }

  function drawKeyedFrame() {
    if (video.readyState < 2) return false;
    try {
      keyCtx.drawImage(video, 0, 0, VIDEO_W, VIDEO_H);
      var imageData = keyCtx.getImageData(0, 0, VIDEO_W, VIDEO_H);
      keyWhiteBackground(imageData);
      keyCtx.putImageData(imageData, 0, 0);
      keyedReady = true;
      drawnFrame = Math.round(frame);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }

  function drawScene() {
    ctx.clearRect(0, 0, viewW, viewH);
    if (!keyedReady) return;
    var dw = VIDEO_W * scale;
    var dh = VIDEO_H * scale;
    var w = zoomWeight();
    var head = headOffset(shownFrame());
    var dx = (viewW - dw) / 2 + panX - w * head.x * scale;
    var dy = (viewH - dh) / 2 + panY - w * head.y * scale;
    ctx.drawImage(keyCanvas, dx, dy, dw, dh);
  }

  function frameTime(f) {
    var wrapped = wrapFrame(Math.round(f));
    return Math.min(7.999, (wrapped + 0.5) / FPS);
  }

  function currentVideoFrame() {
    if (!isFinite(video.currentTime)) return Math.round(frame);
    return wrapFrame(Math.round(video.currentTime * FPS - 0.5));
  }

  function requestSeek(f) {
    pendingSeek = wrapFrame(Math.round(f));
    pumpSeek();
  }

  function pumpSeek() {
    if (seekBusy || pendingSeek == null || video.readyState < 1) return;
    var next = pendingSeek;
    pendingSeek = null;
    var t = frameTime(next);
    if (Math.abs(video.currentTime - t) < 0.008 && video.readyState >= 2) {
      frame = next;
      drawKeyedFrame();
      drawScene();
      if (pendingSeek != null) pumpSeek();
      return;
    }
    seekBusy = true;
    var done = function () {
      video.removeEventListener("seeked", done);
      if (seekTimer) {
        clearTimeout(seekTimer);
        seekTimer = 0;
      }
      seekBusy = false;
      if (Math.abs(video.currentTime - t) < 0.05 || currentVideoFrame() === next) {
        frame = next;
        drawKeyedFrame();
        drawScene();
      }
      if (pendingSeek != null) pumpSeek();
    };
    video.addEventListener("seeked", done);
    try {
      video.currentTime = t;
    } catch (err) {
      done();
      return;
    }
    seekTimer = window.setTimeout(function () {
      if (!seekBusy) return;
      done();
    }, 420);
  }

  function stopAuto() {
    auto = false;
    if (!video.paused) video.pause();
    $("#play").setAttribute("aria-pressed", "false");
    $("#play").setAttribute("aria-label", "开启自动旋转");
    $("#play").title = "开启优雅微转";
  }

  function startAuto() {
    if (reduceMotion) return;
    auto = true;
    $("#play").setAttribute("aria-pressed", "true");
    $("#play").setAttribute("aria-label", "暂停自动旋转");
    $("#play").title = "暂停微转";
    var playPromise = video.play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(function () {
        stopAuto();
      });
    }
  }

  function applyTheme(next) {
    theme = next;
    app.classList.toggle("theme-obsidian", theme === "obsidian");
    app.classList.toggle("theme-paper", theme === "paper");
    document.documentElement.style.setProperty("--shell-bg", theme === "paper" ? "#e2ddd5" : "#0b0b0d");
    var paper = theme === "paper";
    $("#theme").setAttribute("aria-pressed", paper ? "true" : "false");
    $("#theme").setAttribute("aria-label", paper ? "切换黑曜石棚拍背景" : "切换画廊暖灰白背景");
    $("#theme").title = paper ? "切换黑曜石棚拍背景" : "切换画廊暖灰白背景";
    document.querySelector('meta[name="theme-color"]').setAttribute("content", paper ? "#e2ddd5" : "#0b0b0d");
  }

  function setHelp(open) {
    helpPopover.hidden = !open;
    helpBtn.setAttribute("aria-expanded", open ? "true" : "false");
    helpBtn.classList.toggle("is-active", open);
  }

  function zoomAt(factor, cx, cy) {
    var prev = targetScale;
    var minS = fitScale() * 0.92;
    var maxS = fitScale() * 2.0;
    targetScale = clamp(targetScale * factor, minS, maxS);
    var k = targetScale / prev;
    var originX = (cx == null ? viewW / 2 : cx) - viewW / 2;
    var originY = (cy == null ? viewH / 2 : cy) - viewH / 2;
    targetPanX = originX - (originX - targetPanX) * k;
    targetPanY = originY - (originY - targetPanY) * k;
    userAdjusted = targetScale > fitScale() * 1.04;
    if (targetScale <= fitScale() * 1.03) {
      userAdjusted = false;
      presetIndex = 0;
      var fullPan = defaultPanForScale(fitScale(), false);
      targetPanX = fullPan.x;
      targetPanY = fullPan.y;
      targetScale = fitScale();
      syncControls();
    }
  }

  function waitForEvent(el, name, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var timer = window.setTimeout(function () {
        el.removeEventListener(name, onOk);
        el.removeEventListener("error", onErr);
        reject(new Error("视频准备超时"));
      }, timeoutMs);
      function onOk() {
        clearTimeout(timer);
        el.removeEventListener("error", onErr);
        resolve();
      }
      function onErr() {
        clearTimeout(timer);
        el.removeEventListener(name, onOk);
        reject(new Error("视频解码失败"));
      }
      el.addEventListener(name, onOk, { once: true });
      el.addEventListener("error", onErr, { once: true });
    });
  }

  async function fetchVideoBytes(url, hint, onProgress) {
    var response = await fetch(url);
    if (!response.ok) throw new Error("影像下载失败 (" + response.status + ")");
    var headerTotal = Number(response.headers.get("Content-Length") || 0);
    var total = headerTotal > 0 ? headerTotal : hint;
    if (!response.body) {
      var buf = await response.arrayBuffer();
      onProgress(buf.byteLength, total || buf.byteLength);
      return new Blob([buf], { type: "video/mp4" });
    }
    var reader = response.body.getReader();
    var chunks = [];
    var loaded = 0;
    onProgress(0, total);
    while (true) {
      var step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      loaded += step.value.byteLength;
      onProgress(loaded, total);
    }
    onProgress(loaded, total || loaded);
    return new Blob(chunks, { type: "video/mp4" });
  }

  async function attachVideo(blobOrUrl) {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("muted", "");
    if (typeof blobOrUrl === "string") {
      video.src = blobOrUrl;
    } else {
      objectUrl = URL.createObjectURL(blobOrUrl);
      video.src = objectUrl;
    }
    video.load();
    if (video.readyState < 2) await waitForEvent(video, "loadeddata", 20000);
    try {
      var p = video.play();
      if (p && p.then) await p;
      video.pause();
    } catch (err) {
      /* iOS may reject play() until a gesture; seeking can still work after loadeddata */
    }
    var startAt = frameTime(0);
    if (Math.abs(video.currentTime - startAt) >= 0.008 || video.readyState < 2) {
      var startSeek = waitForEvent(video, "seeked", 8000);
      video.currentTime = startAt;
      try {
        await startSeek;
      } catch (err) {
        if (video.readyState < 2) throw err;
      }
    }
    if (video.readyState < 2) await waitForEvent(video, "loadeddata", 8000);
  }

  function videoSeekWorks() {
    var target = frameTime(12);
    return new Promise(function (resolve) {
      var finished = false;
      var timer = window.setTimeout(function () {
        if (finished) return;
        finished = true;
        video.removeEventListener("seeked", onSeeked);
        resolve(Math.abs(video.currentTime - target) < 0.08);
      }, 1200);
      function onSeeked() {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        resolve(Math.abs(video.currentTime - target) < 0.08);
      }
      video.addEventListener("seeked", onSeeked);
      try {
        video.currentTime = target;
      } catch (err) {
        finished = true;
        window.clearTimeout(timer);
        video.removeEventListener("seeked", onSeeked);
        resolve(false);
      }
    });
  }

  async function seekVideoTo(f) {
    var t = frameTime(f);
    if (Math.abs(video.currentTime - t) < 0.008 && video.readyState >= 2) return;
    var pending = waitForEvent(video, "seeked", 4000).catch(function () {});
    video.currentTime = t;
    await pending;
  }

  async function attachPlayableVideo(blob, url) {
    try {
      await attachVideo(blob);
      if (await videoSeekWorks()) {
        await seekVideoTo(0);
        return;
      }
    } catch (blobErr) {
      console.warn(blobErr);
    }
    console.warn("Blob 定位失败，改用原始影像地址");
    await attachVideo(url);
    await seekVideoTo(0);
  }

  function hideInitialLoader() {
    initialLoading = false;
    loader.classList.add("is-hidden");
    loader.setAttribute("aria-busy", "false");
    loader.setAttribute("aria-hidden", "true");
    window.setTimeout(function () { loader.hidden = true; }, 480);
    window.setTimeout(function () { dragHint.classList.add("is-hidden"); }, 4200);
  }

  async function load() {
    if (busy || fullReady) return;
    busy = true;
    hideError();
    fullProgress = 0;
    keyedReady = false;
    function videoProgress(loaded, total) {
      fullProgress = total > 0 ? Math.min(1, loaded / total) : 0;
      if (requestedMode === 0 && mode !== 0) syncControls();
    }

    try {
      try {
        var blob = await fetchVideoBytes(SCRUB_URL, SCRUB_BYTES, videoProgress);
        await attachPlayableVideo(blob, SCRUB_URL);
      } catch (scrubErr) {
        console.warn(scrubErr);
        blob = await fetchVideoBytes(PREVIEW_URL, PREVIEW_BYTES, videoProgress);
        await attachPlayableVideo(blob, PREVIEW_URL);
      }

      frame = 0;
      targetFrame = 0;
      var fullPan = defaultPanForScale(fitScale(), false);
      scale = targetScale = fitScale();
      panX = targetPanX = fullPan.x;
      panY = targetPanY = fullPan.y;
      if (!drawKeyedFrame()) throw new Error("无法绘制画面");
      drawScene();
      fullReady = true;
      window.__foxKingFailed = false;
      if (requestedMode === 0) {
        commitMode(0);
        if (initialLoading) hideInitialLoader();
        window.ready = true;
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : "请重试");
      console.error(err);
    } finally {
      busy = false;
      syncControls();
    }
  }

  retryBtn.addEventListener("click", function () { load(); });

  function syncControls() {
    var playing = mode === 0 ? auto : !!(splat && splat.state().auto);
    $("#play").setAttribute("aria-pressed", playing ? "true" : "false");
    $("#play").setAttribute("aria-label", playing ? "暂停自动旋转" : "开启自动旋转");
    $("#play").title = playing ? "暂停微转" : "开启优雅微转";
    document.querySelectorAll(".preset-btn").forEach(function (b) {
      var i = Number(b.dataset.preset);
      b.classList.toggle("is-active", i === mode);
      b.classList.toggle("is-pending", requestedMode !== mode && i === requestedMode);
      b.setAttribute("aria-pressed", i === mode ? "true" : "false");
    });
    stageError.hidden = !(fullFailed && mode === 0);
    loader.style.visibility = "visible";

    var pendingFull = requestedMode === 0 && !fullReady;
    var pendingSplat = requestedMode !== 0 && !splat && (requestedMode !== mode || initialLoading);
    var failedFull = fullFailed && requestedMode === 0 && mode !== 0;
    var failedSplat = splatFailed && failedRequest !== 0;

    if (initialLoading && !splatFailed) {
      loaderMeta.textContent = splatProgress > 0 ? Math.round(splatProgress * 100) + "%" : "正在载入";
      loaderFill.style.transform = "scaleX(" + Math.max(.06, splatProgress) + ")";
    }

    splatStatus.hidden = !((pendingFull || (pendingSplat && !initialLoading) || failedFull || failedSplat));
    if (!splatStatus.hidden) {
      if (failedFull) splatStatusText.textContent = "全身影像加载失败";
      else if (failedSplat) splatStatusText.textContent = "三维模型加载失败";
      else if (pendingFull) splatStatusText.textContent = "正在载入全身影像" + (fullProgress > 0 ? " " + Math.round(fullProgress * 100) + "%" : "");
      else splatStatusText.textContent = "正在载入三维模型" + (splatProgress > 0 ? " " + Math.round(splatProgress * 100) + "%" : "");
      splatRetry.hidden = !(failedFull || failedSplat);
    }
  }

  var failedRequest = 0;

  function stopAllAuto() {
    stopAuto();
    if (splat) splat.setAuto(false);
    syncControls();
  }

  function showLayer() {
    var isSplat = mode !== 0;
    app.dataset.mode = isSplat ? "splat" : "full";
    fullLayer.inert = isSplat;
    splatLayer.inert = !isSplat;
    fullLayer.setAttribute("aria-hidden", isSplat ? "true" : "false");
    splatLayer.setAttribute("aria-hidden", isSplat ? "false" : "true");
    dragHint.classList.add("is-hidden");
    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(function () {
      if (mode === 0 && splat) splat.hide();
    }, reduceMotion ? 0 : 340);
  }

  function commitMode(i) {
    var entering = mode === 0 && i !== 0;
    mode = i;
    requestedMode = i;
    failedRequest = 0;
    pts.clear();
    resetPinchTrack();
    if (i === 0) {
      if (splat) splat.deactivate();
      if (fullReady) applyPreset(0, true);
    } else {
      stopAuto();
      splat.show(i, entering);
    }
    showLayer();
    syncControls();
  }

  function ensureSplat() {
    if (splat) return Promise.resolve(splat);
    if (splatPromise) return splatPromise;
    splatFailed = false;
    splatProgress = 0;
    splatPromise = import("/joker-xue-3d/fox-king/viewer-3d.js?v=9r2")
      .then(function (m) {
        return m.createViewer({
          onProgress: function (p) { splatProgress = p; syncControls(); },
          onStopAuto: function () { syncControls(); },
          onReset: function () { resetActive(); }
        });
      })
      .then(function (viewer) {
        splat = viewer;
        window.splatReady = true;
        window.ready = true;
        hideInitialLoader();
        if (requestedMode !== 0) {
          var wasPlaying = auto;
          stopAuto();
          commitMode(requestedMode);
          if (wasPlaying && !reduceMotion) splat.setAuto(true);
          syncControls();
        } else {
          syncControls();
        }
        window.setTimeout(function () { load(); }, 1500);
        return viewer;
      })
      .catch(function (err) {
        console.error(err);
        failedRequest = requestedMode;
        requestedMode = mode;
        splatFailed = true;
        splatPromise = null;
        if (failedRequest === 0 && initialLoading) {
          // Keep a retry option if the user also requested another view.
          failedRequest = mode || 1;
        }
        if (initialLoading) hideInitialLoader();
        syncControls();
        return null;
      });
    return splatPromise;
  }

  function selectMode(i) {
    if (i < 0 || i > 2 || !Number.isInteger(i)) return;
    failedRequest = 0;
    stopAllAuto();
    if (i === 0) {
      requestedMode = 0;
      if (fullReady) {
        commitMode(0);
      } else {
        syncControls();
        load();
      }
    } else if (splat) {
      commitMode(i);
    } else {
      requestedMode = i;
      syncControls();
      ensureSplat();
    }
  }

  function resetActive() {
    failedRequest = 0;
    requestedMode = mode;
    stopAllAuto();
    if (mode === 0) {
      resetView();
    } else if (splat) {
      splat.show(mode, false);
    }
    syncControls();
  }

  $("#reset").onclick = resetActive;
  canvas.ondblclick = function () { if (mode === 0) resetView(); };
  splatRetry.onclick = function () {
    if (fullFailed && requestedMode === 0) selectMode(0);
    else selectMode(failedRequest || 1);
  };

  $("#theme").onclick = function () {
    applyTheme(theme === "obsidian" ? "paper" : "obsidian");
    syncControls();
  };

  $("#play").onclick = function () {
    if (mode === 0) {
      if (!fullReady) return;
      if (auto) stopAuto();
      else startAuto();
    } else if (splat) {
      splat.setAuto(!splat.state().auto);
    }
    syncControls();
  };

  helpBtn.onclick = function () { setHelp(helpPopover.hidden); };
  $("#help-close").onclick = function () { setHelp(false); };
  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") setHelp(false);
  });

  document.querySelectorAll(".preset-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      selectMode(Number(b.dataset.preset));
    });
  });

  canvas.addEventListener("wheel", function (p) {
    p.preventDefault();
    zoomAt(Math.exp(p.deltaY * 0.0012), p.clientX, p.clientY);
  }, { passive: false });

  var pts = new Map();
  var dragMode = "rotate";
  var lastPinch = 0;
  var lastMidX = 0;
  var lastMidY = 0;
  var hasLastMid = false;
  var moved = false;

  function distance() {
    var values = Array.from(pts.values());
    if (values.length < 2) return 0;
    return Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
  }

  function midpoint() {
    var values = Array.from(pts.values());
    return {
      x: (values[0].x + values[1].x) / 2,
      y: (values[0].y + values[1].y) / 2,
    };
  }

  function resetPinchTrack() {
    lastPinch = 0;
    hasLastMid = false;
    lastMidX = 0;
    lastMidY = 0;
  }

  function wantsDesktopPan(p) {
    if (!isZoomed()) return false;
    if (p.pointerType === "touch") return false;
    if (p.button === 2) return true;
    return p.button === 0 && p.shiftKey;
  }

  function rotateBy(dx) {
    var sensitivity = isZoomed() ? 0.28 : 0.42;
    targetFrame = wrapFrame(targetFrame - dx * sensitivity);
    requestSeek(targetFrame);
  }

  canvas.addEventListener("contextmenu", function (p) {
    p.preventDefault();
  });

  canvas.addEventListener("pointerdown", function (p) {
    stopAuto();
    dragHint.classList.add("is-hidden");
    if (p.button === 2) p.preventDefault();
    try {
      canvas.setPointerCapture(p.pointerId);
    } catch (err) {
      /* Synthetic test events may not support capture. */
    }
    pts.set(p.pointerId, p);
    moved = false;
    if (pts.size === 2) {
      dragMode = "pinch";
      lastPinch = distance();
      var mid = midpoint();
      lastMidX = mid.x;
      lastMidY = mid.y;
      hasLastMid = true;
    } else if (wantsDesktopPan(p)) {
      dragMode = "pan";
      resetPinchTrack();
    } else {
      dragMode = "rotate";
      resetPinchTrack();
    }
  });

  canvas.addEventListener("pointermove", function (p) {
    var old = pts.get(p.pointerId);
    if (!old) return;
    var dx = p.x - old.x;
    var dy = p.y - old.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    pts.set(p.pointerId, p);

    if (pts.size === 2) {
      var d = distance();
      if (lastPinch > 0 && d > 0) zoomAt(d / lastPinch);
      lastPinch = d;
      var mid = midpoint();
      if (hasLastMid && isZoomed()) {
        targetPanX += mid.x - lastMidX;
        targetPanY += mid.y - lastMidY;
      }
      lastMidX = mid.x;
      lastMidY = mid.y;
      hasLastMid = true;
      return;
    }

    if (dragMode === "pan") {
      targetPanX += dx;
      targetPanY += dy;
    } else {
      rotateBy(dx);
    }
  });

  function endPointer(p) {
    pts.delete(p.pointerId);
    if (pts.size < 2) resetPinchTrack();
    if (pts.size === 1) {
      dragMode = "rotate";
    }
    if (pts.size === 0 && !moved) {
      var now = Date.now();
      if (now - lastTap < 320) resetView();
      lastTap = now;
    }
  }

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("lostpointercapture", function (p) {
    if (pts.has(p.pointerId)) endPointer(p);
  });

  canvas.addEventListener("keydown", function (ev) {
    var step = ev.shiftKey ? 8 : 3;
    if (ev.key === "ArrowLeft") {
      targetFrame = wrapFrame(targetFrame - step);
      requestSeek(targetFrame);
      stopAuto();
      ev.preventDefault();
    } else if (ev.key === "ArrowRight") {
      targetFrame = wrapFrame(targetFrame + step);
      requestSeek(targetFrame);
      stopAuto();
      ev.preventDefault();
    } else if (ev.key === "+" || ev.key === "=") {
      zoomAt(1.08);
      ev.preventDefault();
    } else if (ev.key === "-" || ev.key === "_") {
      zoomAt(0.92);
      ev.preventDefault();
    } else if (ev.key === "1") selectMode(0);
    else if (ev.key === "2") selectMode(1);
    else if (ev.key === "3") selectMode(2);
    else if (ev.key === "0" || ev.key === "Home") resetActive();
  });

  var prev = 0;
  function tick(ms) {
    if (mode !== 0) {
      prev = ms;
      requestAnimationFrame(tick);
      return;
    }
    var dt = Math.min(0.08, (ms - prev) / 1000 || 0.016);
    var f = 1 - Math.exp(-14 * dt);
    prev = ms;

    if (auto && !video.paused) {
      frame = currentVideoFrame();
      targetFrame = frame;
      if (drawnFrame !== Math.round(frame) || video.readyState >= 2) {
        drawKeyedFrame();
      }
    } else {
      var diff = targetFrame - frame;
      if (diff > FRAME_COUNT / 2) diff -= FRAME_COUNT;
      if (diff < -FRAME_COUNT / 2) diff += FRAME_COUNT;
      frame = wrapFrame(frame + diff * Math.min(1, f * 1.4));
    }

    scale += (targetScale - scale) * f;
    panX += (targetPanX - panX) * f;
    panY += (targetPanY - panY) * f;
    drawScene();
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(tick);

  window.pose = function (nextFrame) {
    targetFrame = wrapFrame(nextFrame);
    requestSeek(targetFrame);
  };
  window.loadLook = load;
  window.foxKingState = function () {
    return {
      mode: mode,
      requestedMode: requestedMode,
      auto: mode === 0 ? auto : !!(splat && splat.state().auto),
      splatReady: !!splat,
      fullReady: fullReady,
      splat: splat ? splat.state() : null,
      frame: Math.round(targetFrame),
      scale: targetScale,
      panX: targetPanX,
      panY: targetPanY,
      drawnPanX: panX,
      drawnPanY: panY,
      drawnScale: scale,
      drawnFrame: drawnFrame,
      preset: presetIndex,
      theme: theme,
      ready: !!window.ready,
      zoomWeight: zoomWeight(),
    };
  };

  showLayer();
  dragHint.classList.remove("is-hidden");
  syncControls();
  ensureSplat();
})();
