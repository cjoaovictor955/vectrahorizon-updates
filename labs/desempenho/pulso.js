"use strict";

const byId = id => document.getElementById(id);
const profiles = {
  leve: { memory: 32, workers: 1, particles: 8000, nodes: 400 },
  medio: { memory: 128, workers: 2, particles: 20000, nodes: 1000 },
  intenso: { memory: 384, workers: 4, particles: 40000, nodes: 2000 },
  ondas: { memory: 512, workers: 4, particles: 48000, nodes: 2400 }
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
let waves = false;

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
  if (!active && ctx) draw(0, report?.phases?.at(-1)?.particles ?? report?.settings.particles ?? byId("particles").valueAsNumber);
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
    const selected = waves ? button.dataset.profile === "ondas" :
      button.dataset.profile !== "ondas" && sliders.every(key => settings[key] === Math.min(profile[key], byId(key).max));
    button.setAttribute("aria-pressed", selected);
  }
  byId("waveHint").hidden = !waves;
  if (!report) {
    byId("limit").textContent = clock(settings.duration);
    byId("count").textContent = format(settings.particles) + " partículas";
    byId("progress").max = settings.duration;
  }
}

function selectProfile(name) {
  waves = name === "ondas";
  for (const key of sliders) byId(key).value = profiles[name][key];
  configure();
  resize();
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

// Reuse the P95 order. No extra samples or work on the animation path.
function firstOver50(sorted) {
  let low = 0, high = sorted.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (sorted[middle] <= 50) low = middle + 1;
    else high = middle;
  }
  return low;
}

function stats(run, elapsedMs, phase = null) {
  const sorted = run.intervals.slice(phase?.frameStart ?? 0).sort((a, b) => a - b);
  const steps = run.steps.reduce((a, b) => a + b, 0) - (phase?.stepStart ?? 0);
  return {
    elapsedMs,
    averageFps: sorted.length ? sorted.length * 1000 / sorted.reduce((a, b) => a + b, 0) : null,
    p95Ms: sorted[Math.ceil(sorted.length * .95) - 1] ?? null,
    maxFrameMs: sorted.at(-1) ?? null,
    over50Ms: sorted.length ? sorted.length - firstOver50(sorted) : null,
    peakBufferMiB: phase ? run.allocated : run.peak,
    millionIterationsPerSecond: phase?.workers === 0 ? 0 : steps && elapsedMs ? steps / (elapsedMs * 1000) : null
  };
}

function display(data) {
  byId("elapsed").textContent = clock(data.elapsedMs / 1000);
  byId("progress").value = data.elapsedMs / 1000;
  byId("fps").textContent = data.averageFps == null ? "—" : format(data.averageFps);
  byId("p95").textContent = data.p95Ms == null ? "—" : format(data.p95Ms);
  byId("allocated").textContent = active?.allocated ?? data.peakBufferMiB;
  const rate = data.millionIterationsPerSecond;
  byId("rate").textContent = rate == null ? "—" : format(rate);
}

function sample(run, elapsedMs) {
  const frames = run.intervals.length;
  const delta = run.last - run.sampleTime;
  if (delta > 0) {
    const fps = (frames - run.sampleFrames) * 1000 / delta;
    run.samples.push({ elapsedMs, fps, bufferMiB: run.allocated, iterations: [...run.steps], phase: run.phase?.name });
    run.sampleFrames = frames;
    run.sampleTime = run.last;
  }
}

function wavePlan(settings) {
  const { workers, memory, particles, nodes, duration } = settings;
  function phase(name, end, fraction, cpu) {
    return {
      name, endMs: duration * 1000 * end,
      workers: cpu, memory: cpu ? memory * fraction : 0, peak: fraction >= .75,
      particles: Math.max(4000, Math.round(particles * fraction / 200) * 200),
      nodes: Math.max(200, Math.round(nodes * fraction / 200) * 200)
    };
  }
  return [
    phase("Aquecimento", .15, .25, 1),
    phase("Pico 1", .45, .75, workers),
    phase("Pausa", .55, .125, 0),
    phase("Pico 2", .85, 1, workers),
    phase("Recuperação", 1, .125, 0)
  ];
}

function recordPhase(run, elapsed) {
  const phase = run.phase;
  if (!phase) return;
  const { name, startMs, memory, workers, particles, nodes } = phase;
  run.phases.push({
    name, startMs, memory, workers, particles, nodes,
    ...stats(run, elapsed - startMs, phase)
  });
}

