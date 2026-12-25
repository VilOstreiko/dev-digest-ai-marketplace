import { useCallback, useEffect, useState } from 'react';

export type Resource<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; retry: () => void };

const cache = new Map<string, Promise<unknown>>();

function load(path: string, format: 'json' | 'text'): Promise<unknown> {
  const cached = cache.get(path);
  if (cached) return cached;
  const request = fetch(import.meta.env.BASE_URL + path).then((response) => {
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response[format]();
  });
  cache.set(path, request);
  request.catch(() => cache.delete(path));
  return request;
}

export function useResource<T>(path: string | undefined, format: 'json' | 'text' = 'json'): Resource<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ path?: string; data?: T; failed?: boolean }>({});
  const retry = useCallback(() => {
    setState({});
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!path) return;
    let active = true;
    load(path, format).then(
      (data) => active && setState({ path, data: data as T }),
      () => active && setState({ path, failed: true }),
    );
    return () => {
      active = false;
    };
  }, [path, format, attempt]);

  if (state.path !== path || state.path === undefined) return { status: 'loading' };
  return state.failed ? { status: 'error', retry } : { status: 'ready', data: state.data as T };
}

export const useJson = <T>(path: string | undefined) => useResource<T>(path, 'json');
export const useText = (path: string | undefined) => useResource<string>(path, 'text');
