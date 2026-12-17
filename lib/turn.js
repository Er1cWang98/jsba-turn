// This book's shared element library: the slope, the rider, the board, force arrows and tracks.
// Loaded after engine.js. Every element is drawn around its own origin and placed with put();
// chapter code positions and animates them. See books/jsba-turn/chapters/chNN.md for how they are used.
'use strict';

/* ---------- colours: one colour, one meaning, across the book ---------- */
const SNOW = {
  slope: '#2f4a52',       // the snow surface
  slopeTop: '#3d5d66',    // its lit edge
  edge: '#f0b45a',        // the steel edge: wherever a board edge bites, and the angle it makes
  press: '#e86a5c',       // pressure: the arrows and the bend it causes
  twist: '#7fb8e8',       // rotation: the axis, the upper body leading
  track: '#9fd0c4',       // the path a board leaves on the snow
  rider: '#ece8dc',       // the rider's body
  riderDark: '#9aaba3',   // the rider's far limbs and joints
  board: '#d8d2c0'        // the board's body
};

/* ---------- the slope: a side view of a snow slope, tilted by `deg` ---------- */
// Origin at the centre of the slope surface. The fall line runs down the slope, to the right.
// Returns { g, deg, pt(d, h) } where pt(d, h) gives a local point d px along the slope and h px above it.
function slope(parent, { x = 800, y = 620, deg = 18, w = 1500, depth = 520, o = 1 } = {}) {
  const g = G(parent, { x, y, r: deg, o });
  const a = deg * Math.PI / 180;
  // the snow: a wide slab whose top edge is the surface (y = 0)
  path(g, `M${-w / 2} 0H${w / 2}V${depth}H${-w / 2}Z`, { fill: SNOW.slope });
  path(g, `M${-w / 2} 0H${w / 2}`, { stroke: SNOW.slopeTop, 'stroke-width': 6 });
  // a few soft contour strokes so the tilt reads at a glance
  for (let i = 1; i <= 3; i++) {
    const yy = i * 110;
    path(g, `M${-w / 2 + 60} ${yy}H${w / 2 - 60}`, { stroke: SNOW.slopeTop, 'stroke-width': 2 }, { o: .35 });
  }
  return {
    g, deg, w, pt: (d, h = 0) => ({ x: d, y: -h }),
    // the same point in stage coordinates, for labels drawn outside the slope group (they stay upright)
    screen: (d, h = 0) => ({ x: x + d * Math.cos(a) + h * Math.sin(a), y: y + d * Math.sin(a) - h * Math.cos(a) })
  };
}

/* ---------- the board: a side view, with an edge angle and a bend ---------- */
// Drawn along the x axis, length len, centred on the origin. `edge` is the angle the board makes
// with the snow (degrees, 0 = flat). shape(k) presses it down: the middle sinks by k px and the ends lift by 3k,
// so the bindings stay where they are and a rider standing on them does not move.
function board(parent, { x = 0, y = 0, len = 300, edge = 0, bend = 0, thick = 12, o = 1 } = {}) {
  const g = G(parent, { x, y, o });
  const h = len / 2, bx = h * .5;
  // the deck: a curve through tail, middle and nose
  const deck = path(g, '', { stroke: SNOW.board, 'stroke-width': thick });
  // the steel edge: a thinner line under the deck, coloured when it bites
  const edgeLine = path(g, '', { stroke: SNOW.edge, 'stroke-width': 3 });
  // the nose and tail turn up
  const tailTip = path(g, '', { stroke: SNOW.board, 'stroke-width': thick });
  const noseTip = path(g, '', { stroke: SNOW.board, 'stroke-width': thick });
  // binding marks, so the bend reads against fixed points
  const markA = path(g, '', { stroke: SNOW.riderDark, 'stroke-width': 4 });
  const markB = path(g, '', { stroke: SNOW.riderDark, 'stroke-width': 4 });
  const shape = (k = 0) => {
    const e = -3 * k;                                // the ends lift by 3k, so the deck passes through the bindings at y = 0
    deck.setAttribute('d', `M${-h} ${e}Q0 ${5 * k} ${h} ${e}`);
    edgeLine.setAttribute('d', `M${-h} ${e + thick / 2 + 2}Q0 ${5 * k + thick / 2 + 2} ${h} ${e + thick / 2 + 2}`);
    tailTip.setAttribute('d', `M${-h} ${e}q-22 -2 -30 -16`);
    noseTip.setAttribute('d', `M${h} ${e}q22 -2 30 -16`);
    markA.setAttribute('d', `M${-bx} -8v16`);
    markB.setAttribute('d', `M${bx} -8v16`);
  };
  shape(bend);
  return {
    g, deck, edgeLine, len, h, shape,
    // where a binding sits along the board, in board coordinates (x along, y above)
    foot: side => ({ x: side * bx, y: 0 })
  };
}

