// Order matches the four rows of the shared 5 × 4 sticker sheet.
const frames = [
  'furious', 'planterComplaint', 'coneComplaint', 'barrierComplaint', 'fenceComplaint',
  'roadSignComplaint', 'signComplaint', 'coverComplaint', 'treeComplaint', 'poleComplaint',
  'wireComplaint', 'scooterComplaint', 'wrong', 'soup', 'bill',
  'gone', 'noiseHigh', 'almost', 'finish', 'debts'
]

export function sticker(element, name) {
  if (element.dataset.sticker === name) return
  const frame = frames.indexOf(name)
  element.hidden = frame < 0
  element.dataset.sticker = name
  if (frame >= 0) {
    element.style.backgroundPosition = (frame%5)*25+'% '+Math.floor(frame/5)*100/3+'%'
  }
}
