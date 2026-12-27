// Facial surfaces in the same centimetre frame as the jaw and expression
// targets. Folds are valleys with a softer bank on the side under tension.
const { exp, abs, sin, cos, max, sign } = Math
const g = (x) => exp(-x * x)

function creases(x, y, woman) {
  const ax = abs(x)
  if (y > 17.1) {
    const forehead = y + 0.29 * cos(0.41 * x) + 0.056 * sin(1.94 * x + 0.7 * y)
    return (
      (woman ? 0.43 : 1) *
      g((ax - 0.31) / 5.03) *
      (0.64 * g((forehead - 18.13) / 0.139) +
        0.48 * g((forehead - 19.15) / 0.141) +
        0.37 * g((forehead - 20.23) / 0.122))
    )
  }
  if (y > 10.9) {
    const corner = ax - 5.63
    const crow = y - 13.08 - 0.052 * sin(3 * ax + sign(x))
    const fan =
      g((corner - 1.06) / 1.14) *
      (g((crow - 0.13 * corner) / 0.112) +
        0.81 * g((crow + 0.14 + 0.27 * corner) / 0.126) +
        0.6 * g((crow + 0.28 + 0.55 * corner) / 0.12))
    const under = y - 11.73 - 0.125 * (ax - 4.08) ** 2 - 0.15 * (ax - 4.08)
    const bag = g(under / 0.155) * g((ax - 4.53) / 2.03)
    const furrow = g((ax - 0.84 - 0.22 * (y - 15.69)) / 0.148) * g((y - 15.84) / 0.91)
    return (0.48 * fan + 0.61 * bag + 0.47 * furrow) * (woman ? 0.81 : 1)
  }
  const fold = ax - smileLine(x, y)
  const lip = g((ax - 3.88 + 0.2 * (y - 6)) / 0.27) * g((y - 6.24) / 0.56)
  return 0.79 * g(fold / 0.245) * g((y - 7.47) / 2.46) + 0.71 * lip
}
function smileLine(x, y) {
  const d = 9.64 - y
  return 2.46 + 0.85 * d - 0.075 * d * d + 0.07 * sign(x)
}

// Both the mesh and its moving overlay pieces query this profile. Avoid
// strokes sitting proud of the cheeks, especially at grazing angles.
export function structure(x, y, woman, role) {
  const a = abs(x)
  const upper =
    0.606 * g((a - 3.98) / 3.14) * g((y - 15.36) / 1.29) -
    0.88 * g((a - 3.96) / 2.94) * g((y - 13.24) / 1.38) +
    0.317 * g((a - 4.18) / 2.63) * g((y - 12.13) / 0.52) -
    0.17 * g((a - 2.49) / 1.23) * g((y - 12.14) / 0.46) -
    0.27 * g((a - 8.6) / 1.12) * g((y - 14.48) / 2.2)
  const cheeks =
    (woman ? 1.4 : 1.21) * g((a - 5.61) / 3.19) * g((y - 9.45) / 2.67) +
    (woman ? 0.43 : 0.784) * g((a - 6.1) / 2.62) * g((y - 5.71) / 2.91)
  // Glabella, bony bridge, paired lower cartilage, nostril rims and columella.
  const tip = woman ? 9.773 : 9.62
  const bridge = (woman ? 0.955 : 1.22) * g(a / (1.36 + 0.04 * (y - 12))) * g((y - 12.2) / 3.17)
  const bulb =
    (woman ? 1.85 : 2.08) * g(a / (woman ? 1.296 : 1.46)) * g((y - tip) / (y < tip ? 1.06 : 1.74)) +
    0.194 * g((a - 0.63) / 0.54) * g((y - tip) / 0.69)
  const alar =
    (woman ? 1.18 : 1.352) * g((a - 1.67) / 0.69) * g((y - 9.42) / 0.72) -
    0.247 * g((a - 2.36) / 0.27) * g((y - 9.43) / 0.69) -
    0.288 * g((a - 1.24) / 0.51) * g((y - 8.99 - 0.08 * a) / 0.202) +
    0.749 * g(a / 0.558) * g((y - 9) / 0.57)
  const philtrum = 0.124 * g((a - 0.53) / 0.33) * g((y - 7.79) / 0.67) - 0.147 * g(a / 0.39) * g((y - 7.89) / 0.69)
  const fold = a - smileLine(x, y)
  const jowl = g((y - 7.21) / 2.55) * (0.39 * g((fold - 0.92) / 1.02) - 0.21 * g(fold / 0.58))
  const jaw =
    0.71 * g(a / 3.43) * g((y - 6.46) / 1.91) +
    0.24 * g((a - 2.7) / 1.43) * g((y - 6.98) / 1.32) -
    0.23 * g(a / 2.46) * g((y - 4.42) / 0.51) +
    0.517 * g(a / 3.07) * g((y - 2.62) / 1.28) -
    0.137 * g((a - 3.96) / 0.58) * g((y - 6.71) / 0.5)
  const line = creases(x, y, woman)
  if (role === 'lin')
    return (
      0.76 * upper +
      0.77 * cheeks +
      0.72 * bridge +
      0.85 * bulb +
      0.71 * alar +
      0.83 * philtrum +
      0.31 * jowl +
      0.875 * jaw -
      0.036 * line +
      0.31 * g((a - 5.1) / 2.1) * g((y - 10.7) / 1.3)
    )
  if (role === 'ho')
    return (
      1.22 * upper +
      0.74 * cheeks +
      1.25 * bridge +
      1.16 * bulb +
      1.13 * alar +
      philtrum +
      1.23 * jowl +
      1.16 * jaw -
      0.173 * line -
      0.37 * g((a - 6.5) / 1.46) * g((y - 7.46) / 1.41)
    )
  if (role === 'matriarch') {
    const eyeBag = g((a - 4.34) / 2.68) * g((y - 11.84) / 0.54)
    const pleats =
      0.105 * sin(9.57 * x) * g((y - 7.33) / 0.61) * g(a / 2.96) +
      0.117 * g((a - 4.14) / 0.234) * g((y - 5.81) / 0.91)
    return (
      upper +
      0.87 * cheeks +
      bridge +
      0.94 * bulb +
      alar +
      philtrum +
      1.47 * jowl +
      jaw -
      0.211 * line +
      0.33 * eyeBag -
      pleats +
      0.52 * g((a - 6.67) / 1.84) * g((y - 5.93) / 2.17) -
      0.39 * g((a - 0.27) / 3.53) * g((y - 4.61) / 0.67)
    )
  }
  return upper + cheeks + bridge + bulb + alar + philtrum + jowl + jaw - 0.127 * line
}

