import { useSyncExternalStore } from 'react';

const VISIBLE_MS = 2000;
const listeners = new Set<() => void>();
let message = '';
let timer: number | undefined;

function publish(next: string) {
  message = next;
  listeners.forEach((listener) => listener());
}

export function showToast(text: string) {
  window.clearTimeout(timer);
  publish(text);
  timer = window.setTimeout(() => publish(''), VISIBLE_MS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useToast = () => useSyncExternalStore(subscribe, () => message);
