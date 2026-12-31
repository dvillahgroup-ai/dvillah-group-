const state = {
  user: null,
  profile: null,
  isAdmin: false,
  ready: false,
  online: navigator.onLine
};
const listeners = new Set();

export const getState = () => state;
export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach((fn) => fn(state));
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

window.addEventListener('online', () => setState({ online: true }));
window.addEventListener('offline', () => setState({ online: false }));