export function skinTone(color, rose, shadow, x, y, front, woman, rand, role) {
  const a = abs(x)
  const temple = g((a - 9.5) / 1.9)
  const blush =
    0.33 * g(a / 2.33) * g((y - 9.57) / 1.18) + (woman ? 0.5 : 0.43) * g((a - 6.34) / 2.12) * g((y - 9.9) / 2.35)
  const shade =
    0.23 * g((y - 8.79) / 0.69) * g(x / 2.98) +
    0.16 * g((y - 4.68) / 0.67) * g(x / 3.71) +
    0.21 * g((a - 4.23) / 2.82) * g((y - 13.52) / 1.65) +
    0.17 * g((a - 5.18) / 2.7) * g((y - 12.04) / 0.69) +
    (woman ? 0.36 * g((y - 19.4 + 0.046 * x * x) / 2.21) : 0.11 * g((y - 15) / 4.4) * g((a - 9.1) / 1.09)) +
    0.18 * temple +
    (role === 'lin' ? 0.02 : 0.16) * g((a - smileLine(x, y)) / 0.5) * g((y - 7.77) / 2.33) +
    (role === 'lin' ? 0.055 : role === 'matriarch' ? 0.49 : 0.29) * creases(x, y, woman) +
    0.16 * g((a - 4.08) / 0.46) * g((y - 6.73) / 0.45)
  const moustache = g(x / 3.16) * g((y - 7.38) / 0.66)
  const beard = g(x / 6.9) * g((y - 2.47) / 2.38) + 0.42 * g((a - 7.42) / 1.98) * g((y - 4.48) / 3.36)
  const variation = 0.016 * rand() + 0.014 * sin(3 * x + sin(y * 2.3)) * cos(4 * y + x)
  const spot =
    role === 'matriarch'
      ? g((a - 6.98) / 2.43) *
        g((y - 10.7) / 4.86) *
        Math.max(0, cos(x * 2.47 + sin(5 * y)) * sin(y * 4.38 + x * 1.8)) ** 3
      : 0
  return color
    .lerp(rose, (blush * (role === 'lin' ? 1.17 : 1) + 0.084 * temple) * front)
    .multiplyScalar(1 - 0.34 * spot * front)
    .lerp(shadow, (woman ? 0 : (0.105 + 0.116 * rand()) * (beard + 1.48 * moustache)) * front)
    .multiplyScalar(max(0.22, 1 - shade * front - variation - 0.345 * g(y / 1.86)))
}
