import { isExternalMapImage, mapId, mapImage, maxBatch, validEntry } from "../utils/mapEntry.ts";
import { releaseUnusedBytes, removeTrackedPortrait, reservePortraitBytes } from "./aparicoesQuota.js";

export async function updateMap(request, bucket, id, { firestore, json, readForm, sniffImage, maxImage }) {
  const removing = request.method === "DELETE";
  const form = removing ? null : await readForm(request, maxBatch);
  const invalid = () => json({ error: "Revise os campos e as imagens do mapa." }, 400);
  const conflict = () => json({ error: "Este registro mudou. Reabra a edição para conferir a versão atual." }, 409);
  const unavailable = () => json({ error: "Não foi possível atualizar o mapa. Recarregue para conferir." }, 503);
  let entry;
  if (!removing) {
    try { entry = JSON.parse(form?.get("entry")); } catch { return invalid(); }
    if (!validEntry(entry)) return invalid();
  }
  const url = firestore + "/mapEntries/" + id;
  const headers = { Authorization: request.headers.get("Authorization"), "Content-Type": "application/json" };
  const send = (target, options) => fetch(target, { headers, redirect: "manual", signal: AbortSignal.timeout(12000), ...options });
  const response = await send(url);
  if (!response.ok && response.status !== 404) return unavailable();
  const saved = response.ok ? await response.json() : null;
  const revision = Number(saved?.fields.revision.integerValue ?? 0);
  const previous = saved ? JSON.parse(saved.fields.payload.stringValue) : null;
  if (removing && !saved) return json({ removed: true });
  if (revision !== (removing ? Number(request.headers.get("X-Revision")) : entry.revision)) return conflict();
  const condition = saved ? "currentDocument.updateTime=" + encodeURIComponent(saved.updateTime) : "currentDocument.exists=false";
  const oldKeys = (previous?.images || []).filter(key => mapImage.test(key) && key.startsWith("map-" + id + "-"));
  const cleanup = keys => Promise.all(keys.map(key => removeTrackedPortrait(bucket, key).catch(() => {})));
  if (removing) {
    const result = await send(url + "?" + condition, { method: "DELETE" });
    if (!result.ok) return [400,409].includes(result.status) ? conflict() : unavailable();
    await cleanup(oldKeys);
    return json({ removed: true });
  }
  if (previous && entry.kind !== previous.kind) return invalid();
  const moving = previous && entry.kind === "folder" && entry.folder && previous.folder !== entry.folder;
  if (entry.folder === id) return invalid();
  if (entry.folder && !moving) {
    const parent = await send(firestore + "/mapEntries/" + entry.folder);
    if (!parent.ok || JSON.parse((await parent.json()).fields.payload.stringValue).kind !== "folder") {
      return json({ error: "Selecione uma pasta disponível." }, 400);
    }
  }

  const files = [];
  const images = [];
  let bytes = 0;
  for (const key of entry.images) {
    if (oldKeys.includes(key) || isExternalMapImage(key)) {
      images.push(key);
      continue;
    }
    if (!key.startsWith("new-")) return invalid();
    const file = form.get(key);
    if (!(file instanceof Blob) || !file.size || file.size > maxImage) return invalid();
    const type = sniffImage(new Uint8Array(await file.slice(0, 32).arrayBuffer()));
    if (!type) return json({ error: "Use imagens JPG, PNG, WebP ou GIF." }, 415);
    const name = "map-" + id + "-" + crypto.randomUUID() + "." + type[0];
    images.push(name);
    files.push({ name, file, contentType: type[1] });
    bytes += file.size;
  }
  if (bytes > maxBatch) return invalid();
  const { kind, name, category, description, folder, fields, accent } = entry;
  const payload = JSON.stringify({ kind, name: name.trim(), category, description, folder, fields, accent,
    images, createdAt: previous?.createdAt ?? Date.now() });
  if (payload.length > 70000) return invalid();
  if (bytes && !await reservePortraitBytes(bucket, bytes)) {
    return json({ error: "Limite de 3 GB atingido. Tente comprimir as imagens." }, 413);
  }
  const written = [];
  let remaining = bytes;
  try {
    for (const { name, file, contentType } of files) {
      await bucket.put(name, await file.arrayBuffer(), { httpMetadata: { contentType } });
      written.push(name);
      remaining -= file.size;
    }
  } catch {
    await cleanup(written);
    if (remaining) await releaseUnusedBytes(bucket, remaining);
    return unavailable();
  }
  // A timeout may happen after commit. Only discard files on a definite rejection.
  const document = { fields: {
    revision: { integerValue: String(revision + 1) }, payload: { stringValue: payload },
  } };
  let result;
  if (moving) {
    // Read the destination chain and commit atomically so two moves cannot form a cycle.
    const post = (action, body) => send(firestore + ":" + action, { method: "POST", body: JSON.stringify(body) });
    let transaction;
    let committing = false;
    try {
      const start = await post("beginTransaction", { options: { readWrite: {} } });
      if (!start.ok) return unavailable();
      transaction = (await start.json()).transaction;
      if (!transaction) return unavailable();
      const seen = new Set([id]);
      let target = entry.folder;
      while (target) {
        if (!mapId.test(target) || seen.has(target)) {
          return json({ error: "Uma pasta não pode ficar dentro de si mesma ou de uma de suas subpastas." }, 400);
        }
        seen.add(target);
        const parent = await send(firestore + "/mapEntries/" + target + "?transaction=" + encodeURIComponent(transaction));
        if (parent.status === 404 && target !== entry.folder) break; // Orphan displayed at root.
        if (parent.status === 404) return json({ error: "Selecione uma pasta disponível." }, 400);
        if (!parent.ok) return unavailable();
        const data = JSON.parse((await parent.json()).fields.payload.stringValue);
        if (data.kind !== "folder") return invalid();
        target = data.folder;
      }
      committing = true;
      result = await post("commit", { transaction, writes: [{
        update: { ...document, name: saved.name }, currentDocument: { updateTime: saved.updateTime },
      }] });
    } finally {
      if (!committing) {
        if (transaction) await post("rollback", { transaction }).catch(() => {});
        await cleanup(written);
      }
    }
  } else {
    result = await send(url + "?" + condition, { method: "PATCH", body: JSON.stringify(document) });
  }
  if (!result.ok) {
    if (result.status < 500) await cleanup(written);
    return [400,409].includes(result.status) ? conflict() : unavailable();
  }
  await cleanup(oldKeys.filter(key => !images.includes(key)));
  return json({ id, revision: revision + 1 });
}
