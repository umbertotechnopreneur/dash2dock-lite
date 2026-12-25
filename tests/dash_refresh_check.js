// gjs -m tests/dash_refresh_check.js
import GLib from 'gi://GLib';
import { installDashRefresh } from '../dashRefresh.js';

class TestDash {
  connect(signal, callback) {
    if (signal !== 'destroy') throw new Error(`Unexpected signal: ${signal}`);
    this.destroy = callback;
  }
}

function assertEqual(actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function drainIdleCallbacks() {
  const context = GLib.MainContext.default();
  while (context.pending()) context.iteration(false);
}

const first = new TestDash();
const second = new TestDash();
const firstUpdates = [];
const secondUpdates = [];
const queueFirst = installDashRefresh(first, (reasons) => firstUpdates.push(reasons));
installDashRefresh(second, (reasons) => secondUpdates.push(reasons));

queueFirst('favorites');
queueFirst('favorites');
first._queueRedisplay();
second.destroy();
drainIdleCallbacks();
assertEqual(firstUpdates, [['initial', 'favorites', 'shell']]);
assertEqual(secondUpdates, []);

queueFirst('running-apps');
second._queueRedisplay();
drainIdleCallbacks();
assertEqual(firstUpdates, [['initial', 'favorites', 'shell'], ['running-apps']]);
assertEqual(secondUpdates, []);
first.destroy();
print('Dash refresh: initial refresh, coalescing, independent docks and destruction passed');
