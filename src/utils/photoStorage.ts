/**
 * photoStorage.ts
 * High-capacity, robust client-side storage for animal photos using IndexedDB.
 * Bypasses localStorage 5MB quota restrictions and ensures uploaded images
 * persist reliably across browser sessions, reloads, and offline periods.
 */

const DB_NAME = "dairy_farm_media_store";
const DB_VERSION = 1;
const STORE_NAME = "animal_photos";

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !window.indexedDB) {
    return Promise.reject(new Error("IndexedDB is not available"));
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "id" });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          console.warn("IndexedDB open failed, fallback mode enabled:", request.error);
          reject(request.error);
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  return dbPromise;
}

/**
 * Save an animal's photo data URL to IndexedDB.
 */
export async function saveAnimalPhoto(animalId: string, photoDataUrl: string): Promise<void> {
  if (!animalId || !photoDataUrl) return;
  const cleanId = animalId.trim().toLowerCase();

  try {
    const db = await getDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({
        id: cleanId,
        animalId: animalId.trim(),
        photo: photoDataUrl,
        updatedAt: new Date().toISOString()
      });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    // Fallback to memory or localStorage if available
    try {
      localStorage.setItem(`df_photo_${cleanId}`, photoDataUrl);
    } catch {}
  }
}

/**
 * Retrieve an animal's photo from IndexedDB.
 */
export async function getAnimalPhoto(animalId: string): Promise<string | null> {
  if (!animalId) return null;
  const cleanId = animalId.trim().toLowerCase();

  try {
    const db = await getDb();
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(cleanId);
      req.onsuccess = () => {
        if (req.result && req.result.photo) {
          resolve(req.result.photo);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    try {
      return localStorage.getItem(`df_photo_${cleanId}`);
    } catch {
      return null;
    }
  }
}

/**
 * Delete an animal's photo from IndexedDB.
 */
export async function removeAnimalPhoto(animalId: string): Promise<void> {
  if (!animalId) return;
  const cleanId = animalId.trim().toLowerCase();

  try {
    const db = await getDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(cleanId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {}

  try {
    localStorage.removeItem(`df_photo_${cleanId}`);
  } catch {}
}

/**
 * Load all stored animal photos from IndexedDB as a lookup map.
 */
export async function getAllStoredPhotos(): Promise<Record<string, string>> {
  const map: Record<string, string> = {};

  try {
    const db = await getDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = (e) => {
        const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          if (cursor.value && cursor.value.id && cursor.value.photo) {
            map[cursor.value.id] = cursor.value.photo;
            if (cursor.value.animalId) {
              map[cursor.value.animalId.toLowerCase()] = cursor.value.photo;
            }
          }
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => resolve();
    });
  } catch {
    // Fallback: search localStorage keys
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("df_photo_")) {
          const val = localStorage.getItem(key);
          if (val) {
            map[key.replace("df_photo_", "")] = val;
          }
        }
      }
    } catch {}
  }

  return map;
}
