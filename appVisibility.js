export function showUnpinnedApp(app, { favoritesOnly, isolateMonitors, monitorIndex }) {
  if (favoritesOnly) return false;
  if (!isolateMonitors) return true;
  return app?.get_windows().some(window =>
    !window.is_skip_taskbar() && window.get_monitor() === monitorIndex
  ) ?? false;
}
