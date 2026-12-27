import * as T from "three";
import { SparkRenderer, SplatMesh } from "./lib/spark.module.min.js";

const MODEL = {
  file: "outfit1_fox_2026_v2",
  url: "/joker-xue-3d/fox-king/assets/models/outfit1_fox_2026_v2.spz",
  bytesHint: 13601227,
};

const $ = (s) => document.querySelector(s);
const app = $("#app");
const canvas = $("#stage");
const loader = $("#loader");
const loaderFill = $("#loader-fill");
const loaderMeta = $("#loader-meta");
const topProgress = $("#top-progress");
const retryBtn = $("#retry");
const stageError = $("#stage-error");
const helpBtn = $("#help");
const helpPopover = $("#help-popover");
const dragHint = $("#drag-hint");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
} catch (err) {
  showError("当前浏览器无法创建 WebGL，请换用支持三维的浏览器");
  console.error(err);
  throw err;
}

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(26, 1, 0.02, 60);
const spark = new SparkRenderer({ renderer });
scene.add(spark);

let mesh;
let auto = false;
let a = 0;
let e = 0;
let r = 5;
let y = 0.89;
let A = a;
let E = e;
let R = r;
let Y = y;
let busy = false;
let theme = "obsidian";

function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function setTopProgress(ratio, active) {
  topProgress.classList.toggle("is-active", active);
  topProgress.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
}

function setProgress({ loaded = 0, total = 0, phase = "download" } = {}) {
  loaderFill.classList.toggle("is-decoding", phase === "decode");
  if (phase === "decode") {
    loaderFill.style.transform = "scaleX(1)";
    loaderMeta.textContent = "RENDERING 3D";
    setTopProgress(1, true);
    return;
  }
  if (total > 0) {
    const ratio = Math.min(1, loaded / total);
    loaderFill.style.transform = `scaleX(${Math.max(0.06, ratio)})`;
    loaderMeta.textContent = `${Math.round(ratio * 100)}% · ${formatMb(loaded)} / ${formatMb(total)}`;
    setTopProgress(ratio, true);
    return;
  }
  loaderFill.style.transform = "scaleX(0.18)";
  loaderMeta.textContent = loaded > 0 ? formatMb(loaded) : "0% · 0.0 MB";
  setTopProgress(loaded > 0 ? 0.18 : 0, true);
}

function showError(message) {
  loader.classList.add("is-hidden");
  loader.setAttribute("aria-busy", "false");
  stageError.hidden = false;
  $("#stage-error-detail").textContent = message;
  setTopProgress(0, false);
}

function hideError() {
  stageError.hidden = true;
}

function resize() {
  const mobile = innerWidth <= 860;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}

resize();
addEventListener("resize", resize);

function stop() {
  auto = false;
  $("#play").setAttribute("aria-pressed", "false");
  $("#play").setAttribute("aria-label", "开启自动旋转");
  $("#play").title = "开启优雅微转";
}

function preset(i) {
  stop();
  A = Math.round(a / (2 * Math.PI)) * 2 * Math.PI + (i === 2 ? Math.PI : 0);
  E = 0;
  R = i === 1 ? 1.13 : innerWidth <= 860 ? 5.25 : 4.95;
  Y = i === 1 ? 1.686 : 0.94;
  document.querySelectorAll(".preset-btn").forEach((b, j) => {
    b.classList.toggle("is-active", i === j);
  });
}

document.querySelectorAll(".preset-btn").forEach((b) => {
  b.addEventListener("click", () => preset(Number(b.dataset.preset)));
});

$("#reset").onclick = () => preset(0);
canvas.ondblclick = () => preset(0);

function applyTheme(next) {
  theme = next;
  app.classList.toggle("theme-obsidian", theme === "obsidian");
  app.classList.toggle("theme-paper", theme === "paper");
  document.documentElement.style.setProperty("--shell-bg", theme === "paper" ? "#e2ddd5" : "#0b0b0d");
  const paper = theme === "paper";
  $("#theme").setAttribute("aria-pressed", paper ? "true" : "false");
  $("#theme").setAttribute("aria-label", paper ? "切换黑曜石棚拍背景" : "切换画廊暖灰白背景");
  $("#theme").title = paper ? "切换黑曜石棚拍背景" : "切换画廊暖灰白背景";
  document.querySelector('meta[name="theme-color"]').setAttribute("content", paper ? "#e2ddd5" : "#0b0b0d");
}

$("#theme").onclick = () => applyTheme(theme === "obsidian" ? "paper" : "obsidian");

$("#play").onclick = () => {
  auto = !auto;
  $("#play").setAttribute("aria-pressed", auto ? "true" : "false");
  $("#play").setAttribute("aria-label", auto ? "暂停自动旋转" : "开启自动旋转");
  $("#play").title = auto ? "暂停微转" : "开启优雅微转";
};

function setHelp(open) {
  helpPopover.hidden = !open;
  helpBtn.setAttribute("aria-expanded", open ? "true" : "false");
  helpBtn.classList.toggle("is-active", open);
}

