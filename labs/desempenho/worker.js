"use strict";

// Only worker zero owns the buffers. Every block has a different, non-uniform pattern.
self.onmessage = ({ data: { memory, duration, index, peak, warmup } }) => {
  const blocks = [];
  const target = index === 0 ? Math.min(512, memory) / 4 : 0;
  const start = performance.now();
  const deadline = start + Math.min(duration, 60) * 1000;
  let nextBlock = start;
  let nextReport = start;
  let iterations = 0;
  let state = index + 1;
  let cursor = 0;

  function batch() {
    const now = performance.now();
    if (now >= deadline) return;
    if (target && now >= nextBlock) {
      if (blocks.length === target) {
        const block = blocks[cursor++ % blocks.length];
        for (let i = 0; i < block.length; i += 1024) block[i] += cursor;
      }
      // At a peak, fit up to two blocks into the same computation budget.
      const limit = Math.min(target, blocks.length + (peak ? 2 : 1));
      while (blocks.length < limit && (!peak || performance.now() < now + 12)) {
        const block = new Uint32Array(1024 * 1024);
        let seed = blocks.length + 1;
        for (let i = 0; i < block.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          block[i] = seed;
        }
        blocks.push(block);
        postMessage({ allocated: blocks.length * 4 });
      }
      nextBlock = now + (peak ? 12 : warmup ? 28 : 45);
    }
    // Ramp from ~2 to 12 ms of computation per batch and yield between batches.
    const end = Math.min(deadline, now + (peak ? 12 : 2 + Math.min(10, (now - start) / 400)));
    while (performance.now() < end) {
      for (let i = 0; i < 4096; i++) state = Math.sin(state + i) * 1.25 + Math.cos(state);
      iterations += 4096;
    }
    if (now >= nextReport) {
      postMessage({ iterations, state });
      nextReport = now + 100;
    }
    setTimeout(batch, 8);
  }
  batch();
};
