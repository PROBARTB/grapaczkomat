// timerStore.js
let currentTime = 0;
const listeners = new Set();

export function setTime(newTime) {
  currentTime = newTime;
  listeners.forEach(l => l());
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  return currentTime;
}
