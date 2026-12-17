// Chalk sketches for the unit headers on the contents page, one per unit, drawn in the unit's colour.
// Each entry is the inside of an SVG with viewBox 0 0 600 180; keep the left ~200 px light (the unit title sits there
// on narrow screens). Classes, styled in lib/units.css:
//   d  a stroke that draws itself in when the unit scrolls into view (--k orders the strokes)
//   t  text or a filled shape that fades in
//   a  a faint chalk white instead of the unit colour;  faint  even fainter
// A sketch may add one looping motion after it is drawn: give an element a class that lib/units.css animates (swap-a,
// hop, orbit, ride, spin, tilt, breathe, ...), or add your own .seen .unit-art .NAME rule and keyframes in a <style> in index.html.
'use strict';
(() => {
  let k = 0;
  const P = (d, cls = '', extra = '') => `<path class="d ${cls}" pathLength="1" style="--k:${k++}" d="${d}" ${extra}/>`;
  const Tx = (x, y, s, size = 24, cls = '', anchor = 'start') => `<text class="t ${cls}" style="--k:${k++}" x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${s}</text>`;
  const C = (cx, cy, r, cls = '') => `<circle class="d ${cls}" pathLength="1" style="--k:${k++}" cx="${cx}" cy="${cy}" r="${r}"/>`;
  const reset = s => { k = 0; return s; };

  window.UNIT_ART = [
    // 1 技术滑行: a slope, the fall line, and a board that carves down it, leaving an S on the snow.
    reset(
      // the slope's edge and its fall line
      P('M232 44L572 148', 'a') + P('M250 60L560 156', 'faint') +
      // one carved turn, then the next: the S a board leaves on the snow
      P('M252 62Q330 40 372 92Q410 138 492 122Q540 112 566 146') +
      // the board rides the turn it has just drawn
      `<g class="t ride" style="--k:${k++};offset-path:path('M252 62Q330 40 372 92Q410 138 492 122Q540 112 566 146')">` +
        `<path d="M-22 -3L22 3" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/>` +
        `<circle cy="-2" r="6" fill="currentColor" stroke="none"/>` +
      `</g>` +
      Tx(240, 166, '立刃 · 施压 · 旋转', 22, 'a')
    ),
  ];
})();
