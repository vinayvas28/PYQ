import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

/** Fetch with loading/error state; `reload` re-runs it. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(!!path);
  const load = useCallback(() => {
    if (!path) return;
    setLoading(true); setError(undefined);
    api.get<T>(path).then(setData, e => setError(e.message)).finally(() => setLoading(false));
  }, [path]);
  useEffect(load, [load]);
  return { data, error, loading, reload: load };
}
