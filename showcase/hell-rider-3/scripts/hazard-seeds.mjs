// Select traffic in which the directed event has time to unfold before an NPC
// collision interrupts it. This changes only the test drive, never the scheduler.
const seeds = { E04: '8', E07: '4', E15: '1', E19: '1' };
export const hazardSeed = (id) => seeds[id] ?? '7';