/* ---------- the rider: a figure that can crouch, lean and turn its upper body ---------- */
// Origin at the board's centre, standing up (negative y). pose({ crouch, lean, turn, arm }) redraws the figure with
// its feet planted where they are: `crouch` 0..1 bends the knees (1 = deep crouch, the hips come down), `lean` degrees
// tilts the whole body (into the hill or out of it), `turn` -1..1 leans the upper body toward the nose (1) or the
// tail (-1), `arm` -1..1 swings the leading arm.
function rider(parent, { x = 0, y = 0, s = 1, crouch = 0, lean = 0, turn = 0, arm = 0, o = 1 } = {}) {
  const g = G(parent, { x, y, s, o });
  const idle = G(g);                                   // sway() moves this; nothing else writes to it
  const body = G(idle);
  // far leg, then near leg, drawn from the feet up
  const legs = [
    path(body, '', { stroke: SNOW.riderDark, 'stroke-width': 20 }),
    path(body, '', { stroke: SNOW.rider, 'stroke-width': 22 })
  ];
  const torso = path(body, '', { stroke: SNOW.rider, 'stroke-width': 30 });
  const head = mk('circle', { r: 26, fill: SNOW.rider }, body);
  const arms = path(body, '', { stroke: SNOW.rider, 'stroke-width': 16 });
  const pose = ({ crouch = 0, lean = 0, turn = 0, arm = 0 } = {}) => {
    const legLen = 150 - crouch * 62;                // the legs shorten as the knees bend
    const hipY = -legLen, shoulderY = hipY - 130;
    const kneeOut = 34 + crouch * 30;                // knees push forward when crouched
    legs.forEach((e, i) => {
      const footX = i ? 58 : -58;
      e.setAttribute('d', `M${footX} 0L${footX * .5 + kneeOut} ${hipY * .55}L0 ${hipY}`);
    });
    const tx = turn * 30;
    torso.setAttribute('d', `M0 ${hipY}L${tx} ${shoulderY}`);
    head.setAttribute('cx', tx * 1.15); head.setAttribute('cy', shoulderY - 34);
    const hand = { x: tx + 70 + arm * 40, y: shoulderY + 30 - arm * 46 };
    arms.setAttribute('d', `M${tx} ${shoulderY + 12}L${hand.x} ${hand.y}`);
    put(body, { r: lean });
    return { hipY, shoulderY, hand };
  };
  const at = pose({ crouch, lean, turn, arm });
  return { g, idle, body, legs, torso, head, arms, pose, hipY: at.hipY, shoulderY: at.shoulderY, hand: () => at.hand };
}

