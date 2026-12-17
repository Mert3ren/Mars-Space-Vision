import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cellAt, localPoint, slopeGrid, DEFAULT_ROUTING, DEFAULT_RESERVE_SETTINGS, STOP_MINUTES } from '../src/mission.ts';
import { missionRoutes, compareRoutes } from '../src/galeRoutes.ts';

const grid = JSON.parse(readFileSync(new URL('../public/gale/terrain.json', import.meta.url), 'utf8'));

test('Gale demo uses terrain-adjusted time and rejects every route after a 40-minute delay', () => {
  const [base, science] = ['base', 'science'].map(key =>
    cellAt(grid, localPoint(grid, grid.positions[key])));
  const routes = missionRoutes(grid, slopeGrid(grid), base, science, DEFAULT_ROUTING);
  const compare = delay => compareRoutes(routes.options, STOP_MINUTES, delay,
    DEFAULT_RESERVE_SETTINGS, DEFAULT_ROUTING.priority);
  const normal = compare(0);
  const delayed = compare(40);

  assert.deepEqual(normal.options.map(({route, distanceM, reserve}) =>
    [route.code, Math.round(distanceM), Math.round(reserve.missionMinutes)]),
    [['A', 934, 46], ['B', 1156, 54], ['C', 1354, 60]]);
  assert.equal(normal.recommended.route.code, 'A');
  assert.equal(delayed.recommended, undefined);
  const before = normal.recommended.reserve;
  const after = delayed.options.find(option => option.route.code === 'A').reserve;
  assert.equal(Math.round(before.margin), 24);
  assert.equal(Math.round(after.margin), -16);
  assert.equal(after.limiting.name, 'Battery');
  assert.ok(after.limiting.remaining < DEFAULT_RESERVE_SETTINGS.minimum);
  assert.equal(after.maxFieldworkMinutes, null);
});
