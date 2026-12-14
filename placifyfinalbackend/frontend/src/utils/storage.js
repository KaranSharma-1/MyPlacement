// Safe readers for localStorage. Saved data can be missing, corrupted (hand-edited, half-written),
// or from an older version of the app. A plain JSON.parse would throw and the whole app would
// render a blank page, so every read goes through these two helpers instead.

// Returns the saved value, or `fallback` if nothing is saved / it can't be read.
export function loadJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

// For saved objects: returns `defaults` filled in with whatever valid saved fields exist.
// Anything that isn't a plain object (a string, an array, null...) is ignored.
export function loadObject(key, defaults) {
  const saved = loadJSON(key, null);
  const isPlainObject = saved !== null && typeof saved === 'object' && !Array.isArray(saved);
  return isPlainObject ? { ...defaults, ...saved } : defaults;
}