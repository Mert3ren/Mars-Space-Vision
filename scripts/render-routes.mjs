// Regenerate the README figure with Node.js 24. No browser or npm install required.
import { readFileSync, writeFileSync } from 'node:fs';
import { cellAt, localPoint, slopeGrid, DEFAULT_ROUTING, DEFAULT_RESERVE_SETTINGS, STOP_MINUTES } from '../src/mission.ts';
import { missionRoutes, compareRoutes } from '../src/galeRoutes.ts';

function render(terrain) {
  const [start, end] = ['base', 'science'].map(key =>
    cellAt(terrain, localPoint(terrain, terrain.positions[key])));
  const routes = missionRoutes(terrain, slopeGrid(terrain), start, end, DEFAULT_ROUTING);
  const trips = compareRoutes(routes.options, STOP_MINUTES, 0,
    DEFAULT_RESERVE_SETTINGS, DEFAULT_ROUTING.priority).options;
  if (trips.map(t => t.route.code).join('') !== 'ABC') throw new Error('Review the three Gale routes');

  // Crop the 10 m Gale grid. North is up. Draw one contour per metre.
  const x = col => (col - 21) * 10;
  const y = row => (row - 27) * 10;
  const contours = new Map();
  for (let row = 27; row < 71; row++) {
    for (let col = 21; col < 87; col++) {
      const corners = [[col, row], [col + 1, row], [col + 1, row + 1], [col, row + 1]];
      const z = corners.map(([c, r]) => terrain.elevationM[r * terrain.width + c]);
      if (z.some(v => v == null)) continue;
      for (let level = Math.ceil(Math.min(...z)); level < Math.max(...z); level++) {
        const hits = [];
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          if ((z[i] > level) === (z[j] > level)) continue;
          const f = (level - z[i]) / (z[j] - z[i]);
          const [c, r] = corners[i].map((v, k) => v + f * (corners[j][k] - v));
          hits.push(`${+x(c).toFixed(1)} ${+y(r).toFixed(1)}`);
        }
        if (hits.length === 4 && (z[0] > level) !== (z.reduce((a, b) => a + b, 0) / 4 > level)) {
          hits.unshift(hits.pop());
        }
        for (let k = 0; k < hits.length; k += 2) {
          contours.set(level, (contours.get(level) || '') + `M${hits[k]}L${hits[k + 1]}`);
        }
      }
    }
  }
  const ink = '#101923', white = '#f8f3e9', muted = '#b8c5cf';
  const labels = ['Direct', 'Station 1', 'Station 2'];
  const colors = ['#7dffee', '#ffce77', '#cab5ff'];
  const label = (cx, cy, str, size, color = white, anchor = 'start', weight = 500) =>
    `<text x="${cx}" y="${cy}" font-size="${size}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${str}</text>`;
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="440" viewBox="0 0 1120 440" font-family="DejaVu Sans,Arial,sans-serif">',
    '<title>Gale Crater | Simulated field routes</title>',
    '<desc>Outbound paths from Bradbury Landing to Yellowknife Bay over USGS elevation contours. The table includes the return leg and a science stop.</desc>',
    `<rect width="1120" height="440" fill="${ink}"/>`,
    '<defs><linearGradient id="mars" x1="0" y1="0" x2="1" y2="0.6"><stop stop-color="#9b503e"/><stop offset=".55" stop-color="#562f30"/><stop offset="1" stop-color="#291f2b"/></linearGradient></defs>',
    '<rect width="660" height="440" fill="url(#mars)"/>',
  ];
  for (const [level, d] of contours) {
    svg.push(`<path fill="none" stroke="#ffb583" stroke-opacity="${level % 5 ? 0.26 : 0.52}" stroke-width="${level % 5 ? 1 : 1.6}" d="${d}"/>`);
  }
  const paths = trips.map(({route}) => route.out.path.map(c => `${x(c.col)},${y(c.row)}`).join(' '));
  for (const width of [9, 4.5]) {
    for (const i of [2, 1, 0]) {
      svg.push(`<polyline fill="none" points="${paths[i]}" stroke="${width === 9 ? ink : colors[i]}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  for (const [i, col] of [51, 44, 65].entries()) {
    const p = trips[i].route.out.path.find(cell => cell.col === col);
    if (!p) throw new Error('Move a route marker to the new path');
    svg.push(`<circle cx="${x(col)}" cy="${y(p.row)}" r="16" fill="${colors[i]}" stroke="${ink}" stroke-width="3"/>`,
      label(x(col), y(p.row) + 6, trips[i].route.code, 17, ink, 'middle', 700));
  }
  for (const [cell, name, offset] of [[start, 'Bradbury', -39], [end, 'Yellowknife', -39]]) {
    const cx = x(cell.col), cy = y(cell.row);
    svg.push(`<circle cx="${cx}" cy="${cy}" r="9" stroke="${ink}" stroke-width="4" fill="white"/>`,
      `<rect x="${cx - 72}" y="${cy + offset - 21}" width="144" height="32" rx="5" fill="${ink}"/>`,
      label(cx, cy + offset + 2, name, 19, white, 'middle', 600));
  }
  svg.push(label(25, 37, 'OUTBOUND PATHS', 16, white, 'start', 700),
    '<path d="M25 404v7h100v-7" fill="none" stroke="white" stroke-width="3"/>',
    label(75, 396, '100 m', 16, white, 'middle'), label(636, 413, 'USGS Gale DEM  /  10 m grid', 15, white, 'end'),
    label(698, 55, 'MARS SPACE VISION', 17, colors[0], 'start', 700),
    label(696, 111, 'Gale Crater', 44, white, 'start', 700),
    label(698, 150, `Round trips with ${STOP_MINUTES} min of fieldwork`, 19, muted),
    label(698, 211, 'ROUTE', 15, muted), label(960, 211, 'DISTANCE', 15, muted, 'end'),
    label(1084, 211, 'TIME', 15, muted, 'end'));
  trips.forEach(({route, distanceM, reserve}, i) => {
    const cy = 256 + 53 * i;
    svg.push(`<path d="M698 ${cy - 33}H1084" stroke="#354552"/>`,
      label(699, cy, route.code, 21, colors[i], 'start', 700), label(735, cy, labels[i], 20),
      label(960, cy, `${Math.round(distanceM)} m`, 20, white, 'end'),
      label(1084, cy, `${Math.round(reserve.missionMinutes)} min`, 20, white, 'end'));
  });
  svg.push(label(698, 411, 'Balanced routing  /  Training simulation', 16, muted), '</svg>');
  return svg.join('\n') + '\n';
}

const grid = JSON.parse(readFileSync(new URL('../public/gale/terrain.json', import.meta.url), 'utf8'));
const output = new URL('../docs/gale-routes.svg', import.meta.url);
const svg = render(grid);
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== svg) {
    throw new Error('Outdated route figure. Run node scripts/render-routes.mjs');
  }
} else {
  writeFileSync(output, svg);
}
