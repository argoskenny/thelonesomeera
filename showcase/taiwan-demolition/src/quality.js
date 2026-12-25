const key = 'taiwan-demolition-low-quality'

export function initialQuality(touch, storage = () => window.localStorage) {
  try {
    const value = storage().getItem(key)
    if (value === 'on' || value === 'off') return value === 'on'
  } catch { /* Storage may be blocked in an embedded browser. */ }
  return touch
}

export function saveQuality(low) {
  try {
    window.localStorage.setItem(key, low ? 'on' : 'off')
  } catch { /* The in-memory switch still works for this session. */ }
}

export function pixelRatio(width, height, density, scale, low) {
  const budget = low ? 430000 : width < 695 ? 920000 : 2100000
  return Math.min(density, low ? 1.1 : 1.65, Math.sqrt(budget / (width * height))) * scale
}
