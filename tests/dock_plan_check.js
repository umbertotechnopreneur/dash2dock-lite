// node --test tests/dock_plan_check.js
import { deepEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { planDocks } from '../dockPlan.js';

const monitors = [{ index: 0, x: 0, y: 0 }, { index: 1, x: 1200, y: 0 }];

test('ignores duplicate and disconnected screens in a custom configuration', () => {
  const first = { monitor: { x: 0, y: 0 }, position: 'left' };
  const second = { monitor: { x: 1200, y: 0 }, position: 'bottom' };
  const stale = { monitor: { x: 2400, y: 0 } };
  const duplicate = { ...first, position: 'right' };
  deepEqual(planDocks(monitors, [first, stale, duplicate, null, second], false, 0), [
    { monitorIndex: 0, config: first },
    { monitorIndex: 1, config: second },
  ]);
});

test('falls back to the selected monitor or all monitors if the config no longer matches', () => {
  const stale = [{ monitor: { x: 2400, y: 0 } }];
  deepEqual(planDocks(monitors, stale, false, 1), [{ monitorIndex: 1, config: null }]);
  deepEqual(planDocks(monitors, { invalid: true }, true, 0), [
    { monitorIndex: 0, config: null },
    { monitorIndex: 1, config: null },
  ]);
  deepEqual(planDocks([], stale, true, 0), []);
});
