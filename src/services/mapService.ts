import { collection, onSnapshot } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "../lib/firebase";
import { isExternalMapImage, isStoredMapImage, maxBatch, validEntry, type MapEntry } from "../utils/mapEntry";
import { portraitSrc, refreshPortraitSession } from "./aparicoesService";

export function mapPictureSrc(image: string) {
  return isExternalMapImage(image) ? image : portraitSrc(image);
}

export function watchMap(user: User, receive: (entries: MapEntry[]) => void, fail: () => void) {
  let active = true;
  let stop: (() => void) | undefined;
  let refreshed = Date.now();
  function refresh() {
    if (document.hidden || Date.now() - refreshed < 20 * 60000) return;
    refreshPortraitSession(user).then(() => { refreshed = Date.now(); }).catch(() => {});
  }
  const timer = window.setInterval(refresh, 60000);
  document.addEventListener("visibilitychange", refresh);
  refreshPortraitSession(user).then(() => {
    if (!active) return;
    stop = onSnapshot(collection(db, "mapEntries"), snapshot => {
      const entries: MapEntry[] = [];
      for (const record of snapshot.docs) {
        const { payload, revision } = record.data();
        try {
          const entry: MapEntry = { ...JSON.parse(payload), revision, id: record.id };
          if (validEntry(entry) && entry.images.every(isStoredMapImage)) entries.push(entry);
        } catch { /* Ignore a malformed manual record without hiding the rest. */ }
      }
      receive(entries);
    }, fail);
  }).catch(() => { if (active) fail(); });
  return () => {
    active = false;
    stop?.();
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}

export async function changeMap(user: User, entry: MapEntry, images?: (Blob | string)[]) {
  const headers = new Headers({ Authorization: "Bearer " + await user.getIdToken() });
  let body: FormData | undefined;
  if (images) {
    const form = new FormData();
    let size = 0;
    const keys = images.map((image, index) => {
      if (typeof image === "string") return image;
      size += image.size;
      const key = "new-" + index;
      form.append(key, image, key);
      return key;
    });
    if (size > maxBatch) throw Error("Envie até 16 MB de cada vez. Salve e adicione as demais fotos depois.");
    form.set("entry", JSON.stringify({ ...entry, images: keys }));
    body = form;
  } else {
    headers.set("X-Revision", String(entry.revision));
  }
  const response = await fetch("/api/aparicoes/mapa/" + entry.id, {
    headers, method: images ? "PUT" : "DELETE", body,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw Error(result?.error || "Não foi possível salvar as alterações do mapa.");
}
