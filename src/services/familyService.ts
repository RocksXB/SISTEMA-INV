import type { User } from "firebase/auth";
import { deleteField, doc, FieldPath, getDocFromServer, runTransaction } from "firebase/firestore";
import { db } from "../lib/firebase";
import { isNpcAccent } from "../config/npcAccents";
import { encode, kinds, type Family, type Summary } from "../features/family/model";

type Listing = { name: string; fields: Record<string, { stringValue: string }> };

const directory = () => doc(db, "familyDirectory", "all");

function summaries(entries: Record<string, Omit<Summary, "id">>): Summary[] {
  return Object.entries(entries).map(([id, { name, accent }]) => {
    if (!/^[a-f0-9-]{36}$/.test(id) || typeof name !== "string" || !isNpcAccent(accent)) {
      throw new Error("Lista de famílias inválida.");
    }
    return { id, name, accent };
  });
}

export async function listFamilies(user: User, gm: boolean, signal: AbortSignal) {
  const ref = directory();
  const snapshot = await getDocFromServer(ref);
  if (snapshot.exists()) return summaries(snapshot.data().entries);
  signal.throwIfAborted();
  // Only the first GM visit migrates the old directory. Players never write.
  if (!gm) return legacyFamilies(user, signal);
  return runTransaction(db, async tx => {
    const current = await tx.get(ref);
    if (current.exists()) return summaries(current.data().entries);
    const rows = await legacyFamilies(user, signal);
    const entries = Object.fromEntries(rows.map(({ id, name, accent }) => [id, { name, accent }]));
    signal.throwIfAborted();
    tx.set(ref, { entries });
    return rows;
  });
}

async function legacyFamilies(user: User, signal: AbortSignal) {
  const url = new URL("https://firestore.googleapis.com/v1/projects/" + db.app.options.projectId + "/databases/(default)/documents/familyTrees");
  url.searchParams.set("pageSize", "300");
  for (const key of ["name", "accent"]) url.searchParams.append("mask.fieldPaths", key);
  const headers = { Authorization: "Bearer " + await user.getIdToken() };
  const rows: Summary[] = [];
  for (;;) {
    const res = await fetch(url, { signal, headers, cache: "no-store" });
    if (!res.ok) throw new Error("Falha ao consultar famílias.");
    const page: { documents?: Listing[]; nextPageToken?: string } = await res.json();
    for (const item of page.documents || []) {
      const accent = item.fields.accent?.stringValue;
      rows.push({ id: item.name.split("/").pop()!, name: item.fields.name.stringValue, accent: isNpcAccent(accent) ? accent : "cyan" });
    }
    if (!page.nextPageToken) return rows;
    url.searchParams.set("pageToken", page.nextPageToken);
  }
}

export async function readFamily(id: string): Promise<Family> {
  const snapshot = await getDocFromServer(doc(db, "familyTrees", id));
  const data = snapshot.data();
  if (!data) throw new Error("Família indisponível.");
  const { members, links }: Pick<Family, "members" | "links"> = JSON.parse(data.payload);
  const ids = new Set(members.map(m => m.id));
  if (ids.size !== members.length || !isNpcAccent(data.accent) ||
      members.some(m => !/^[0-9]{19}$/.test(m.id) || !Number.isFinite(m.x) || !Number.isFinite(m.y)) ||
      links.some(l => !ids.has(l.from) || !ids.has(l.to) || !Object.hasOwn(kinds,l.type) ||
        (l.type === "custom" && (typeof l.label !== "string" || !l.label.trim() || l.label.length > 60)))) throw new Error("Árvore inválida.");
  return { id, name: data.name, accent: data.accent, revision: data.revision, members, links };
}

export async function saveFamily(tree: Family, remove = false) {
  const ref = doc(db, "familyTrees", tree.id);
  const data = encode(tree);
  if (!remove && data.payload.length > 200000) throw new Error("A árvore atingiu o limite de tamanho.");
  await runTransaction(db, async tx => {
    const current = await tx.get(ref);
    if ((current.data()?.revision ?? 0) !== tree.revision) throw new Error("A família mudou em outra sessão. Reabra a árvore antes de editar.");
    const previous = current.data();
    const key = new FieldPath("entries", tree.id);
    if (remove) {
      tx.delete(ref);
      tx.update(directory(), key, deleteField());
    } else {
      tx.set(ref, { ...data, revision: tree.revision + 1 });
      if (previous?.name !== data.name || previous?.accent !== data.accent) {
        tx.update(directory(), key, { name: data.name, accent: data.accent });
      }
    }
  });
}
