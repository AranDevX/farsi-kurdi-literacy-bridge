const IDB_NAME = 'YarWizardAudioDB_v1';
const IDB_STORE = 'mp3s';
const LS_KEY = 'yarWizardMp3LS';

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

export async function loadAllSavedAudio(): Promise<Record<string, string>> {
  const merged: Record<string, string> = { ...(window.EMBEDDED_AUDIO || {}) };

  try {
    const ls = JSON.parse(localStorage.getItem(LS_KEY) || '{}') as Record<string, string>;
    Object.keys(ls).forEach((k) => {
      if (!merged[k]) merged[k] = ls[k];
    });
  } catch {
    // ignore storage errors
  }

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
        if (!merged[key] && typeof vReq.result[i] === 'string') {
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

  try {
    const ls = JSON.parse(localStorage.getItem(LS_KEY) || '{}') as Record<string, string>;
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

  try {
    const ls = JSON.parse(localStorage.getItem(LS_KEY) || '{}') as Record<string, string>;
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
    // ignore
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
