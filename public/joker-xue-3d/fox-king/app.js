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
    window.ready = false;
    loader.classList.add("is-hidden");
    loader.setAttribute("aria-busy", "false");
    stageError.hidden = false;
    $("#stage-error-detail").textContent = message;
    setTopProgress(0, false);
  }

  function hideError() {
    window.__foxKingFailed = false;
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

  function defaultPanForScale(nextScale, face) {
    if (!face) {
      var yBias = isMobile() ? -viewH * 0.012 : -viewH * 0.018;
      return { x: 0, y: yBias };
    }
    var faceY = VIDEO_H * 0.155;
    var screenY = viewH * (isMobile() ? 0.40 : 0.42);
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
    document.querySelectorAll(".preset-btn").forEach(function (b, j) {
      b.classList.toggle("is-active", i === j);
    });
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
    var dx = (viewW - dw) / 2 + panX;
    var dy = (viewH - dh) / 2 + panY;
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
      frame = next;
      drawKeyedFrame();
      drawScene();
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
    }, 180);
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
    var maxS = fitScale() * 4.2;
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
      document.querySelectorAll(".preset-btn").forEach(function (b, j) {
        b.classList.toggle("is-active", j === 0);
      });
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
    video.currentTime = frameTime(0);
    if (video.readyState < 2) await waitForEvent(video, "seeked", 8000);
  }

  async function load() {
    if (busy) return;
    busy = true;
    window.ready = false;
    hideError();
    keyedReady = false;
    loader.hidden = false;
    loader.classList.remove("is-hidden");
    loader.setAttribute("aria-busy", "true");
    loader.removeAttribute("aria-hidden");
    dragHint.classList.remove("is-hidden");
    setProgress(0, SCRUB_BYTES);

    try {
      var blob;
      try {
        blob = await fetchVideoBytes(SCRUB_URL, SCRUB_BYTES, setProgress);
        setDecoding();
        await attachVideo(blob);
      } catch (scrubErr) {
        console.warn(scrubErr);
        setProgress(0, PREVIEW_BYTES);
        blob = await fetchVideoBytes(PREVIEW_URL, PREVIEW_BYTES, setProgress);
        setDecoding();
        await attachVideo(blob);
      }

      frame = 0;
      targetFrame = 0;
      applyPreset(0, true);
      scale = targetScale;
      panX = targetPanX;
      panY = targetPanY;
      if (!drawKeyedFrame()) throw new Error("无法绘制画面");
      drawScene();
      loader.classList.add("is-hidden");
      loader.setAttribute("aria-busy", "false");
      loader.setAttribute("aria-hidden", "true");
      window.setTimeout(function () { loader.hidden = true; }, 480);
      setTopProgress(1, false);
      window.ready = true;
      window.__foxKingFailed = false;
      loader.setAttribute("aria-hidden", "true");
      window.setTimeout(function () { dragHint.classList.add("is-hidden"); }, 4200);
    } catch (err) {
      showError(err instanceof Error ? err.message : "请重试");
      console.error(err);
    } finally {
      busy = false;
    }
  }

  retryBtn.addEventListener("click", function () { load(); });

  $("#reset").onclick = function () { resetView(); };
  canvas.ondblclick = function () { resetView(); };

  $("#theme").onclick = function () {
    applyTheme(theme === "obsidian" ? "paper" : "obsidian");
  };

  $("#play").onclick = function () {
    if (auto) stopAuto();
    else startAuto();
  };

  helpBtn.onclick = function () { setHelp(helpPopover.hidden); };
  $("#help-close").onclick = function () { setHelp(false); };
  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") setHelp(false);
  });

  document.querySelectorAll(".preset-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      applyPreset(Number(b.dataset.preset), true);
    });
  });

  canvas.addEventListener("wheel", function (p) {
    p.preventDefault();
    zoomAt(Math.exp(p.deltaY * 0.0012), p.clientX, p.clientY);
  }, { passive: false });

  var pts = new Map();
  var dragMode = "rotate";
  var lastPinch = 0;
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

  canvas.addEventListener("pointerdown", function (p) {
    stopAuto();
    dragHint.classList.add("is-hidden");
    canvas.setPointerCapture(p.pointerId);
    pts.set(p.pointerId, p);
    moved = false;
    if (pts.size === 2) {
      dragMode = "pinch";
      lastPinch = distance();
    } else if (isZoomed()) {
      dragMode = "pan";
    } else {
      dragMode = "rotate";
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
      if (isZoomed()) {
        targetPanX += p.x - old.x;
        targetPanY += p.y - old.y;
      }
      return;
    }

    if (dragMode === "pan" || (isZoomed() && Math.abs(dy) > Math.abs(dx))) {
      targetPanX += dx;
      targetPanY += dy;
      if (Math.abs(dx) > 1.5) {
        targetFrame = wrapFrame(targetFrame - dx * 0.28);
        requestSeek(targetFrame);
      }
    } else {
      targetFrame = wrapFrame(targetFrame - dx * 0.42);
      requestSeek(targetFrame);
    }
  });

  function endPointer(p) {
    pts.delete(p.pointerId);
    if (pts.size < 2) lastPinch = 0;
    if (pts.size === 1) {
      dragMode = isZoomed() ? "pan" : "rotate";
    }
    if (pts.size === 0 && !moved) {
      var now = Date.now();
      if (now - lastTap < 320) resetView();
      lastTap = now;
    }
  }

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("lostpointercapture", function (p) { pts.delete(p.pointerId); });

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
    } else if (ev.key === "1") applyPreset(0, true);
    else if (ev.key === "2") applyPreset(1, true);
    else if (ev.key === "3") applyPreset(2, true);
    else if (ev.key === "0" || ev.key === "Home") resetView();
  });

  var prev = 0;
  function tick(ms) {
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
      frame: Math.round(targetFrame),
      scale: targetScale,
      panX: targetPanX,
      panY: targetPanY,
      preset: presetIndex,
      theme: theme,
      ready: !!window.ready,
    };
  };

  load();
})();
