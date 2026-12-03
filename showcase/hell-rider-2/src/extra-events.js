// Distances in metres relative to each actor at the end of the warning.
// Each waypoint names the behavior on the segment ENDING at that waypoint.
const towardLeft = -Math.PI / 2;
const towardRight = Math.PI / 2;
const towardRider = Math.PI;
const point = (seconds, x, z, state, signals = {}) => ({ seconds, x, z, state, ...signals });
const left = { indicator: -1 },
  right = { indicator: 1 },
  brake = { braking: true };
const back = { reverse: true, braking: true };
const hold = (t, x = 0, z = 0) => point(t, x, z, 'hold', brake);

// Five alternatives to the ordinary E10 crossing. Offsets are relative to the
// same curb position and use the parent's six-second movement window.
export const crossingVariants = [
  { name: '低頭看手機斜穿', cue: '行人低頭朝車道斜走', exit: -1,
    points: [point(2, -1.8, 2.2, 'scroll'), point(6, -8.2, 5, 'cross')] },
  { name: '追公車踏入車道', cue: '路邊乘客往前追車', exit: -1,
    points: [point(1.3, -0.25, 3.2, 'chaseBus'), point(2.9, -3.8, 6.8, 'cross'), hold(3.5,-3.8,6.8), point(6,-7,7,'cross')] },
  { name: '路邊招手攔車', cue: '行人探出路緣招車', exit: 1,
    points: [point(1.6,-2.8,0,'hail'), point(3.8,-2.8,0,'hail'), point(6,0.5,0.3,'returnCurb')] },
  { name: '彎身撿拾掉落物', cue: '行人急步靠近路面並蹲下', exit: 1,
    points: [point(1.2,-2.1,-1.7,'cross'), point(2.6,-2.1,-1.7,'retrieve'), point(3.6,-2.8,-2.2,'retrieve'), point(6,0.3,-1.5,'returnCurb')] },
  { name: '借車道繞過騎樓', cue: '行人將沿外側車道繞行', exit: 1,
    points: [point(1.4,-2.3,0.4,'stepOut'), point(4.6,-2.3,5.4,'roadDetour'), point(6,0.4,6.1,'returnCurb')] },
];
export function stageCrossing(actor, variant) {
  actor.crossingName = variant.name;
  actor.extraMotion = { points: makeTrack(variant.points), exit: variant.exit, dir: 1 };
}

