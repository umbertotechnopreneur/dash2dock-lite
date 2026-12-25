// Match configured positions to connected monitors and never plan two docks
// for the same monitor. A stale configuration falls back to the preferences.
export function planDocks(monitors, configuredDocks, showOnAll, preferredIndex) {
  if (!monitors.length) return [];

  const configured = new Map();
  if (Array.isArray(configuredDocks)) {
    for (const config of configuredDocks) {
      const position = config?.monitor;
      if (!position) continue;
      const monitor = monitors.find(m => m.x === position.x && m.y === position.y);
      if (monitor && !configured.has(monitor.index)) {
        configured.set(monitor.index, { monitorIndex: monitor.index, config });
      }
    }
  }
  if (configured.size) return [...configured.values()];

  const preferred = monitors.find(m => m.index === preferredIndex) ?? monitors[0];
  return (showOnAll ? monitors : [preferred]).map(({ index }) => ({
    monitorIndex: index,
    config: null,
  }));
}
