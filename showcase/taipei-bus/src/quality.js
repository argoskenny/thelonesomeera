// 0..2 are the original saved presets. Keep those IDs independent of
// the order of the menu, including when switching languages mid-shift.
export const LOW = -1
export const presets = [
  {id:LOW, zh:'低畫質（手機）', en:'Low (mobile)', pixels:360000, dpr:1.05},
  {id:0, zh:'效能', en:'Performance', pixels:660000, dpr:1.42},
  {id:1, zh:'平衡', en:'Balanced', pixels:2350000, dpr:1.15},
  {id:2, zh:'高畫質', en:'High', pixels:4200000, dpr:1.65},
]

export function initialQuality(touch, saved) {
  // The old touch default (0) was also saved by unrelated sound changes.
  if (touch && saved.quality===0 && !saved.graphicsChosen) return LOW
  if (presets.some(p=>p.id===saved.quality)) return saved.quality
  return touch ? LOW : 1
}

export function pixelRatio(id,w,h,dpr) {
  const preset=presets.find(p=>p.id===id)
  return Math.min(dpr,preset.dpr,Math.sqrt(preset.pixels/(w*h)))
}
