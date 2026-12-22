"use strict";

const byId = id => document.getElementById(id);
const profiles = {
  leve: { memory: 32, workers: 1, particles: 8000, nodes: 400 },
  medio: { memory: 128, workers: 2, particles: 20000, nodes: 1000 },
  intenso: { memory: 384, workers: 4, particles: 40000, nodes: 2000 }
};
const sliders = Object.keys(profiles.leve);
const presets = document.querySelectorAll("[data-profile]");
const format = value => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const clock = seconds => seconds >= 60 ? "01:00" : "00:" + String(Math.floor(seconds)).padStart(2, "0");
const scene = byId("scene");
const ctx = scene.getContext("2d", { alpha: false });
const maxWorkers = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
byId("workers").max = maxWorkers;
let active = null;
let report = null;

// A tilted torus with a travelling wave along its major and minor axes.
// The preview is deterministic and painted once, without a running animation loop.
function draw(t, count) {
  const { width: w, height: h } = scene;
  const size = Math.min(w * 0.31, h * (w / h < 1.55 ? 0.38 : 0.43));
  const { sin, cos, PI } = Math;
  ctx.fillStyle = "#0a111c";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  const step = Math.max(14, size / 9);
  ctx.fillStyle = "#41557466";
  for (let x = 0; x < w / 2; x += step) {
    for (let y = 0; y < h / 2; y += step) {
      for (const sign of [-1, 1]) {
        ctx.fillRect(sign * x, y, 1, 1);
        ctx.fillRect(sign * x, -y, 1, 1);
      }
    }
  }
  ctx.scale(size, size);
  ctx.rotate(-0.29);
  ctx.scale(1.1, .88);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.65);
  glow.addColorStop(0, "#0d162600");
  glow.addColorStop(.42, "#ff632320");
  glow.addColorStop(.64, "#ff63230e");
  glow.addColorStop(1, "#ff632300");
  ctx.fillStyle = glow;
  ctx.fillRect(-2, -2, 4, 4);
  ctx.globalCompositeOperation = "lighter";
  const strands = count / 200;
  const dot = .0068 * Math.pow(20000 / count, .24);
  for (let j = 0; j < strands; j++) {
    const v = 2 * PI * j / strands;
    const scatter = j % 7 === 0;
    ctx.fillStyle = scatter ? "#ff844077" : j % 13 === 0 ? "#ffdec4" : j % 4 === 0 ? "#ff5726ca" : "#de461797";
    ctx.strokeStyle = j % 13 === 0 ? "#ffa05663" : "#ff5f2220";
    ctx.lineWidth = .002;
    ctx.beginPath();
    for (let i = 0; i < 200; i++) {
      const u = (i + .4 * sin(v * 8)) * PI / 100 + .14 * t;
      const twist = v + 2 * u - .55 * t + .65 * sin(3 * u + t * .5);
      const spread = scatter ? .37 * sin(125.73 * i + j * 178.41) : .015 * cos(v * 11);
      const tube = .29 + spread + .085 * sin(3 * u - .82 * t);
      const radius = .92 + tube * cos(twist) + .059 * sin(4 * u + t * .51);
      const x = radius * cos(u);
      const y = radius * sin(u) * .67 + tube * sin(twist) * .92 + .107 * sin(2 * u + t);
      const d = dot * (1.1 + .32 * cos(twist) + .34 * sin(u));
      ctx.fillRect(x, y, d, d);
      if (!scatter) ctx.lineTo(x, y);
    }
    if (!scatter) {
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  scene.width = Math.min(1800, Math.round(scene.clientWidth * ratio));
  scene.height = Math.min(1100, Math.round(scene.clientHeight * ratio));
  if (!active && ctx) draw(0, report?.settings.particles ?? byId("particles").valueAsNumber);
}

function readSettings() {
  return {
    ...Object.fromEntries(sliders.map(key => [key, byId(key).valueAsNumber])),
    duration: Number(byId("duration").value)
  };
}

function configure() {
  const settings = readSettings();
  for (const key of sliders) {
    const slider = byId(key);
    const value = settings[key];
    const suffix = key === "memory" ? " MiB" : key === "workers" ? (value === 1 ? " worker" : " workers") : "";
    const fraction = (value - slider.min) / (slider.max - slider.min || 1);
    slider.style.setProperty("--fill", fraction * 100 + "%");
    byId(key + "Value").textContent = format(value) + suffix;
    slider.setAttribute("aria-valuetext", format(value) + suffix);
  }
  for (const button of presets) {
    const profile = profiles[button.dataset.profile];
    button.setAttribute("aria-pressed", sliders.every(key => settings[key] === Math.min(profile[key], byId(key).max)));
  }
  if (!report) {
    byId("limit").textContent = clock(settings.duration);
    byId("count").textContent = format(settings.particles) + " partículas";
    byId("progress").max = settings.duration;
  }
}

function selectProfile(name) {
  for (const key of sliders) byId(key).value = profiles[name][key];
  configure();
}

// Each child is a thin segment of a real DOM bar. Both height and opacity change.
function makeSpectrum(nodes) {
  const fragment = document.createDocumentFragment();
  const cells = [];
  for (let i = 0; i < 200; i++) {
    const bar = document.createElement("div");
    for (let j = 0; j < nodes / 200; j++) {
      const cell = document.createElement("i");
      bar.append(cell);
      cells.push(cell);
    }
    fragment.append(bar);
  }
  byId("spectrum").replaceChildren(fragment);
  return cells;
}

function stats(run, elapsedMs) {
  const sorted = [...run.intervals].sort((a, b) => a - b);
  const steps = run.steps.reduce((a, b) => a + b, 0);
  return {
    elapsedMs,
    averageFps: sorted.length ? sorted.length * 1000 / (run.last - run.first) : null,
    p95Ms: sorted[Math.ceil(sorted.length * .95) - 1] ?? null,
    peakBufferMiB: run.allocated,
    millionIterationsPerSecond: steps && elapsedMs ? steps / (elapsedMs * 1000) : null
  };
}

function display(data) {
  byId("elapsed").textContent = clock(data.elapsedMs / 1000);
  byId("progress").value = data.elapsedMs / 1000;
  byId("fps").textContent = data.averageFps == null ? "—" : format(data.averageFps);
  byId("p95").textContent = data.p95Ms == null ? "—" : format(data.p95Ms);
  byId("allocated").textContent = data.peakBufferMiB;
  const rate = data.millionIterationsPerSecond;
  byId("rate").textContent = rate == null ? "—" : format(rate);
}

function sample(run, elapsedMs) {
  const frames = run.intervals.length;
  const delta = run.last - run.sampleTime;
  if (delta > 0) {
    const fps = (frames - run.sampleFrames) * 1000 / delta;
    run.samples.push({ elapsedMs, fps, bufferMiB: run.allocated, iterations: [...run.steps] });
    run.sampleFrames = frames;
    run.sampleTime = run.last;
  }
}

function frame(run, timestamp) {
  if (active !== run) return;
  const elapsed = performance.now() - run.start;
  if (elapsed >= run.settings.duration * 1000) return finish("Concluído");
  try {
    if (run.first === null) run.first = run.sampleTime = timestamp;
    else if (timestamp > run.last) run.intervals.push(timestamp - run.last);
    run.last = timestamp;
    const t = elapsed / 1000;
    draw(t, run.settings.particles);
    run.cells.forEach((cell, i) => {
      const phase = i / run.cells.length * 30;
      cell.style.height = 55 + 40 * Math.sin(phase + t * 4) * Math.cos(phase * .7 - t) + "%";
      cell.style.opacity = .45 + .3 * Math.sin(i * .34 + t * 2);
    });
    if (elapsed - run.updated >= 500) {
      run.updated = elapsed;
      sample(run, elapsed);
      display(stats(run, elapsed));
    }
    run.animation = requestAnimationFrame(time => frame(run, time));
  } catch {
    finish("Falha ao renderizar", true);
  }
}

function showGraph(samples) {
  if (samples.length < 2) return;
  const max = Math.max(...samples.map(item => item.fps));
  const last = samples[samples.length - 1].elapsedMs;
  byId("curve").setAttribute("points", samples.map(item =>
    (item.elapsedMs / last * 1000) + "," + (115 - item.fps / max * 110)
  ).join(" "));
  byId("peak").textContent = "Pico de " + format(max) + " FPS";
  byId("end").textContent = format(last / 1000) + " s";
  byId("chart").hidden = false;
}

function toggle(running) {
  document.body.classList.toggle("running", running);
  byId("controls").disabled = running;
  byId("start").hidden = running;
  byId("stop").hidden = !running;
  byId("export").disabled = byId("clear").disabled = !report;
}

function finish(reason, error = false) {
  const run = active;
  if (!run) return;
  active = null;
  const elapsed = performance.now() - run.start;
  clearTimeout(run.timer);
  cancelAnimationFrame(run.animation);
  for (const worker of run.pool) worker.terminate();
  byId("spectrum").replaceChildren();
  sample(run, elapsed);
  const result = stats(run, elapsed);
  report = {
    test: "Pulso", version: 1, reason, startedAt: run.startedAt,
    settings: run.settings, result, samples: run.samples
  };
  toggle(false);
  document.body.classList.toggle("error", error);
  byId("status").textContent = error ? "Erro no teste" : reason;
  byId("preview").textContent = "Fim";
  byId("memoryLabel").textContent = "Pico alocado";
  const { memory, workers, nodes, particles, duration } = run.settings;
  byId("message").textContent = reason + ". Carga encerrada após " + format(elapsed / 1000)
    + " s. Configuração usada • " + memory + " MiB · " + workers + (workers === 1 ? " worker" : " workers")
    + " · " + format(particles) + " partículas · " + format(nodes) + " segmentos DOM · " + duration + " s.";
  display(result);
  showGraph(run.samples);
}

const initialMessage = byId("message").textContent;
function reset() {
  if (active) return;
  report = null;
  toggle(false);
  document.body.classList.remove("error");
  byId("status").textContent = "Pronto para iniciar";
  byId("message").textContent = initialMessage;
  byId("preview").textContent = "Prévia";
  byId("memoryLabel").textContent = "Alocado";
  byId("chart").hidden = true;
  byId("curve").removeAttribute("points");
  display({ elapsedMs: 0, peakBufferMiB: 0 });
  configure();
  draw(0, byId("particles").valueAsNumber);
}

function start() {
  if (active || document.hidden) return;
  reset();
  const settings = readSettings();
  const run = {
    start: performance.now(), startedAt: new Date().toISOString(), settings,
    first: null, last: null, sampleTime: null, updated: 0, sampleFrames: 0,
    intervals: [], pool: [], allocated: 0, steps: Array(settings.workers).fill(0), samples: []
  };
  active = run;
  try {
    toggle(true);
    byId("status").textContent = "Em execução";
    byId("message").textContent = "Teste em andamento. Pressione Esc para encerrar e liberar a carga.";
    byId("preview").textContent = "Ao vivo";
    byId("stop").focus({ preventScroll: true });
    run.cells = makeSpectrum(settings.nodes);
    run.timer = setTimeout(() => {
      if (active === run) finish("Concluído");
    }, settings.duration * 1000);
    for (let index = 0; index < settings.workers; index++) {
      const worker = new Worker("worker.js");
      run.pool.push(worker);
      worker.onmessage = ({ data }) => {
        if (active !== run) return;
        if (data.allocated != null) run.allocated = data.allocated;
        if (data.iterations != null) run.steps[index] = data.iterations;
      };
      worker.onerror = () => {
        if (active === run) finish("Falha no worker de carga", true);
      };
      worker.postMessage({ ...settings, index });
    }
    run.animation = requestAnimationFrame(time => frame(run, time));
    if (matchMedia("(max-width: 840px)").matches) scene.scrollIntoView({ block: "start" });
  } catch {
    finish("Falha ao iniciar a carga", true);
  }
}

function download() {
  if (!report) return;
  const link = document.createElement("a");
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  link.href = URL.createObjectURL(blob);
  link.download = "pulso-" + Date.now() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

for (const button of presets) button.onclick = () => {
  selectProfile(button.dataset.profile);
  if (!report) draw(0, byId("particles").valueAsNumber);
};
byId("particles").onchange = () => {
  if (!report) draw(0, byId("particles").valueAsNumber);
};
document.querySelector('a[href="#metodo"]').onclick = () => { byId("metodo").open = true; };
byId("controls").oninput = configure;
byId("start").onclick = start;
byId("stop").onclick = () => finish("Interrompido");
byId("clear").onclick = reset;
byId("export").onclick = download;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) finish("Aba oculta");
});
window.addEventListener("pagehide", () => finish("Página fechada"));
window.addEventListener("keydown", event => {
  if (event.key === "Escape") finish("Interrompido");
});
scene.addEventListener("contextlost", () => finish("Falha no Canvas", true));
window.addEventListener("resize", resize);
if (ctx && window.Worker) {
  resize();
  selectProfile("medio");
  byId("controls").disabled = byId("start").disabled = false;
} else {
  byId("status").textContent = "Indisponível";
  byId("message").textContent = "O teste exige Canvas 2D e Web Workers habilitados.";
}
