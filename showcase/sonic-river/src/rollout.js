// After the line, only this visual copy advances. The official clock,
// replay and course distance all end on the same 120 Hz tick.
export function createRollout(finish, course) {
  const view = { ...finish, traffic: [], brake: false, jet: false, launch: false, flash: 0, warp: 0 }
  const gravity = course.stage === 'sunset' ? 8.1 : 18
  const cruise = 6.4, brakingDistance = (finish.speed - cruise) / 2.65
  let elapsed = 0
  return dt => {
    elapsed += dt
    const coast = Math.exp(-elapsed * 2.65)
    const travel = cruise * elapsed + brakingDistance * (1 - coast)
    // Ease into a moving road bed before the end of the 175 m runout.
    // The near field keeps moving at wheel speed during long results views.
    const beyond = Math.max(0, travel - 86)
    const scroll = beyond - 35 * (1 - Math.exp(-beyond / 35))
    view.rollTime = elapsed
    view.streamerOffset = travel - brakingDistance
    view.cruise = cruise
    view.scroll = scroll
    view.time = finish.time + elapsed
    view.d = course.length + travel - scroll
    view.speed = cruise + (finish.speed - cruise) * coast
    view.x = finish.x * Math.exp(-elapsed * elapsed * .78)
    view.lean = finish.lean * coast
    view.boost = finish.boost * coast
    view.recoil = Math.max(0, view.recoil - dt)
    // A manual jump across the line must still touch down on the far side.
    if (view.air || view.dy > 0) {
      view.air = Math.max(0, view.air + dt * (view.dy - .5 * gravity * dt))
      view.dy -= gravity * dt
      if (!view.air) {
        view.dy = 0
        view.recoil = .24
      }
    }
    return view
  }
}
