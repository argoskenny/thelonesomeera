// A load path is measured between the actual axes of each bay. The adjoining
// shophouses have fewer, deeper spans than the contract buildings.
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const intact = p => !p.loose
const alive = parts => parts.reduce((n, p) => n + Number(intact(p)), 0)
const touches = (a, b) => Math.abs(a.x-b.x) < (a.w+b.w)/2+.12 &&
  Math.abs(a.z-b.z) < (a.d+b.d)/2+.12

function nearest(group, p, count) {
  return [...group].sort((a, b) => distance(a, p) - distance(b, p)).slice(0, count)
}

export function frame(parts) {
  const floors = []
  for (const p of parts) {
    const floor = floors[p.level] ??= { columns: [], slabs: [], beams: [], fittings: [] }
    const arr = floor[p.kind + 's'] ?? floor.fittings
    arr.push(p)
  }
  for (const [index, row] of floors.entries()) {
    const below = floors[index - 1]
    for (const post of row.columns) {
      post.base = below && nearest(below.columns, post, 1)[0]
      post.bearings = below?.slabs.filter(s => touches(s, post)) || []
      post.peers = row.columns.filter(c => c !== post &&
        ((c.x === post.x && Math.abs(c.z-post.z) < 7) || (c.z === post.z && Math.abs(c.x-post.x) < 4)))
    }
    for (const b of row.beams) b.ends = nearest(row.columns, b, 2)
    for (const p of row.columns) p.braces = row.beams.filter(b => b.ends.includes(p))
    for (const s of row.slabs) {
      s.corners = row.columns.filter(p => touches(s, p))
      s.rim = row.beams.filter(b => touches(b, s))
      s.neighbors = row.slabs.filter(t => t !== s && touches(s, t) && (s.x === t.x || s.z === t.z))
    }
    for (const p of row.fittings) {
      if (p.stall || p.mount) continue
      p.hosts = nearest(row.slabs.length ? row.slabs : below.slabs, p, 1)
      if (row.slabs.length && below && (p.offsite || p.facadeOffset < 0.25)) p.hosts.push(...nearest(below.slabs, p, 1))
      p.anchors = nearest(row.columns, p, 2)
    }
  }
  return floors
}

// Distribute the weight of each panel to surviving corners, then transmit
// it down the posts. An eccentric load accelerates rotation toward the void.
export function stress(floors, dt, fail) {
  let overhead = 0, levels = 0
  for (let i = floors.length - 1; i >= 0; --i) {
    const row = floors[i]
    const decks = alive(row.slabs)
    const posts = alive(row.columns)
    const fraction = posts / row.columns.length
    const weight = decks / row.slabs.length || 0
    if (row.slabs.length) levels++
    let mx = 0, mz = 0
    for (const p of row.columns) {
      p.load = 0
      if (!p.loose) {
        mx += p.x / posts
        mz += p.z / posts
      }
    }
    for (const s of row.slabs) {
      if (s.loose) continue
      const n = alive(s.corners)
      const r = alive(s.rim)
      let ex = 0, ez = 0
      for (const c of s.corners) {
        if (c.loose) continue
        c.load += 1/n
        ex += (s.x-c.x)/n
        ez += (s.z-c.z)/n
      }
      if (n) {
        s.tiltX = ex
        s.tiltZ = ez
      }
      if (n < 3 || (s.rim.length >= 2 && r < 2)) {
        fail(s, dt * (n < 2 ? 10 : r <= 2 ? 5.5 : 2.2))
      }
    }
    for (const p of row.columns) {
      if (p.loose) continue
      const lost = 1 - alive(p.peers) / Math.max(1,p.peers.length)
      const surcharge = (weight + overhead) / levels
      const load = surcharge * (1 + lost * .50) / fraction + Math.max(0, p.load-1)*.36
      const strength = 1.96 * (.74 + .26 * p.hp / p.max)
      if (p.base?.loose || (p.base && !alive(p.bearings))) {
        fail(p, dt * (alive(p.bearings) ? 3.9 : 9))
      } else if (load > strength) {
        fail(p, dt * Math.min(6, (load - strength) * 3.6))
      } else if (!decks) {
        const along = p.braces.some(b => intact(b) && b.w > b.d)
        const across = p.braces.some(b => intact(b) && b.d > b.w)
        if (!along || !across) fail(p, dt * (1 + lost * 2))
      } else if (fraction <= .5 && (row.columns.every(c => c.loose || c.z === p.z) ||
          row.columns.every(c => c.loose || c.x === p.x))) {
        // Remaining supports form a line, so the frame can no longer resist overturning.
        p.tiltX = row.slabs[0].x - mx
        p.tiltZ = row.slabs[0].z - mz
        fail(p, dt * (2 + 2*lost))
      }
    }
    overhead += weight
    for (const b of row.beams) {
      if (b.loose) continue
      const n = alive(b.ends)
      if (n < 2) fail(b, dt * (n ? 1.7 : 11))
    }
    for (const p of row.fittings) {
      if (p.loose) continue
      if (p.stall || p.mount) {
        if (p.mount?.loose || p.bracket?.loose) fail(p, dt * 9)
        continue
      }
      const hanging = !alive(p.hosts)
      if (hanging || (p.anchors.length && !alive(p.anchors))) {
        fail(p, dt * (hanging ? 9 : 4))
      } else if (p.hosts.length === 2 && p.hosts[1].loose) {
        fail(p, dt * 2.8)
      }
    }
  }
}
