import { useCallback, useEffect, useRef, useState } from "react";

const DB_NAME = "vehicle-report";
const STORE = "kv";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** เก็บข้อมูลก้อนใหญ่ (เช่นรายการเติมน้ำมันหลักหมื่นแถว) ใน IndexedDB — ไม่ติดโควตาแบบ localStorage */
export function useIdbState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    idbGet<T>(key)
      .then((saved) => {
        if (!cancelled && saved !== undefined) setValue(saved);
      })
      .catch(() => undefined)
      .finally(() => {
        loaded.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!loaded.current) return;
    void idbSet(key, value).catch(() => undefined);
  }, [key, value]);

  const reset = useCallback(() => setValue(fallback), [fallback]);
  return [value, setValue, reset] as const;
}
