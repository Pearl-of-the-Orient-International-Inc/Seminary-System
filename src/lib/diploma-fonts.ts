import type { DiplomaCustomFont } from "@/app/(protected)/portal/certifications-records/_components/diploma-layout.types";

const DATABASE_NAME = "potsc-diploma-fonts";
const STORE_NAME = "fonts";

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getDiplomaFonts(): Promise<DiplomaCustomFont[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .getAll();
    request.onsuccess = () => {
      database.close();
      resolve(request.result as DiplomaCustomFont[]);
    };
    request.onerror = () => {
      database.close();
      reject(request.error);
    };
  });
}

export async function saveDiplomaFonts(fonts: DiplomaCustomFont[]) {
  const database = await openDatabase();
  await Promise.all(
    fonts.map(
      (font) =>
        new Promise<void>((resolve, reject) => {
          const request = database
            .transaction(STORE_NAME, "readwrite")
            .objectStore(STORE_NAME)
            .put(font);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        }),
    ),
  );
  database.close();
}

export async function removeDiplomaFont(id: string) {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, "readwrite")
      .objectStore(STORE_NAME)
      .delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  database.close();
}