/* ---------- a force arrow: from a contact point, label on the arrow, length = magnitude ---------- */
// The arrow starts at (x, y) and points along `angle` (degrees, 0 = right, 90 = down). The label sits on
// the shaft. Returns { g, shaft, head, label } so a chapter can grow, shrink or recolour it.
function forceArrow(parent, { x = 0, y = 0, angle = 90, len = 120, label = '', color = SNOW.press, width = 7, size = 28, o = 1 } = {}) {
  const g = G(parent, { x, y, r: angle, o });
  const shaft = path(g, `M0 0H${len - 18}`, { stroke: color, 'stroke-width': width });
  const head = path(g, `M${len - 26} ${-width * 1.7}L${len} 0L${len - 26} ${width * 1.7}`, { stroke: color, 'stroke-width': width });
  // the label is drawn upright in the parent, so it never rotates with the arrow
  const a = angle * Math.PI / 180;
  const labelEl = T(parent, label, { x: x + Math.cos(a) * len * .5 + 16, y: y + Math.sin(a) * len * .5 - 14, size, fill: color, weight: 600, o });
  return { g, shaft, head, label: labelEl, len };
}

/* ---------- a track: the path a board leaves on the snow ---------- */
// `d` is a path in the parent's coordinates. Made to be drawn on (pathLength is set), so draw() lays it down.
function track(parent, d, { width = 5, color = SNOW.track, dash = '' } = {}) {
  return path(parent, d, { stroke: color, 'stroke-width': width }, { d: 0 });
}

/* ---------- a top view of the board, with its boots, for the turning and twisting beats ---------- */
// Seen from above: the board runs along the x axis, nose to the right, length len. `heading` turns the whole board
// (degrees), `nose` and `tail` are the edge angles at each end (degrees), so a twist shows as the two ends disagreeing.
// `press` marks which edge is biting: 1 = the uphill (top) edge, -1 = the downhill (bottom) edge, 0 = flat.
// shape(nose, tail) redraws it twisted; the boots turn with their ends.
// The boots are drawn in the rider's own colours: orange means an edge and blue a rotation, never a foot.
function boardTop(parent, { x = 0, y = 0, len = 420, heading = 0, nose = 0, tail = 0, press = 0, width = 54, o = 1 } = {}) {
  const g = G(parent, { x, y, r: heading, o });
  const h = len / 2, w = width / 2;
  // the deck: a board with a rounded nose and tail, its two ends tilted by `nose` and `tail`
  const deck = path(g, '', { fill: SNOW.board });
  // the two steel edges: outlines in the snow's dark, the biting one in the edge colour and thicker
  const top = path(g, '', { stroke: press === 1 ? SNOW.edge : SNOW.slope, 'stroke-width': press === 1 ? 8 : 3 });
  const bottom = path(g, '', { stroke: press === -1 ? SNOW.edge : SNOW.slope, 'stroke-width': press === -1 ? 8 : 3 });
  // an arrowhead on the nose: which end leads
  path(g, `M${h - 32} -11l16 11l-16 11`, { stroke: SNOW.slope, 'stroke-width': 5 });
  // the boots: one across the board at each foot, each turned by its end's angle
  const foot = fx => {
    const f = G(g, { x: fx, y: 0 });
    mk('rect', { x: -15, y: -w - 13, width: 30, height: width + 26, rx: 13, fill: SNOW.riderDark }, f);
    path(f, `M-15 ${w * .15}h30`, { stroke: SNOW.slope, 'stroke-width': 5 });   // the strap
    return f;
  };
  const front = foot(h * .5), back = foot(-h * .5);
  const shape = (nose = 0, tail = 0) => {
    const ny = Math.sin(nose * Math.PI / 180) * w, ty = Math.sin(tail * Math.PI / 180) * w;
    deck.setAttribute('d', `M${-h} ${-w + ty}L${h} ${-w + ny}A${w} ${w} 0 0 1 ${h} ${w - ny}L${-h} ${w - ty}A${w} ${w} 0 0 1 ${-h} ${-w + ty}Z`);
    top.setAttribute('d', `M${-h} ${-w + ty}L${h} ${-w + ny}`);
    bottom.setAttribute('d', `M${-h} ${w - ty}L${h} ${w - ny}`);
    put(front, { r: nose }); put(back, { r: tail });
  };
  shape(nose, tail);
  return { g, x, y, deck, top, bottom, front, back, h, w, shape };
}

