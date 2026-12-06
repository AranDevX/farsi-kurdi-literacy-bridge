import { AUDIO_MANIFEST } from '../data/audioManifest';

const IDB_NAME = 'YarWizardAudioDB_v1';
const IDB_STORE = 'mp3s';
const LS_KEY = 'yarWizardMp3LS';
const DELETED_KEY = 'yarWizardDeletedAudio';

function openIDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readDeletedKeys(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(DELETED_KEY) || '[]') as unknown;
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

function writeDeletedKeys(keys: Set<string>): void {
  try {
    localStorage.setItem(DELETED_KEY, JSON.stringify([...keys]));
  } catch {
    // ignore storage errors
  }
}

function readLocalStorageClips(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

/** Bundled clips are served as normal files, so the browser can stream/cache them. */
function bundledClips(): Record<string, string> {
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  const out: Record<string, string> = {};
  Object.entries(AUDIO_MANIFEST).forEach(([key, relativePath]) => {
    out[key] = relativePath.startsWith('data:') ? relativePath : `${prefix}${relativePath}`;
  });
  return out;
}

export async function loadAllSavedAudio(): Promise<Record<string, string>> {
  const deleted = readDeletedKeys();
  const merged: Record<string, string> = {};

  // 1) Every clip that ships with the site (pre-generated, no API key needed).
  Object.entries(bundledClips()).forEach(([key, value]) => {
    if (!deleted.has(key)) merged[key] = value;
  });

  // 2) Teacher recordings/uploads saved in this browser override the bundled clip.
  Object.entries(readLocalStorageClips()).forEach(([key, value]) => {
    if (!deleted.has(key)) merged[key] = value;
  });

  // 3) IndexedDB holds larger uploads that did not fit in localStorage.
  try {
    const db = await openIDB();
    if (db) {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const st = tx.objectStore(IDB_STORE);
      const kReq = st.getAllKeys();
      const vReq = st.getAll();
      await new Promise<void>((resolve) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      (kReq.result || []).forEach((k, i) => {
        const key = String(k);
        if (!deleted.has(key) && typeof vReq.result[i] === 'string') {
          merged[key] = vReq.result[i] as string;
        }
      });
    }
  } catch {
    // ignore IDB errors
  }

  window.EMBEDDED_AUDIO = merged;
  return merged;
}

export async function persistAudioClip(key: string, dataUrl: string): Promise<void> {
  if (!window.EMBEDDED_AUDIO) window.EMBEDDED_AUDIO = {};
  window.EMBEDDED_AUDIO[key] = dataUrl;

  const deleted = readDeletedKeys();
  if (deleted.delete(key)) writeDeletedKeys(deleted);

  try {
    const ls = readLocalStorageClips();
    ls[key] = dataUrl;
    localStorage.setItem(LS_KEY, JSON.stringify(ls));
  } catch {
    // Fallback to IndexedDB when localStorage 5MB quota is exceeded
  }

  try {
    const db = await openIDB();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(dataUrl, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // ignore IDB errors
  }
}

export async function removeAudioClip(key: string): Promise<void> {
  if (window.EMBEDDED_AUDIO) {
    delete window.EMBEDDED_AUDIO[key];
  }

  const deleted = readDeletedKeys();
  deleted.add(key);
  writeDeletedKeys(deleted);

  try {
    const ls = readLocalStorageClips();
    delete ls[key];
    localStorage.setItem(LS_KEY, JSON.stringify(ls));
  } catch {
    // ignore
  }

  try {
    const db = await openIDB();
    if (db) {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // ignore IDB errors
  }
}

export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