function releaseLoad(run) {
  for (const worker of run.pool) {
    worker.onmessage = worker.onerror = null;
    worker.terminate();
  }
  run.pool.length = 0;
  run.cells = null;
}

function beginLoad(run, elapsed) {
  if (run.plan) {
    sample(run, elapsed);
    recordPhase(run, elapsed);
    releaseLoad(run);
    run.allocated = 0;
    const next = run.plan.find(item => item.endMs > elapsed);
    run.phase = {
      ...next, startMs: elapsed, frameStart: run.intervals.length,
      stepStart: run.steps.reduce((a, b) => a + b, 0)
    };
    byId("preview").textContent = next.name;
    byId("count").textContent = format(next.particles) + " partículas";
    byId("allocated").textContent = 0;
  }
  const load = run.phase || run.settings;
  run.cells = makeSpectrum(load.nodes);
  for (let index = 0; index < load.workers; index++) {
    const worker = new Worker("worker.js");
    run.pool.push(worker);
    const offset = run.steps[index];
    worker.onmessage = ({ data }) => {
      if (active !== run || run.pool[index] !== worker) return;
      if (data.allocated != null) {
        run.allocated = data.allocated;
        run.peak = Math.max(run.peak, run.allocated);
      }
      if (data.iterations != null) run.steps[index] = offset + data.iterations;
    };
    worker.onerror = () => {
      if (active === run && run.pool[index] === worker) finish("Falha no worker de carga", true);
    };
    worker.postMessage({
      index, memory: load.memory, peak: load.peak, warmup: run.phase && !load.peak,
      duration: run.phase ? (load.endMs - elapsed) / 1000 : load.duration
    });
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
    if (run.phase && elapsed >= run.phase.endMs) beginLoad(run, elapsed);
    draw(t, (run.phase || run.settings).particles);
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

function showPhases(phases) {
  const body = byId("phases").querySelector("tbody");
  body.replaceChildren();
  byId("phases").hidden = !phases;
  for (const item of phases ?? []) {
    const row = body.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = item.name;
    row.append(label);
    for (const value of [item.elapsedMs / 1000, item.averageFps, item.p95Ms, item.maxFrameMs,
      item.over50Ms, item.peakBufferMiB,
      item.millionIterationsPerSecond, item.particles, item.nodes]) {
      row.insertCell().textContent = value == null ? "—" : format(value);
    }
  }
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
  releaseLoad(run);
  byId("spectrum").replaceChildren();
  sample(run, elapsed);
  recordPhase(run, elapsed);
  if (reason === "Concluído" && run.plan &&
      (run.phases.length !== run.plan.length || run.phases.some(item => item.averageFps == null))) {
    reason = "Medição incompleta em uma ou mais fases";
    error = true;
  }
  const result = stats(run, elapsed);
  report = {
    test: "Pulso", version: 1, reason, startedAt: run.startedAt,
    settings: run.settings, result, samples: run.samples
  };
  if (run.plan) report.phases = run.phases;
  const stalls = byId("stalls");
  stalls.hidden = result.maxFrameMs == null;
  if (!stalls.hidden) {
    stalls.textContent = "Maior intervalo de " + format(result.maxFrameMs)
      + " ms · Intervalos acima de 50 ms (" + format(result.over50Ms) + ")";
  }
  showPhases(report.phases);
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
  byId("stalls").hidden = true;
  byId("stalls").textContent = "";
  showPhases();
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
    intervals: [], pool: [], allocated: 0, peak: 0, steps: Array(settings.workers).fill(0), samples: [],
    plan: waves ? wavePlan(settings) : null, phases: []
  };
  active = run;
  try {
    toggle(true);
    byId("status").textContent = "Em execução";
    byId("message").textContent = "Teste em andamento. Pressione Esc para encerrar e liberar a carga.";
    byId("preview").textContent = "Ao vivo";
    byId("stop").focus({ preventScroll: true });
    run.timer = setTimeout(() => {
      if (active === run) finish("Concluído");
    }, settings.duration * 1000);
    beginLoad(run, 0);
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
  selectProfile("medio");
  byId("controls").disabled = byId("start").disabled = false;
} else {
  byId("status").textContent = "Indisponível";
  byId("message").textContent = "O teste exige Canvas 2D e Web Workers habilitados.";
}


// Refuse interactions inside a frame, including keyboard activation.
if (window.self !== window.top) {
  document.body.inert = true;
  const notice = document.createElement('p');
  notice.textContent = 'Para sua segurança, abra esta página diretamente em uma nova aba.';
  document.body.prepend(notice);
  for (const child of document.body.children) if (child !== notice) child.hidden = true;
}