/* ---------- a top view of the rider, standing across the board ---------- */
// Origin on the board's centre. Seen from above a rider's shoulders lie along the board, the arms reach out toward
// the nose and the tail, and each leg runs to its boot: `span` is half the distance between the feet, in the
// rider's own scale. pose({ shoulders, hips, lean }) turns the upper body and the hips (degrees, each about the
// body's centre) with the feet staying on their boots, and moves the body toward an edge (`lean`, -1..1).
function riderTop(parent, { x = 0, y = 0, s = 1, shoulders = 0, hips = 0, lean = 0, span = 105, o = 1 } = {}) {
  const g = G(parent, { x, y, s, o });
  const idle = G(g);                                   // sway() moves this; nothing else writes to it
  const body = G(idle);
  const legs = [-1, 1].map(() => path(body, '', { stroke: SNOW.riderDark, 'stroke-width': 22 }));
  const pelvis = G(body);
  path(pelvis, 'M-30 0H30', { stroke: SNOW.riderDark, 'stroke-width': 26 });
  // the upper body: the shoulders, the arms a little further out, gloves, and the helmet with its goggles toward the nose.
  // Each light part has the snow's dark under it, so the figure reads against the pale board it stands on.
  const up = G(body);
  path(up, 'M-46 0H46', { stroke: SNOW.slope, 'stroke-width': 44 });
  path(up, 'M-46 0H46', { stroke: SNOW.rider, 'stroke-width': 34 });
  // the arms reach out toward the toes, clear of the legs, so each reads on its own
  path(up, 'M-46 0L-84 30M46 0L84 30', { stroke: SNOW.slope, 'stroke-width': 23 });
  path(up, 'M-46 0L-84 30M46 0L84 30', { stroke: SNOW.rider, 'stroke-width': 15 });
  for (const sd of [-1, 1]) mk('circle', { cx: sd * 86, cy: 32, r: 12, fill: SNOW.riderDark, stroke: SNOW.slope, 'stroke-width': 3 }, up);
  mk('circle', { cx: 0, cy: 0, r: 26, fill: SNOW.rider, stroke: SNOW.slope, 'stroke-width': 4 }, up);
  path(up, 'M10 -17Q32 0 10 17', { stroke: SNOW.slope, 'stroke-width': 7 });
  const pose = ({ shoulders = 0, hips = 0, lean = 0 } = {}) => {
    const hr = hips * Math.PI / 180;
    put(body, { y: lean * 14 });
    put(pelvis, { r: hips }); put(up, { r: shoulders });
    // each leg runs from its boot, which does not move, to the hip above it, with the knee a little toward the toes
    legs.forEach((e, i) => {
      const sd = i ? 1 : -1, fx = sd * span, hx = Math.cos(hr) * sd * 26, hy = Math.sin(hr) * sd * 26;
      e.setAttribute('d', `M${fx} 0Q${(fx + hx) / 2} 14 ${hx} ${hy}`);
    });
  };
  pose({ shoulders, hips, lean });
  return { g, idle, body, legs, pelvis, up, pose };
}

// A rider on a board seen from above, as one piece: move or turn `rig` and both go.
function topRig(parent, { x = 0, y = 0, len = 420, s = .9, heading = 0, nose = 0, tail = 0, press = 0, hips = 0, shoulders = 0, o = 1 } = {}) {
  const rig = G(parent, { x, y, r: heading, o });
  const bd = boardTop(rig, { len, nose, tail, press });
  const rd = riderTop(rig, { s, span: bd.h * .5 / s, hips, shoulders });
  return { rig, bd, rd };
}

