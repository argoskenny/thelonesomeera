// Lettering drawn on a 100-unit cap height. Reused for the vector UI and
// the depth layer. The acute is a short, diagonal cut of the E's top serif.
export const letters = [
  'M0 1H65L67 24H66C63 7 58 2.4 44 2.4H22V46H37C51 46 52 40 53 31H54V63H53C52 53 50 47.4 37 47.4H22V90C22 97 24 98 34 98V99H0V98C8 98 10 97 10 90V10C10 3 8 2 0 2Z',
  'M113 0C86 0 68 21 68 50S86 100 113 100C140 100 158 79 158 50S140 0 113 0ZM113 1.4C133 1.4 145 18 145 50S133 98.6 113 98.6C93 98.6 81 82 81 50S93 1.4 113 1.4Z',
  'M161 1H194C217 1 231 7 231 24.4C231 39.3 219 48 200.5 49C212 49 216 55 223 65L237 86C243 95 246 98 253 98V99H231L207 61C202 53 199 49.5 191 49.5H183V90C183 97 185 98 194 98V99H161V98C169 98 171 97 171 90V10C171 3 169 2 161 2ZM183 2.4V48.1H193C210 48.1 218 39 218 24.4C218 8 210 2.4 193 2.4Z',
  'M244 1H266L302 81L334 1H355V2C346 2 345 3 345 10L349 89C349.5 97 351 98 359 98V99H326V98C336 98 337.5 97 337 89L333 8L296 100H295L255 10L252 83C251.5 95 253 98 264 98V99H240V98C248 98 249.5 95 250 83L253.5 10C253.8 3 251 2 244 2Z',
  'M362 1H427L429 23H428C425 8 420 2.4 406 2.4H384V46H399C410 46 413 43 414 31H415V63H414C413 52 410 47.4 399 47.4H384V97.6H407C421 97.6 426 93 432 76H433L429 99H362V98C370 98 372 97 372 90V10C372 3 370 2 362 2ZM393 -5L404 -16H415L394 -5Z',
]
export const viewBox = '-1 -17 435 118'

export function wordCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 3480
  canvas.height = 944
  const ctx = canvas.getContext('2d')!
  ctx.scale(8, 8)
  ctx.translate(1, 17)
  // Independent colour channels allow the R and M to overlap optically
  // without ever cutting through either glyph during the parting motion.
  ctx.fillStyle = '#000'
  ctx.fillRect(-1, -17, 435, 118)
  letters.forEach((d, i) => {
    ctx.fillStyle = i < 3 ? '#f00' : '#0f0'
    ctx.fill(new Path2D(d), 'evenodd')
  })
  return canvas
}
