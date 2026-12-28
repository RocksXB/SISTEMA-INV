import type { MapEntry } from "./mapEntry";

// Keep orphaned branches accessible at the root, even after a manual edit.
export function mapTree(entries: MapEntry[]) {
  const folders = entries.filter(item => item.kind === "folder");
  const byId = new Map(folders.map(item => [item.id, item]));
  const parents = new Map(folders.map(f => [f.id, byId.has(f.folder) ? f.folder : ""]));
  const paths = new Map<string, MapEntry[]>([["", []]]);
  for (const folder of folders) {
    let id = folder.id;
    const pending: MapEntry[] = [];
    const seen = new Set<string>();
    while (!paths.has(id)) {
      if (seen.has(id)) {
        // A cycle should never be written. Break just one edge so it can be repaired.
        const root = pending.slice(pending.findIndex(f => f.id === id)).map(f => f.id).sort()[0];
        parents.set(root, "");
        pending.length = 0;
        seen.clear();
        id = folder.id;
        continue;
      }
      seen.add(id);
      pending.push(byId.get(id)!);
      id = parents.get(id)!;
    }
    let path = paths.get(id)!;
    for (const node of pending.reverse()) {
      path = [...path, node];
      paths.set(node.id, path);
    }
  }

  const path = (id: string) => paths.get(id) ?? [];
  const parent = (item: MapEntry) => parents.get(item.id) ?? (byId.has(item.folder) ? item.folder : "");
  const label = (id: string) => path(id).map(f => f.name).join(" › ");
  const within = (item: MapEntry, id: string) => !id || path(parent(item)).some(f => f.id === id);
  const destinations = (id: string) => folders.filter(f => f.id !== id && !within(f, id))
    .map(f => ({ id: f.id, label: label(f.id) }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR", { numeric: true }));
  const stats = new Map(folders.map(f => [f.id, { folders: 0, places: 0, covers: [] as string[] }]));
  for (const item of entries) {
    const direct = stats.get(parent(item));
    if (direct && item.kind === "folder") direct.folders++;
    for (const ancestor of path(parent(item))) {
      const summary = stats.get(ancestor.id)!;
      if (item.kind === "place") summary.places++;
      if (item.images[0] && summary.covers.length < 4) summary.covers.push(item.images[0]);
    }
  }
  return { folders, byId, path, parent, label, within, destinations, stats };
}
export type MapTree = ReturnType<typeof mapTree>;
