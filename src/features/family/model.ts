import type { NpcAccent } from "../../config/npcAccents";

export const kinds = {
  parent: ["Pai ou mãe → filho(a)", "#bb99ff", ""],
  adoption: ["Adoção → filho(a)", "#65e7b1", "6 5"],
  marriage: ["Casamento", "#ffcb62", ""],
  partner: ["Relacionamento", "#ff95bb", "7 4"],
  former: ["Separação", "#9eafc3", "2 5"],
} as const;
export type Kind = keyof typeof kinds;
export type Tie = { from: string; to: string; type: Kind };
export type Member = { id: string; x: number; y: number };
export type Summary = { id: string; name: string; accent: NpcAccent };
export type Family = Summary & { revision: number; members: Member[]; links: Tie[] };
export const vertical = (type: Kind) => type === "parent" || type === "adoption";
export const encode = ({ name, accent, members, links }: Family) =>
  ({ name: name.trim(), accent, payload: JSON.stringify({ members, links }) });

export function generations(members: Member[], links: Tie[]) {
  const levels = new Map<string, number>();
  const parents = new Map<string, string[]>();
  for (const { from, to, type } of links) {
    if (vertical(type)) parents.set(to, [...(parents.get(to) || []), from]);
  }
  const visiting = new Set<string>();
  function depth(id: string): number {
    if (visiting.has(id)) throw new Error("Esse vínculo tornaria alguém ancestral de si mesmo.");
    if (!levels.has(id)) {
      visiting.add(id);
      const previous = parents.get(id) || [];
      levels.set(id, 1 + Math.max(-1, ...previous.map(depth)));
      visiting.delete(id);
    }
    return levels.get(id)!;
  }
  members.forEach(m => depth(m.id));
  // Align partners without known parents with their partner's generation.
  for (const { from, to, type } of links) {
    if (vertical(type)) continue;
    for (const [a,b] of [[from,to],[to,from]]) {
      if (!parents.has(a) && !(parents.get(b) || []).includes(a)) {
        const children = links.filter(l => vertical(l.type) && l.from === a);
        if (children.every(c => depth(c.to) > depth(b))) levels.set(a, depth(b));
      }
    }
  }
  const rows = new Map<number, Member[]>();
  for (const member of members) {
    const level = depth(member.id);
    rows.set(level, [...(rows.get(level) || []), member]);
  }
  return members.map(m => {
    const level = depth(m.id), row = rows.get(level)!;
    return { id: m.id, x: (row.indexOf(m) - (row.length - 1) / 2) * 164, y: level * 224 };
  });
}

export function connect(tree: Family, tie: Tie) {
  const { from, to, type } = tie;
  if (!from || !to || from === to) throw new Error("Escolha dois integrantes diferentes.");
  const already = tree.links.some(l => vertical(l.type) === vertical(type) &&
    ((l.from === from && l.to === to) || (!vertical(type) && l.to === from && l.from === to)));
  if (already) throw new Error("Esse par já tem um vínculo dessa categoria. Remova o anterior para trocar.");
  const links = [...tree.links, tie];
  generations(tree.members, links);
  return { ...tree, links };
}