export function stageExtra(id, put, h, anchor) {
  const curb = h - 1.15,
    inner = h * 0.31,
    outer = h * 0.7;
  function actor(type, x, z, points, options = {}) {
    const dir = options.dir ?? 1;
    const a = put(type, x, anchor + z, dir);
    a.heading = options.heading ?? (dir < 0 ? towardRider : 0);
    a.extraMotion = {
      points: makeTrack(points),
      dir,
      exit: options.exit,
      parked: options.parked,
      warning: options.warning,
      startLane: options.lane,
      preRoll: options.preRoll ?? 0,
    };
    if (options.parked && !points.length) a.fixed = true;
    return a;
  }
  switch (id) {
    case 'E17': // The car crosses the centre line to pass a moving scooter, then returns.
      actor(
        'car',
        -inner,
        3,
        [
          point(1.25, inner + 1.25, -7, 'overtakeOut', left),
          point(2.9, inner + 1.65, -24, 'opposingPass'),
          point(4.7, 0, -39, 'returnLane', right),
          point(5.5, 0, -45, 'cruise'),
        ],
        { dir: -1, warning: left, preRoll: -0.9 },
      );
      actor('scooter', -inner - 0.45, -9, [point(5.5, 0, -16, 'cruise')], { dir: -1, preRoll: -0.55 });
      break;
    case 'E18': // Cuts diagonally before reaching the intersection centre.
      actor(
        'car',
        -inner,
        4,
        [
          point(0.9, 1, -2.7, 'earlyLeft', left),
          point(2.6, inner + 2.1, -5.4, 'cutCorner', left),
          point(4.8, h + inner + 3, -5.8, 'exit', left),
        ],
        { dir: -1, exit: 1, warning: left, preRoll: -0.45 },
      );
      break;
    case 'E19': // Edges around road works, pauses opposite the cones, then returns.
      actor(
        'van',
        -outer,
        9,
        [
          point(1.7, outer + 0.8, -3, 'borrowLane', left),
          hold(2.5, outer + 0.8, -3),
          point(4.5, outer + 1, -13, 'workBypass'),
          point(6.2, 0, -22, 'returnLane', right),
        ],
        { dir: -1, warning: left },
      );
      actor('barrier', -outer, 0, [], { parked: true });
      actor('cones', -outer - 0.45, 3, [], { parked: true });
      break;
    case 'E20': // Oncoming car waiting to turn masks a faster approaching two-wheeler.
      actor(
        'scooter',
        -inner - 0.9,
        9,
        [
          point(1.2, -1, -5, 'emergeBlind'),
          point(2.9, -1.3, -18, 'passTurningCar'),
          point(4.4, -0.8, -28, 'cruise'),
        ],
        { dir: -1, preRoll: -0.6 },
      );
      actor(
        'car',
        -inner,
        0,
        [
          hold(2.3),
          point(3.4, 0.9, -2, 'leftTurn', left),
          point(5.7, h + inner + 2, -3.2, 'exit', left),
        ],
        { dir: -1, exit: 1, warning: left },
      );
      break;
    case 'E21': // Parallel parking swings the nose out; direction of travel reverses.
      actor(
        'car',
        outer,
        -1,
        [
          point(0.75, -0.45, 1, 'alignParking', right),
          hold(1.2, -0.45, 1),
          point(2.7, -1.25, -1.2, 'reverseSwing', back),
          point(4.8, curb - outer, -4.2, 'reversePark', back),
          hold(6, curb - outer, -4.2),
        ],
        { parked: true, warning: right },
      );
      break;
    case 'E22':
      actor(
        'car',
        curb,
        0,
        [
          point(0.85, -0.45, 0.45, 'edgeOut', left),
          hold(1.5, -0.45, 0.45),
          point(3, inner - curb, 3, 'curbLaunch', left),
          point(5.5, inner - curb, 17, 'cruise'),
        ],
        { warning: left },
      );
      break;
    case 'E23':
      actor(
        'bus',
        h - 1.36,
        0,
        [
          hold(0.55),
          point(2.4, -2.2, 3, 'busDeparture', left),
          point(4.2, -3.1, 11, 'merge', left),
          point(6, -3.1, 21, 'cruise'),
        ],
        { warning: left },
      );
      actor('scooter', inner, -10, [
        point(2.4, -0.35, 6, 'passStop'),
        point(4.4, -0.65, 15, 'follow'),
        point(6, -0.65, 23, 'cruise'),
      ]);
      break;
    case 'E24': {
      // A passenger debarks on the traffic side of the curb gap.
      const busX = h - 3.55;
      actor(
        'pedestrian',
        busX + 1.94,
        2.25,
        [
          hold(0.55),
          point(1.45, 0.48, 0, 'alight'),
          hold(2.2, 0.48, 0),
          point(4.5, 3.55, 0, 'reachSidewalk'),
        ],
        { heading: towardRight, exit: 1 },
      );
      actor('bus', busX, 0, [], { parked: true, warning: brake });
      break;
    }
    case 'E25':
      actor(
        'pedestrian',
        curb + 0.8,
        0,
        [point(0.9, -0.58, 0, 'peek'), hold(1.75, -0.58, 0), point(5.5, -7.2, -0.35, 'crossGap')],
        { heading: towardLeft, exit: -1 },
      );
      actor('car', curb, -4.8, [], { parked: true });
      actor('van', curb, 4.8, [], { parked: true });
      break;
    case 'E26':
      actor(
        'scooter',
        outer,
        -11,
        [
          point(1.5, -1.75, 5, 'passYieldingCar', left),
          point(2.85, -2.1, 10, 'approachCrosswalk'),
          point(3.6, -2.1, 11.2, 'brake', brake),
          hold(5, -2.1, 11.2),
        ],
        { warning: left },
      );
      actor('car', outer, -2, [hold(5)], { warning: brake });
      actor('pedestrian', h + 0.1, 3, [point(5, -6.25, 0, 'cross')], { heading: towardLeft, exit: -1 });
      break;
    case 'E27':
      actor(
        'car',
        h - 1.6,
        0.4,
        [point(1.6, -3.7, 0, 'enterBox'), hold(3.9, -3.7, 0), point(6, -11.4, 0, 'clearBox')],
        { heading: towardLeft, exit: -1, warning: brake },
      );
      actor('car', -3.9, 0.4, [hold(2), point(6, -10, 0, 'queueRelease')], {
        heading: towardLeft,
        exit: -1,
      });
      break;
    case 'E28': // Waiting riders extend beyond the painted hook-turn box.
      actor(
        'scooter',
        outer - 0.8,
        -5,
        [
          point(1.5, 1.25, 3.5, 'joinHookQueue', right),
          hold(3.5, 1.25, 3.5),
          point(5.8, -5.5, 3.5, 'hookRelease'),
        ],
        { exit: -1, warning: right },
      );
      actor('scooter', outer + 0.65, 1, [hold(2), point(5.8, -8.2, 0, 'hookRelease')], {
        heading: towardLeft,
        exit: -1,
      });
      break;
    case 'E29':
      actor(
        'suv',
        inner,
        -5,
        [
          point(1, 0.35, 2.5, 'approach'),
          point(2.8, outer - inner + 1, 6, 'rightHook', right),
          point(5, h - inner + 3, 6.5, 'exit', right),
        ],
        { exit: 1, warning: right },
      );
      actor('scooter', outer, -14.5, [
        point(2.2, 0, 9, 'straightThrough'),
        point(3.7, 0, 11, 'brake', brake),
        point(5, 0, 15, 'recover'),
      ]);
      break;
    case 'E30':
      actor('bicycle', curb - 1.38, -6.3, [
        point(1.45, -1.2, 3.6, 'avoidDoor', left),
        point(3.4, -2.0, 8.1, 'passDoor'),
        point(5.3, -0.35, 13, 'returnLane', right),
      ]);
      actor(
        'car',
        curb,
        0.8,
        [
          point(1.15, 0, 0, 'door', { door: 1 }),
          point(3.4, 0, 0, 'door', { door: 1 }),
          point(5.3, 0, 0, 'parked'),
        ],
        { parked: true, warning: brake },
      );
      break;
    case 'E31':
      actor('bicycle', outer - 1.05, -0.2, [
        point(2.2, 0, 5, 'abreast'),
        point(3.9, 1.25, 7.5, 'fallIn', right),
        point(5.7, 2, 11, 'singleFile'),
      ]);
      actor('bicycle', outer + 0.95, 0.7, [
        point(2.2, 0, 5.2, 'abreast'),
        point(5.7, 0, 14.9, 'leadFile'),
      ]);
      break;
    case 'E32':
      actor(
        'pedestrian',
        h + 0.15,
        0,
        [
          point(2.1, -3.5, 0, 'startCross'),
          hold(2.85, -3.5, 0),
          point(4.6, -1.4, -0.25, 'turnBack'),
          point(5.8, 0.25, -0.3, 'reachSidewalk'),
        ],
        { heading: towardLeft, exit: 1 },
      );
      break;
    case 'E33':
      actor(
        'ebike',
        h - 0.68,
        4,
        [
          point(1.9, -1.75, -4, 'curbWrongWay'),
          point(3.6, -2.25, -10.3, 'passParked'),
          point(5.5, -0.38, -16.3, 'curbReturn'),
        ],
        { dir: -1 },
      );
      actor('car', curb + 0.2, -2.6, [], { parked: true });
      break;
    case 'E34':
      actor(
        'debris',
        outer,
        0,
        [
          point(1.4, -1.25, 1.5, 'slideLoad'),
          point(3.0, -2.35, 2.05, 'settleLoad'),
          hold(5, -2.35, 2.05),
        ],
        { parked: true },
      );
      actor('truck', outer + 0.15, 5.7, [point(2, 0, 8, 'carryLoad'), point(5, 0.25, 22, 'cruise')]);
      break;
    case 'E35':
      actor(
        'van',
        h + 2.65,
        0,
        [
          point(1.55, -2.4, 0, 'reverseExit', back),
          hold(2.2, -2.4, 0),
          point(3.8, -4.7, -0.7, 'reversePivot', back),
          point(5.7, -4.95, 4.7, 'depart'),
        ],
        { heading: towardRight, warning: brake },
      );
      break;
    case 'E36':
      actor(
        'van',
        outer,
        -7,
        [hold(1.6), point(3.4, -3.15, 3.5, 'zipperIn', left), point(5.6, -3.25, 14, 'clearWorks')],
        { warning: left },
      );
      actor('car', inner, -0.7, [point(1.8, 0, 5.8, 'zipperLead'), point(5.6, 0, 24, 'cruise')]);
      actor('barrier', outer, 1.6, [], { parked: true });
      actor('cones', outer + 0.4, -1.9, [], { parked: true });
      break;
  }
}

