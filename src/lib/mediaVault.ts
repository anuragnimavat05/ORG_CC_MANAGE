export type VaultAssetKind = 'gameplay' | 'music' | 'logo';

export interface VaultMediaItem {
  id: string;
  kind: VaultAssetKind;
  name: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  createdAt: string;
}

export interface VaultVoiceoverItem {
  scriptId: string;
  audioDataUrl: string;
  updatedAt: string;
}

const DB_NAME = 'r9ve_media_vault_v1';
const DB_VERSION = 1;
const ASSETS_STORE = 'studio_assets';
const VOICEOVERS_STORE = 'script_voiceovers';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ASSETS_STORE)) {
        const store = db.createObjectStore(ASSETS_STORE, { keyPath: 'id' });
        store.createIndex('kind', 'kind', { unique: false });
      }
      if (!db.objectStoreNames.contains(VOICEOVERS_STORE)) {
        db.createObjectStore(VOICEOVERS_STORE, { keyPath: 'scriptId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Failed to open R9VE IndexedDB Media Vault.'));
  });
}

export async function listVaultAssets(): Promise<VaultMediaItem[]> {
  try {
    const db = await openVaultDb();
    return await new Promise<VaultMediaItem[]>((resolve, reject) => {
      const tx = db.transaction(ASSETS_STORE, 'readonly');
      const store = tx.objectStore(ASSETS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as VaultMediaItem[]) || [];
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveVaultAsset(params: {
  kind: VaultAssetKind;
  file: File;
  fixedId?: string;
}): Promise<VaultMediaItem> {
  const db = await openVaultDb();
  const id =
    params.fixedId ||
    (params.kind === 'music'
      ? 'r9ve_bgm_primary'
      : params.kind === 'logo'
      ? 'r9ve_logo_primary'
      : `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

  const item: VaultMediaItem = {
    id,
    kind: params.kind,
    name: params.file.name,
    mimeType: params.file.type || 'application/octet-stream',
    sizeBytes: params.file.size,
    blob: params.file,
    createdAt: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readwrite');
    const store = tx.objectStore(ASSETS_STORE);
    const req = store.put(item);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  return item;
}

export async function deleteVaultAsset(id: string): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readwrite');
    const store = tx.objectStore(ASSETS_STORE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function saveVoiceoverToVault(
  scriptId: string,
  audioDataUrl: string
): Promise<void> {
  try {
    const db = await openVaultDb();
    const record: VaultVoiceoverItem = {
      scriptId,
      audioDataUrl,
      updatedAt: new Date().toISOString(),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VOICEOVERS_STORE, 'readwrite');
      const store = tx.objectStore(VOICEOVERS_STORE);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Non-fatal if IndexedDB is unavailable
  }
}

export async function loadAllVoiceoversFromVault(): Promise<Record<string, string>> {
  try {
    const db = await openVaultDb();
    return await new Promise<Record<string, string>>((resolve, reject) => {
      const tx = db.transaction(VOICEOVERS_STORE, 'readonly');
      const store = tx.objectStore(VOICEOVERS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as VaultVoiceoverItem[]) || [];
        const map: Record<string, string> = {};
        for (const item of list) {
          map[item.scriptId] = item.audioDataUrl;
        }
        resolve(map);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
