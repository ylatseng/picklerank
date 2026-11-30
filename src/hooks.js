import { useState, useEffect, useRef, useCallback } from 'react';

// ── usePersistentFormState ────────────────────────────────────────────────────
// React hook that mirrors useState() but persists the value to sessionStorage
// under the given key. Survives accidental tab-aways and component unmounts
// within the same browser tab (sessionStorage clears when the tab is closed).
//
// USAGE:
//   const [title, setTitle, clearTitle] = usePersistentFormState("event:title", "");
//   ...
//   onSubmit: do work, then clearTitle() to reset the field for next entry.
//
// The third return value is a cleaner that resets state to initialValue and
// removes the sessionStorage entry — call it after successful form submission.
//
// Lives in its own file (not Shared.jsx) because Vite Fast Refresh requires
// files to export EITHER hooks OR components, not both mixed together.
export function usePersistentFormState(key, initialValue) {
  const initRef = useRef(initialValue);
  useEffect(() => {
    initRef.current = initialValue;
  });

  // Track whether this field has been loaded from sessionStorage or explicitly
  // modified — avoids writing untouched defaults on mount and stops clear()
  // from immediately re-persisting initialValue on the next render.
  const [entry, setEntry] = useState(() => {
    try {
      const stored = sessionStorage.getItem(key);
      if (stored !== null) {
        return { value: JSON.parse(stored), dirty: true };
      }
    } catch {
      /* fall through to initialValue */
    }
    return {
      value: typeof initialValue === "function" ? initialValue() : initialValue,
      dirty: false,
    };
  });

  const setPersistedValue = useCallback((updater) => {
    setEntry((prev) => ({
      value: typeof updater === "function" ? updater(prev.value) : updater,
      dirty: true,
    }));
  }, []);

  // Persist on every change while dirty
  useEffect(() => {
    if (!entry.dirty) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(entry.value));
    } catch {
      /* sessionStorage may be unavailable in some contexts */
    }
  }, [key, entry.value, entry.dirty]);

  const clear = useCallback(() => {
    const raw = initRef.current;
    const next = typeof raw === "function" ? raw() : raw;
    setEntry({ value: next, dirty: false });
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }, [key]);

  return [entry.value, setPersistedValue, clear];
}
