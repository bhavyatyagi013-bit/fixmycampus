import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api/client';

export default function useApi(url, params) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(params || {});

  const reload = useCallback(async (silent = false) => {
    if (!url) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      setData(res.data);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }, [url, key]);

  useEffect(() => { reload(); }, [reload]);

  return { data, setData, loading, error, reload };
}
