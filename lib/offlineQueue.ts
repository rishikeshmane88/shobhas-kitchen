// Offline IndexedDB POST queue for Shobha's Kitchen PWA (Phase 0 stub).
// Safe to import in SSR/Node environments where indexedDB is unavailable.

const DB_NAME = "shobhas-kitchen-offline";
const DB_VERSION = 1;
const STORE_NAME = "post-queue";

export interface QueuedRequest {
  id: string;
  url: string;
  method: "POST";
  body: unknown;
  headers?: Record<string, string>;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export type EnqueueRequestInput = {
  url: string;
  body: unknown;
  headers?: Record<string, string>;
};

export function isIndexedDBAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open offline queue DB."));
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openQueueDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        const req = executor(store);

        req.onsuccess = () => resolve(req.result);
        req.onerror = () =>
          reject(req.error ?? new Error("IndexedDB request failed."));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("IndexedDB transaction failed."));
        };
      }),
  );
}

export async function enqueueRequest(
  input: EnqueueRequestInput,
): Promise<QueuedRequest> {
  const item: QueuedRequest = {
    id: crypto.randomUUID(),
    url: input.url,
    method: "POST",
    body: input.body,
    headers: input.headers,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };

  if (!isIndexedDBAvailable()) {
    return item;
  }

  await runTransaction("readwrite", (store) => store.put(item));
  return item;
}

export async function listQueued(): Promise<QueuedRequest[]> {
  if (!isIndexedDBAvailable()) {
    return [];
  }
  const items = await runTransaction<QueuedRequest[]>("readonly", (store) =>
    store.getAll(),
  );
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function removeQueued(id: string): Promise<void> {
  if (!isIndexedDBAvailable()) {
    return;
  }
  await runTransaction("readwrite", (store) => store.delete(id));
}

async function updateQueued(item: QueuedRequest): Promise<void> {
  if (!isIndexedDBAvailable()) {
    return;
  }
  await runTransaction("readwrite", (store) => store.put(item));
}

export async function flushQueue(
  fetcher: typeof fetch = fetch,
): Promise<{ sent: number; failed: number }> {
  if (!isIndexedDBAvailable()) {
    return { sent: 0, failed: 0 };
  }

  const items = await listQueued();
  let sent = 0;
  let failed = 0;

  for (const item of items) {
    try {
      const response = await fetcher(item.url, {
        method: item.method,
        headers: {
          "Content-Type": "application/json",
          ...item.headers,
        },
        body: JSON.stringify(item.body),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      await removeQueued(item.id);
      sent += 1;
    } catch (error) {
      failed += 1;
      await updateQueued({
        ...item,
        attempts: item.attempts + 1,
        lastError: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return { sent, failed };
}

export async function postWithOfflineFallback(
  url: string,
  body: unknown,
  headers?: Record<string, string>,
): Promise<{ queued: boolean; response?: Response; item?: QueuedRequest }> {
  const isOffline =
    typeof navigator !== "undefined" && navigator.onLine === false;

  if (isOffline) {
    const item = await enqueueRequest({ url, body, headers });
    return { queued: true, item };
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(body),
    });
    return { queued: false, response };
  } catch {
    const item = await enqueueRequest({ url, body, headers });
    return { queued: true, item };
  }
}
