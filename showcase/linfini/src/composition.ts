import * as T from 'three'

type Placement = [x: number, y: number, z: number, roll: number, scale: number]
type Path = [x: number, y: number, depth: number, bank: number, yaw: number, bowX: number, bowY: number]
interface Blocking {
  rest: Placement
  portrait: Placement
  enter: Path
  leave: Path
  flip?: boolean
  yaw?: number
}

// Positions are in flacon units. Each trajectory has a depth component and
// a signed bend in the image plane. The second half leads with the rear prop.
const foreground: Blocking[] = [
  {
    // Noir: the heavy wood slides along the foot, then sinks into shadow.
    rest: [-1.45, -1.02, 1.19, 0.09, 1],
    portrait: [-1.39, -1.16, 1.16, 0.08, 0.77],
    enter: [-2.35, -0.68, 1.65, -0.54, 0.88, 0.23, 0.37],
    leave: [-1.57, -1.42, 2.45, 0.47, -0.86, -0.12, 0.26],
  },
  {
    // Rose: a high bloom spirals down and sweeps past the lens.
    rest: [-1.41, 0.74, 1.43, 0.21, 1.01],
    portrait: [-1.3, 0.87, 1.32, -0.19, 0.8],
    enter: [-0.65, 2.53, 2.14, 1.19, -0.83, -0.65, -0.14],
    leave: [-0.65, -2.72, 4.54, -1.27, 0.7, 0.74, 0.21],
  },
  {
    // Azur: the cut fruit rolls up on the crest of a wave.
    rest: [1.29, -1.06, 1.34, 0.39, 0.88],
    portrait: [1.17, -1.09, 1.31, 0.18, 0.69],
    flip: true,
    yaw: -0.16,
    enter: [1.64, -1.54, 1.29, -1.48, 1.08, -0.3, 0.94],
    leave: [-2.88, -0.86, 3.49, 1.67, -1.24, -0.24, -0.74],
  },
  {
    // Ambre: the vanilla flowers climb one side in a rising crescent.
    rest: [-1.44, 0.24, 1.3, -0.48, 0.99],
    portrait: [-1.265, 0.325, 1.26, -0.52, 0.79],
    enter: [-0.21, -2.84, 1.28, -0.42, -1.18, -0.69, 0.32],
    leave: [0.73, 2.17, 3.49, 0.99, 0.73, -0.48, -0.31],
  },
]
const background: Blocking[] = [
  {
    // The pepper spike swings out from behind the collar.
    rest: [0.87, 0.56, -1.51, 0, 1],
    portrait: [0.83, 0.56, -1.51, 0, 0.86],
    enter: [-1.04, -1.2, -2.8, -1.62, 0.65, 0.48, 0.78],
    leave: [1.67, 1.43, -1.7, 0.96, -0.62, 0.3, -0.22],
  },
  {
    // The smaller rosebud drifts down the far flank after the petals.
    rest: [1.25, -1.57, -1.41, 0.06, 0.98],
    portrait: [1.205, -1.59, -1.42, 0.07, 0.71],
    enter: [0.68, 2.98, -2.16, 1.55, -0.63, 0.55, -0.16],
    leave: [-1.75, -1.35, -2.52, -0.87, 1.23, -0.18, 0.24],
  },
  {
    // A low spray of citrus blossom reaches across the waterline.
    rest: [-1.23, -1.66, -1.35, 0.08, 1.14],
    portrait: [-1.09, -1.61, -1.4, -0.08, 0.88],
    flip: true,
    enter: [-1.88, -1.15, -1.43, 0.91, 0.59, 0.09, 0.73],
    leave: [2.28, -0.48, -2.18, -0.72, 1.12, -0.24, 0.47],
  },
  {
    rest: [-1.35, -1.4, -1.46, -0.33, 1.05],
    portrait: [-1.22, -1.255, -1.48, -0.25, 0.86],
    flip: true,
    enter: [0.7, -1.94, -3.41, 0.74, 1.21, -0.46, 0.32],
    leave: [-0.91, 2.47, -2.1, -1.22, -0.72, -0.62, 0.16],
  },
]
const { smoothstep, lerp } = T.MathUtils

// Switch each mesh only when it has completely left the exposure. A change
// of zero is the resting shot, also used by reduced motion and GLB export.
export function slot(front: boolean, change: number, from: number, to: number) {
  // Wood arrives last, the rose takes a longer, gentler descent.
  const cut = front ? [0.58, 0.475, 0.535, 0.51][to] : [0.21, 0.25, 0.235, 0.225][from]
  const incoming = change >= cut
  const id = incoming ? to : from
  const start = front ? [0.115, 0.052, 0.094, 0.075][from] : 0
  const end = front ? 1 : [0.81, 0.795, 0.74, 0.765][to]
  const distance = incoming ? 1 - smoothstep(change, cut, end) : smoothstep(change, start, cut)
  const travel = distance * distance * 0.45 + distance * 0.55
  return { id, incoming, travel, opacity: 1 - smoothstep(travel, front ? 0.38 : 0.44, 1) }
}

export function arrange(
  object: T.Group,
  id: number,
  front: boolean,
  phone = false,
  aspect = 1.78,
  travel = 0,
  incoming = false,
  fin = 0,
  reveal = 0,
) {
  const plan = (front ? foreground : background)[id]
  const [x, y, z, roll, scale] = phone ? plan.portrait : plan.rest
  const [dx, dy, dz, bank, yaw, bx, by] = incoming ? plan.enter : plan.leave
  const arc = 4 * travel * (1 - travel)
  const slim = phone ? 1 : Math.min(1, aspect / 1.49)
  const size = scale * slim
  // The opening title and the final water reflection have their own margins.
  const heroX = front ? (phone ? 0.35 : -0.08) : phone ? 0 : 0.12
  const heroY = front ? (phone ? -0.26 : -0.4) : 0.33
  const ground = fin * (phone ? 1 : 0)
  const raised = id === 2 || (id === 1 && !front) || (id === 3 && !front) ? 0.15 * fin : 0
  object.position.set(
    x * (0.82 + 0.18 * slim - 0.117 * ground) +
      reveal * heroX +
      (dx * travel + bx * arc) * (phone ? 0.68 : 1),
    y + heroY * reveal + raised + dy * travel + by * arc,
    z + (front ? 0.145 : 0) * reveal + dz * travel,
  )
  object.rotation.set(
    arc * (front ? 0.32 : -0.27),
    (plan.yaw ?? 0) + yaw * travel,
    lerp(roll, front ? 0.45 : 0.2, reveal) + bank * travel,
  )
  const k =
    size *
    (1 - 0.13 * ground) *
    (1 - (front ? 0.19 : -0.045) * reveal) *
    (1 + travel * (front ? 0.13 : -0.16))
  object.scale.set(plan.flip ? -k : k, k, k)
}