// Monotone Hermite interpolation gives continuous motion through waypoints and zero
// velocity wherever a vehicle is waiting, changes direction, or pulls to a stop.
function makeTrack(points) {
  const track = [point(0, 0, 0, 'ready'), ...points];
  for (const axis of ['x', 'z']) {
    for (let i = 0; i < track.length; i++) {
      const current = track[i],
        before = track[i - 1],
        after = track[i + 1];
      const back = before ? (current[axis] - before[axis]) / (current.seconds - before.seconds) : null;
      const next = after ? (after[axis] - current[axis]) / (after.seconds - current.seconds) : null;
      const slope =
        back === null
          ? (next ?? 0)
          : next === null
            ? back
            : next * back > 0
              ? (2 * next * back) / (next + back)
              : 0;
      current['v' + axis] = slope;
    }
  }
  return track;
}
function sample(motion, t) {
  const track = motion.points;
  for (let i = 1; i < track.length; i++) {
    const next = track[i],
      previous = track[i - 1];
    if (t > next.seconds) continue;
    const duration = next.seconds - previous.seconds;
    const u = Math.max(0, (t - previous.seconds) / duration),
      u2 = u * u,
      u3 = u2 * u;
    const smooth = 3 * u2 - 2 * u3,
      outgoing = (u3 - 2 * u2 + u) * duration,
      incoming = (u3 - u2) * duration;
    return {
      x: previous.x + (next.x - previous.x) * smooth + outgoing * previous.vx + incoming * next.vx,
      z: previous.z + (next.z - previous.z) * smooth + outgoing * previous.vz + incoming * next.vz,
      state: next.state,
      braking: !!next.braking,
      indicator: next.indicator ?? 0,
      reverse: !!next.reverse,
      door: (previous.door ?? 0) + ((next.door ?? 0) - (previous.door ?? 0)) * smooth,
    };
  }
  const last = track.at(-1);
  return { ...last, state: track.length === 1 ? 'parked' : last.state, door: last.door ?? 0 };
}
export function prepareExtra(g, dt) {
  for (const a of g.actors) {
    const m = a.extraMotion;
    a.indicator = m.warning?.indicator ?? 0;
    a.braking = m.warning?.braking ?? false;
    a.state = 'watch';
    if (m.preRoll) {
      a.z += m.preRoll * dt;
      a.speed = Math.abs(m.preRoll);
    }
  }
}
export function forecastExtra(a, seconds) {
  const m = a.extraMotion;
  const from = a.script?.phase === 'active' ? (a.extraTime ?? 0) : 0;
  const prior = sample(m, from),
    next = sample(m, from + seconds),
    earlier = sample(m, Math.max(from, from + seconds - 0.05));
  const dx = next.x - earlier.x,
    dz = next.z - earlier.z;
  const heading =
    Math.abs(dx) + Math.abs(dz) > 1e-6 ? Math.atan2(dx, dz) + (next.reverse ? Math.PI : 0) : a.heading;
  const extension = next.door * 0.95;
  return [
    a.x + next.x - prior.x - extension * 0.5,
    a.z + next.z - prior.z,
    heading,
    a.width + extension,
    a.length,
  ];
}
export function moveExtra(g, dt) {
  for (const a of g.actors) {
    const m = a.extraMotion;
    const from = a.extraTime ?? 0;
    const prior = sample(m, from),
      next = sample(m, from + dt);
    const dx = next.x - prior.x,
      dz = next.z - prior.z;
    a.x += dx;
    a.z += dz;
    a.extraTime = from + dt;
    a.speed = Math.hypot(dx, dz) / dt;
    if (a.speed > 0.05) a.heading = Math.atan2(dx, dz) + (next.reverse ? Math.PI : 0);
    a.state = next.state;
    a.indicator = next.indicator ?? 0;
    a.braking = !!next.braking;
    a.door = next.door ?? 0;
  }
}
export function finishExtra(g) {
  for (const a of g.actors) {
    const m = a.extraMotion;
    a.script = null;
    a.indicator = 0;
    a.braking = false;
    a.door = 0;
    if (m.parked) {
      a.fixed = true;
      a.state = 'parked';
      a.speed = 0;
    } else if (m.exit) {
      a.drift = m.exit;
      a.state = 'exit';
      a.speed = a.type === 'pedestrian' ? 1.65 : 3.8;
      a.heading = m.exit * towardRight;
    } else {
      a.dir = m.dir;
      a.state = 'recover';
      a.think = 0;
      a.lane = m.startLane ?? a.x;
      a.home = a.lane;
      a.desired = a.cruise;
    }
  }
}
