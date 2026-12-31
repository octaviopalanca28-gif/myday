export interface CustomRingtoneMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

interface StoredRingtone extends CustomRingtoneMeta {
  blob: Blob;
}

const DB_NAME = 'myday_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'ringtones';
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB limit

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('O navegador não suporta armazenamento local de áudio.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Erro ao abrir armazenamento de músicas.'));
  });
}

export async function listCustomRingtones(): Promise<CustomRingtoneMeta[]> {
  try {
    const db = await openAudioDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredRingtone[]) || [];
        resolve(
          items
            .map(({ id, name, mimeType, size, createdAt }) => ({ id, name, mimeType, size, createdAt }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomRingtone(file: File): Promise<CustomRingtoneMeta> {
  const isAudio = file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac|webm|flac)$/i.test(file.name);
  if (!isAudio) {
    throw new Error('Seleciona um ficheiro de áudio válido (MP3, M4A, WAV ou OGG).');
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error('O ficheiro de áudio é muito grande (máximo 25 MB).');
  }
  const cleanName = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 60) || 'Música personalizada';
  const id = `custom:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const record: StoredRingtone = {
    id,
    name: cleanName,
    mimeType: file.type || 'audio/mpeg',
    size: file.size,
    blob: file,
    createdAt: new Date().toISOString(),
  };

  const db = await openAudioDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Não foi possível guardar a música.'));
  });

  return {
    id: record.id,
    name: record.name,
    mimeType: record.mimeType,
    size: record.size,
    createdAt: record.createdAt,
  };
}

export async function getCustomRingtoneBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const res = req.result as StoredRingtone | undefined;
        resolve(res?.blob || null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomRingtone(id: string): Promise<void> {
  const db = await openAudioDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function formatAudioSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