/* ---------- the snow seen from above: the whole stage, with the corduroy a groomer leaves ---------- */
// The fine parallel lines are the cue that this is a slope looked down on, and a pill names the view.
function snowTop(parent, { w = 1600, h = 900, fall = null } = {}) {
  const g = G(parent);
  path(g, `M0 0H${w}V${h}H0Z`, { fill: SNOW.slope });
  for (let y = 40; y < h; y += 62) path(g, `M0 ${y}H${w}`, { stroke: SNOW.slopeTop, 'stroke-width': 2 }, { o: .28 });
  const pill = G(g, { x: w - 150, y: 96 });
  mk('rect', { x: -84, y: -27, width: 168, height: 54, rx: 27, fill: SNOW.slope, stroke: COL.dim, 'stroke-width': 2 }, pill);
  path(pill, 'M-62 0Q-44 -15 -26 0Q-44 15 -62 0Z', { stroke: COL.dim, 'stroke-width': 2.5 });
  mk('circle', { cx: -44, cy: 0, r: 5, fill: COL.dim }, pill);
  T(pill, '俯视', { x: -10, y: 10, size: 27, fill: COL.dim, weight: 600 });
  if (fall) {   // which way is down the slope
    const f = G(g, { x: fall.x, y: fall.y });
    path(f, 'M0 -70V60', { stroke: COL.dim, 'stroke-width': 4 });
    path(f, 'M-13 44L0 62L13 44', { stroke: COL.dim, 'stroke-width': 4 });
    T(f, '下坡', { x: 0, y: 102, size: 24, fill: COL.dim, anchor: 'middle', weight: 600 });
  }
  return { g, pill };
}

