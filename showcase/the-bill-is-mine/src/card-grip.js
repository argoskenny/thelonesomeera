// The card frame is centred on the face, +Y up and +Z towards the cashier.
// Measure the wrist and the two contact pads in this frame once per hand.
import { Quaternion, Vector3 } from 'three'
const v = (x, y, z) => new Vector3(x, y, z)
const X = v(1, 0, 0)
const Y = v(0, 1, 0)
const Z = v(0, 0, 1)

export function cardGrip(side, size) {
  const mirror = -side
  const hand = new Quaternion()
    .setFromAxisAngle(Y, mirror * 0.35)
    .multiply(new Quaternion().setFromAxisAngle(X, -1.22))
  const frame = hand.clone().invert()
  const center = v(mirror * 0.091, 0.094, 0.044)
    .multiplyScalar(size)
    .applyQuaternion(frame)
  const forward = v(0, 0, 1).applyQuaternion(hand)
  const palm = v(0, -1, 0).applyQuaternion(hand)
  // Segment directions in card space. The thumb comes up over the bottom
  // corner, index finger behind the chip, other fingers curled clear of the edge.
  const fingers = [
    [
      [21, 27, 15],
      [21, 13, 4],
      [19, 7, 0],
    ],
    [
      [-6, 20, 34],
      [4, -18, 19],
      [4, -20, -8],
    ],
    [
      [-9, 19, 31],
      [0, -18, 17],
      [4, -15, -9],
    ],
    [
      [-9, 15, 26],
      [0, -15, 13],
      [5, -12, -8],
    ],
    [
      [5, 3, 24],
      [3, 17, 16],
      [11, 20, -5],
    ],
  ].map((segments, digit) => {
    let parent = hand
    return segments.map(([x, y, z], joint) => {
      const local = v(x * mirror, y, z)
        .normalize()
        .applyQuaternion(parent.clone().invert())
      const q = new Quaternion().setFromUnitVectors(Z, local)
      // Oppose the thumb and roll the nail outwards without changing
      // the end of the segment, or the position of the contact patch.
      if (digit === 4) q.multiply(new Quaternion().setFromAxisAngle(Z, mirror * [1.18, 0.8, 0.57][joint]))
      parent = parent.clone().multiply(q)
      return q
    })
  })
  return { center, forward, palm, frame, fingers }
}
