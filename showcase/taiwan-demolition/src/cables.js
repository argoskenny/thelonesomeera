import * as T from 'three'

const matrix = new T.Matrix4()
const up = new T.Vector3(0,1,0)
const turn = new T.Quaternion()
const size = new T.Vector3(), mid = new T.Vector3(), delta = new T.Vector3()
const axis = new T.Vector3(), offset = new T.Vector3()

// The spans in reach of the equipment start at their sagged equilibrium.
// Intact spans spring back after contact. Severed spans keep their original
// segment lengths and swing freely from any remaining anchors.
export function overheadLines(scene) {
  const spans = []
  let count = 0, mesh
  function add(a,b,sag,diameter) {
    const left = new T.Vector3(...a), right = new T.Vector3(...b)
    const n = Math.ceil(left.distanceTo(right)/.52)
    const nodes = []
    for (let i=0; i<=n; i++) {
      const t = i/n
      const p = left.clone().lerp(right,t)
      p.y -= 4*sag*t*(1-t)
      nodes.push({ p, rest: p.clone(), last: p.clone(), length: i ? p.distanceTo(nodes[i-1].p) : 0 })
    }
    const box = new T.Box3().setFromPoints(nodes.map(node => node.p)).expandByScalar(1.5)
    spans.push({ first: count, nodes, diameter, box, kind: 'wire', street: true,
      offsite: true, max: 1, value: 650 })
    count += n
  }
  function draw({first, nodes, diameter, cut}, fade = 0) {
    for (let i=1; i<nodes.length; i++) {
      if (i === cut || fade === 1) {
        mesh.setMatrixAt(first+i-1,matrix.makeScale(0,0,0))
        continue
      }
      const a = nodes[i-1].p, b = nodes[i].p
      mid.lerpVectors(a,b,.5)
      delta.subVectors(b,a)
      size.set(diameter*(1-fade),delta.length()+.009,diameter*(1-fade))
      turn.setFromUnitVectors(up,delta.normalize())
      mesh.setMatrixAt(first+i-1,matrix.compose(mid,turn,size))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  function reset() {
    if (!mesh) {
      mesh = new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,5,1,true),
        new T.MeshStandardMaterial({color:0x151614,roughness:.65}), count)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.castShadow = true
      scene.add(mesh)
    }
    for (const span of spans) {
      for (const node of span.nodes) {
        node.p.copy(node.rest)
        node.last.copy(node.rest)
      }
      Object.assign(span, { active: 0, cut: 0, left: false, right: false, hp: 1,
        billed: 0, cleared: false, hidden: false, loose: false, sparks: 0 })
      draw(span)
    }
  }

  const sight = new T.Ray()
  const onRay = new T.Vector3(), onWire = new T.Vector3()
  function ray(origin, dir, range) {
    sight.set(origin,dir)
    let nearest = null
    for (const span of spans) {
      if (span.cut || !sight.intersectsBox(span.box)) continue
      const nodes = span.nodes
      for (let i=1; i<nodes.length; i++) {
        if (sight.distanceSqToSegment(nodes[i-1].p,nodes[i].p,onRay,onWire) > .011) continue
        const distance = onRay.distanceTo(origin)
        if (distance >= range || distance < .12) continue
        range = distance
        nearest = { part: span, segment: i, point: onWire.clone(), distance, normal: dir.clone().negate() }
      }
    }
    return nearest
  }

  function sever(span, i, site) {
    if (span.cut) return false
    span.cut = i
    span.loose = span.hidden = true
    span.hp = 0
    span.active = 420
    span.sparks = 82
    const a = span.nodes[i-1], b = span.nodes[i]
    a.last.lerp(b.p,.15)
    b.last.lerp(a.p,.15)
    site.destroyed.wire++
    site.collateral++
    site.event('break',span,a.p)
    site.event('arc',span,b.p)
    return true
  }

  function impact(point, radius, site) {
    for (const span of spans) {
      if (span.cut || span.box.distanceToPoint(point) > radius) continue
      let closest = radius*radius, cut = 0
      for (let i=1; i<span.nodes.length; i++) {
        const d = span.nodes[i].p.distanceToSquared(point)
        if (d < closest) { closest = d; cut = i }
      }
      if (cut) sever(span,cut,site)
    }
  }

  function disconnect(pole, site) {
    const attached = ({rest}) => Math.abs(rest.x-pole.x)<.05 && Math.abs(rest.z-pole.z)<1.25
    for (const span of spans) {
      if (span.cleared) continue
      const last = span.nodes.length-1
      const left = attached(span.nodes[0]), right = attached(span.nodes[last])
      if (!left && !right) continue
      span.left ||= left
      span.right ||= right
      span.active = 420
      if (!span.cut) sever(span, left ? 2 : last-1, site)
    }
  }

  const area = new T.Box3()
  function step(rig,site) {
    area.makeEmpty()
    if (rig) {
      area.expandByPoint(rig.centre)
      for (const [a,b] of rig.segments) area.expandByPoint(a).expandByPoint(b)
    }
    for (const span of spans) {
      const close = !span.cut && area.intersectsBox(span.box)
      if (!span.active && !close) continue
      const { nodes } = span
      const end = nodes.length-1
      let moved = false
      const start = span.left ? 0 : 1, stop = span.right ? end : end-1
      if (span.sparks > 0 && --span.sparks % 11 === 0) {
        const tip = nodes[span.cut - (span.sparks%2)].p
        site.event('arc',span,tip,.4)
      }
      for (let i=start; i<=stop; i++) {
        const {p,rest,last} = nodes[i]
        delta.subVectors(p,last).multiplyScalar(span.cut ? .989 : .93)
        last.copy(p)
        p.add(delta)
        if (span.cut) p.y -= 9.81/3600
        else p.lerp(rest,.028)
      }
      for (let j=0; j<(span.cut ? 8 : 3); j++) {
        for (let i=1; i<=end; i++) {
          if (i===span.cut) continue
          const a = nodes[i-1], b = nodes[i]
          delta.subVectors(b.p,a.p)
          const length = Math.max(.001, delta.length())
          delta.multiplyScalar(.48*(length-b.length)/length)
          if (i>start) a.p.add(delta)
          if (i<=stop) b.p.sub(delta)
          if (span.cut) {
            a.p.y = Math.max(.035,a.p.y)
            b.p.y = Math.max(.035,b.p.y)
          }
        }
        if (!close) continue
        for (const [a,b,r] of rig.segments) {
          axis.subVectors(b,a)
          const square = Math.max(.001,axis.lengthSq())
          for (let i=1; i<end; i++) {
            const p = nodes[i].p
            offset.subVectors(p,a)
            offset.addScaledVector(axis,-T.MathUtils.clamp(offset.dot(axis)/square,0,1))
            const radius = r + .21
            if (offset.lengthSq() < radius*radius) {
              p.addScaledVector(offset,radius / Math.max(.001,offset.length()) - 1)
              moved = true
            }
            delta.subVectors(p,rig.centre)
            if (delta.lengthSq()<1.16*1.16) {
              p.addScaledVector(delta,1.16 / Math.max(.001,delta.length())-1)
              moved = true
            }
          }
        }
      }
      if (moved) span.active = 150
      if (span.active > 0) { span.active--; draw(span) }
    }
  }
  function clearDebris(queue) {
    for (const span of spans) {
      if (!span.cut || span.cleared) continue
      span.active = span.sparks = 0
      span.cleared = true
      queue.push(span)
    }
  }
  return {
    add, reset, step, ray, sever, impact, disconnect, clearDebris, fadeWire: draw,
    get hasDebris() { return spans.some(s => s.cut && !s.cleared) }
  }
}