/* ---------- lines for a board to ride ---------- */
// A piece of track, measured by length. at(q) gives the point q of the way along it and the heading there, so a track
// drawn on with the same q ends exactly under a board put at at(q); `d` is the path, `end` where the piece finishes.
// rideStraight runs len px from (x, y) heading a0 degrees. rideArc is an arc of radius R turning by `turn` degrees
// (negative turns up the screen when heading right, that is, toward the top of the picture).
function rideStraight(x, y, a0, len) {
  const a = a0 * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
  return {
    d: `M${x} ${y}L${x + ux * len} ${y + uy * len}`, total: len,
    at: q => ({ x: x + ux * len * q, y: y + uy * len * q, r: a0 }),
    end: { x: x + ux * len, y: y + uy * len, r: a0 }
  };
}
function rideArc(x, y, a0, R, turn) {
  const rad = a => a * Math.PI / 180, th = rad(turn), sg = Math.sign(turn) || 1;
  const ux = Math.cos(rad(a0)), uy = Math.sin(rad(a0));
  const nx = -uy * sg, ny = ux * sg;                  // toward the inside of the turn
  const p2 = [x + R * Math.abs(Math.sin(th)) * ux + R * (1 - Math.cos(th)) * nx, y + R * Math.abs(Math.sin(th)) * uy + R * (1 - Math.cos(th)) * ny];
  const k = 4 / 3 * Math.tan(Math.abs(th) / 4) * R, a1 = rad(a0 + turn);
  const c1 = [x + ux * k, y + uy * k], c2 = [p2[0] - Math.cos(a1) * k, p2[1] - Math.sin(a1) * k];
  const pt = t => {
    const s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t;
    return [a * x + b * c1[0] + c * c2[0] + d * p2[0], a * y + b * c1[1] + c * c2[1] + d * p2[1]];
  };
  const N = 200, cum = [0];
  for (let i = 1, prev = pt(0); i <= N; i++) {
    const q = pt(i / N);
    cum.push(cum[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
    prev = q;
  }
  const total = cum[N];
  const at = q => {
    const target = Math.max(0, Math.min(1, q)) * total;
    let i = 1;
    while (i < N && cum[i] < target) i++;
    const t = (i - 1 + (cum[i] > cum[i - 1] ? (target - cum[i - 1]) / (cum[i] - cum[i - 1]) : 0)) / N;
    const a = pt(Math.max(0, t - .01)), b = pt(Math.min(1, t + .01)), p = pt(t);
    return { x: p[0], y: p[1], r: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
  };
  return { d: `M${x} ${y}C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`, at, total, end: at(1) };
}

/* ---------- an edge-angle gauge: the board's cross-section standing on the snow ---------- */
// A small side view, end on, for the top-view beats: the board stands at `angle` degrees to the snow. set(angle) turns it.
function edgeGauge(parent, { x = 0, y = 0, angle = 0, size = 150, o = 1 } = {}) {
  const g = G(parent, { x, y, o });
  path(g, `M${-size * .8} 0H${size * .8}`, { stroke: SNOW.slopeTop, 'stroke-width': 6 });   // the snow surface
  for (let i = -3; i <= 3; i++) path(g, `M${i * size * .22} 8l-14 16`, { stroke: SNOW.slopeTop, 'stroke-width': 2 }, { o: .6 });
  const deck = path(g, '', { stroke: SNOW.board, 'stroke-width': 13 });
  const arc = path(g, '', { stroke: SNOW.edge, 'stroke-width': 3 });
  T(g, '立刃角度', { x: 0, y: 66, size: 24, fill: COL.dim, anchor: 'middle', weight: 600 });
  const set = a => {
    const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), R = size * .45;
    deck.setAttribute('d', `M0 0L${c * size} ${-s * size}`);
    arc.setAttribute('d', a < 2 ? '' : `M${R} 0A${R} ${R} 0 0 0 ${c * R} ${-s * R}`);
  };
  set(angle);
  return { g, set };
}

/* ---------- a curved arrow: a turn about a point, for the top views ---------- */
// An arc of radius r about (x, y), from the angle `from` to the angle `to` (degrees, 0 = right, 90 = down, so a
// growing angle turns clockwise on screen), with an arrowhead at the `to` end.
function arcArrow(parent, { x = 0, y = 0, r = 60, from = 0, to = 90, color = SNOW.twist, width = 5, o = 1 } = {}) {
  const g = G(parent, { x, y, o });
  const a0 = from * Math.PI / 180, a1 = to * Math.PI / 180, cw = to > from;
  const p0 = [Math.cos(a0) * r, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, Math.sin(a1) * r];
  path(g, `M${p0[0]} ${p0[1]}A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${cw ? 1 : 0} ${p1[0]} ${p1[1]}`, { stroke: color, 'stroke-width': width });
  const u = cw ? [-Math.sin(a1), Math.cos(a1)] : [Math.sin(a1), -Math.cos(a1)];   // the way the arrow is going at its tip
  const n = [-u[1], u[0]], k = width * 2.8;
  path(g, `M${p1[0] - u[0] * k + n[0] * k * .55} ${p1[1] - u[1] * k + n[1] * k * .55}L${p1[0]} ${p1[1]}L${p1[0] - u[0] * k - n[0] * k * .55} ${p1[1] - u[1] * k - n[1] * k * .55}`, { stroke: color, 'stroke-width': width });
  return g;
}

/* ---------- a rider standing on a board is never frozen ---------- */
// The knees give a little and the weight shifts back and forth: a pure function of time, so pause and seek show the
// same frame. It sways the rider's own `idle` group, which no tween touches, so a beat's own moves go on unaffected.
// `top` sways a top-view rider sideways; a side-view rider rocks about its feet.
function sway(rd, D, { amp = 1.4, bob = 2.5, period = 3.6, top = false } = {}) {
  const w = 2 * Math.PI / period;
  clockRun(t => put(rd.idle, top
    ? { x: amp * 2.2 * Math.sin(w * t), y: bob * .6 * Math.sin(w * t * 1.31 + 1) }
    : { r: amp * Math.sin(w * t), y: bob * Math.sin(w * t * 1.31 + 1) }), D, { tail: true });
}

/* ---------- a small label beside what it names ---------- */
function tag(parent, str, { x = 0, y = 0, size = 28, color = SNOW.rider, anchor = 'start', weight = 600, o = 1 } = {}) {
  return T(parent, str, { x, y, size, fill: color, anchor, weight, o });
}
