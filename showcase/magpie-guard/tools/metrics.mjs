export function summarise({ times, draws, tri, gpu }, log, browser, errors) {
  const round = (x) => +x.toFixed(2)
  function stats(a) {
    const sorted = a.slice().sort((x, y) => x - y)
    return {
      min: round(sorted[0]),
      avg: round(a.reduce((x, y) => x + y, 0) / a.length),
      p50: round(sorted[Math.ceil(a.length * 0.5) - 1]),
      p95: round(sorted[Math.ceil(a.length * 0.95) - 1]),
      p99: round(sorted[Math.ceil(a.length * 0.99) - 1]),
      max: round(sorted.at(-1)),
    }
  }
  const s = log.at(-1)
  return {
    browser,
    gpu,
    errors,
    resolution: [...new Set(log.map((x) => x.render.join('×')))],
    frames: times.length,
    seconds: s.time,
    wall: round(s.wall),
    fps: round((1000 * times.length) / times.reduce((x, y) => x + y, 0)),
    frameMs: stats(times),
    over34ms: times.filter((x) => x > 34).length,
    calls: stats(draws),
    triangles: stats(tri),
    jsHeapMiB: stats(log.map((x) => x.heap.usedSize / 1048576)),
    backingMiB: stats(log.map((x) => x.heap.backingStorageSize / 1048576)),
    flock: s.flock,
    visitors: stats(log.map((x) => x.people)),
    visibleBirds: stats(log.map((x) => x.visible)),
    reducedQualitySamples: log.filter((x) => x.low || x.scale !== 1 || !x.lens).length,
    result: s.result,
    score: s.score,
    taps: s.taps,
    blocked: s.blocked,
    remaining: s.quiet,
    combo: s.combo,
  }
}
