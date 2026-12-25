import { useSyncExternalStore } from 'react';
import { readStorage, writeStorage } from './storage';

const KEY = 'bundle';
const listeners = new Set<() => void>();
let selection = parse(readStorage(KEY));

function parse(value: string | null): string[] {
  try {
    const names: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(names) ? names.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

function update(next: string[]) {
  selection = next;
  listeners.forEach((listener) => listener());
}

window.addEventListener('storage', (event) => {
  if (event.key === KEY) update(parse(event.newValue));
});

export function replaceBundle(names: string[]) {
  update([...new Set(names)]);
  writeStorage(KEY, JSON.stringify(selection));
}

export function toggleInBundle(name: string) {
  replaceBundle(
    selection.includes(name) ? selection.filter((item) => item !== name) : [...selection, name],
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useBundle = () => useSyncExternalStore(subscribe, () => selection);
