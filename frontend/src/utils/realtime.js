/**
 * Utility to notify all open windows/tabs of real-time store changes.
 * Dispatches a local window CustomEvent and broadcasts over BroadcastChannel.
 */
export function notifyRealtimeUpdate(type = 'store-settings-updated') {
  try {
    window.dispatchEvent(new CustomEvent(type));
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('mahesh_organics_realtime');
      bc.postMessage(type);
      bc.close();
    }
  } catch (e) {
    console.error('Realtime notification error:', e);
  }
}