helpBtn.onclick = () => setHelp(helpPopover.hidden);
$("#help-close").onclick = () => setHelp(false);
addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") setHelp(false);
});

async function fetchModelBytes(url, onProgress) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`模型下载失败 (${response.status})`);
  const headerTotal = Number(response.headers.get("Content-Length") || 0);
  const total = headerTotal > 0 ? headerTotal : 0;

  if (!response.body) {
    const buffer = new Uint8Array(await response.arrayBuffer());
    onProgress({ loaded: buffer.byteLength, total: total || buffer.byteLength });
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;
  onProgress({ loaded: 0, total });
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress({ loaded, total });
  }

  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  onProgress({ loaded, total: total || loaded });
  return bytes;
}

async function load() {
  if (busy) return;
  busy = true;
  window.ready = false;
  hideError();
  loader.classList.remove("is-hidden");
  loader.setAttribute("aria-busy", "true");
  dragHint.classList.remove("is-hidden");
  setProgress({ loaded: 0, total: MODEL.bytesHint });

  let next;
  try {
    const fileBytes = await fetchModelBytes(MODEL.url, setProgress);
    setProgress({ phase: "decode" });
    next = new SplatMesh({ fileBytes, fileName: `${MODEL.file}.spz` });
    await next.initialized;
    if (mesh) {
      scene.remove(mesh);
      mesh.dispose();
    }
    mesh = next;
    mesh.position.y = 0.94;
    scene.add(mesh);
    window.model = mesh;
    preset(0);
    a = A;
    e = E;
    r = R;
    y = Y;
    loader.classList.add("is-hidden");
    loader.setAttribute("aria-busy", "false");
    setTopProgress(1, false);
    window.ready = true;
    window.setTimeout(() => dragHint.classList.add("is-hidden"), 4200);
  } catch (err) {
    next?.dispose();
    showError(err instanceof Error ? err.message : "请重试");
    console.error(err);
  } finally {
    busy = false;
  }
}

retryBtn.addEventListener("click", () => load());

let prev = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.08, (ms - prev) / 1000);
  const f = 1 - Math.exp(-12 * dt);
  prev = ms;
  if (auto && !reduceMotion) A += dt * 0.22;
  a += (A - a) * f;
  e += (E - e) * f;
  r += (R - r) * f;
  y += (Y - y) * f;
  camera.position.set(r * Math.sin(a) * Math.cos(e), y + r * Math.sin(e), r * Math.cos(a) * Math.cos(e));
  camera.lookAt(0, y, 0);
  renderer.render(scene, camera);
});

const pts = new Map();
const distance = () => {
  const [p, q] = pts.values();
  return Math.hypot(p.x - q.x, p.y - q.y);
};

function zoom(k) {
  R = T.MathUtils.clamp(R * k, 0.76, 9);
}

canvas.addEventListener("wheel", (p) => {
  p.preventDefault();
  zoom(Math.exp(p.deltaY * 0.001));
}, { passive: false });

canvas.addEventListener("pointerdown", (p) => {
  stop();
  dragHint.classList.add("is-hidden");
  canvas.setPointerCapture(p.pointerId);
  pts.set(p.pointerId, p);
});

canvas.addEventListener("pointermove", (p) => {
  const old = pts.get(p.pointerId);
  if (!old) return;
  if (pts.size === 2) {
    const d = distance();
    pts.set(p.pointerId, p);
    zoom(d / Math.max(1, distance()));
  } else {
    A -= (p.x - old.x) * 0.008;
    E = T.MathUtils.clamp(E + (p.y - old.y) * 0.005, -0.7, 0.88);
    pts.set(p.pointerId, p);
  }
});

canvas.addEventListener("pointerup", (p) => pts.delete(p.pointerId));
canvas.addEventListener("pointercancel", (p) => pts.delete(p.pointerId));
canvas.addEventListener("lostpointercapture", (p) => pts.delete(p.pointerId));

canvas.addEventListener("keydown", (ev) => {
  const step = ev.shiftKey ? 0.18 : 0.08;
  if (ev.key === "ArrowLeft") { A -= step; stop(); ev.preventDefault(); }
  else if (ev.key === "ArrowRight") { A += step; stop(); ev.preventDefault(); }
  else if (ev.key === "ArrowUp") { E = T.MathUtils.clamp(E + step * 0.6, -0.7, 0.88); stop(); ev.preventDefault(); }
  else if (ev.key === "ArrowDown") { E = T.MathUtils.clamp(E - step * 0.6, -0.7, 0.88); stop(); ev.preventDefault(); }
  else if (ev.key === "+" || ev.key === "=") { zoom(0.9); ev.preventDefault(); }
  else if (ev.key === "-" || ev.key === "_") { zoom(1.1); ev.preventDefault(); }
  else if (ev.key === "1") preset(0);
  else if (ev.key === "2") preset(1);
  else if (ev.key === "3") preset(2);
  else if (ev.key === "0" || ev.key === "Home") preset(0);
});

window.pose = (angle, tilt, face) => {
  preset(face ? 1 : 0);
  A = a = angle;
  E = e = tilt;
  r = R;
  y = Y;
};
window.loadLook = load;
load();
