import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

const subscribe = (fn) => {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
};

const read = (key) => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};

const write = (key, value) => {
  try {
    if (!value) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked */
  }
  emit();
};

const parseIds = (raw) => {
  try {
    const value = JSON.parse(raw || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const getToken = () => read('token');
const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Track whether we've synced the wishlist from MongoDB for the current token
let syncedForToken = null;

export function useSavedLocation() {
  const location = useSyncExternalStore(subscribe, () => read('location'), () => '');
  const setLocation = useCallback((value) => write('location', value.trim()), []);
  return [location, setLocation];
}

export function useWishlist() {
  const raw = useSyncExternalStore(subscribe, () => read('wishlist'), () => '');
  const ids = useMemo(() => parseIds(raw), [raw]);

  // Hydrate wishlist IDs from MongoDB once per login session
  useEffect(() => {
    const token = getToken();
    if (!token) {
      syncedForToken = null;
      return;
    }
    if (syncedForToken === token) return;
    syncedForToken = token;

    axios
      .get(`${API_URL}/wishlist`, { headers: authHeaders() })
      .then((res) => {
        const serverIds = Array.isArray(res.data?.ids) ? res.data.ids : [];
        write('wishlist', serverIds.length ? JSON.stringify(serverIds) : '');
      })
      .catch(() => {
        syncedForToken = null;
      });
  }, []);

  const has = useCallback((id) => ids.includes(id), [ids]);

  const toggle = useCallback((id) => {
    const prev = parseIds(read('wishlist'));
    const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    // Optimistic UI update
    write('wishlist', next.length ? JSON.stringify(next) : '');

    if (!getToken()) return;

    axios
      .post(`${API_URL}/wishlist/${id}`, {}, { headers: authHeaders() })
      .then((res) => {
        if (Array.isArray(res.data?.ids)) {
          write('wishlist', res.data.ids.length ? JSON.stringify(res.data.ids) : '');
        }
      })
      .catch(() => {
        // Roll back if the server request failed
        write('wishlist', prev.length ? JSON.stringify(prev) : '');
      });
  }, []);

  const clear = useCallback(async () => {
    const prev = parseIds(read('wishlist'));
    write('wishlist', '');

    if (!getToken()) return;

    try {
      await axios.delete(`${API_URL}/wishlist`, { headers: authHeaders() });
    } catch {
      write('wishlist', prev.length ? JSON.stringify(prev) : '');
    }
  }, []);

  return { ids, count: ids.length, has, toggle, clear };
}