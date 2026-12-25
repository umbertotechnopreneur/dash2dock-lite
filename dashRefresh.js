import GLib from 'gi://GLib';

// GNOME 50's shared deferred queue can stop processing work if a callback
// throws. Keep the proxy Dash's redisplay out of that queue.
export function installDashRefresh(dash, refresh) {
  let sourceId = 0;
  let destroyed = false;
  const reasons = new Set();

  function queue(reason) {
    if (destroyed) return;
    reasons.add(reason);
    if (sourceId) return;

    sourceId = GLib.idle_add_once(GLib.PRIORITY_DEFAULT_IDLE, () => {
      sourceId = 0;
      const pending = [...reasons];
      reasons.clear();
      refresh(pending);
    });
    GLib.Source.set_name_by_id(sourceId, '[dash2dock] refresh app icons');
  }

  dash._queueRedisplay = () => queue('shell');
  dash.connect('destroy', () => {
    destroyed = true;
    if (sourceId) GLib.source_remove(sourceId);
    sourceId = 0;
    reasons.clear();
  });

  queue('initial');
  return queue;
}
