import type { NpcAccent } from "../../config/npcAccents";

export const kinds = {
  parent: ["Pai ou mãe → filho(a)", "#bb99ff", "", "Filiação", 1],
  adoption: ["Adoção → filho(a)", "#65e7b1", "6 5", "Filiação", 1],
  step: ["Padrasto ou madrasta → enteado(a)", "#9ccaff", "8 3", "Filiação", 1],
  social: ["Pai ou mãe de criação → filho(a)", "#62d8bb", "3 4", "Filiação", 1],
  foster: ["Família acolhedora → acolhido(a)", "#89d2aa", "8 5", "Filiação", 0],
  coparent: ["Coparentalidade", "#cfacff", "3 3", "Filiação", 0],
  marriage: ["Casamento", "#ffcb62", "", "Uniões", 0],
  partner: ["Relacionamento", "#ff95bb", "7 4", "Uniões", 0],
  engaged: ["Noivado", "#ffaf78", "8 3", "Uniões", 0],
  civil: ["União estável", "#ffdc8c", "10 4", "Uniões", 0],
  dating: ["Namoro", "#f5a2ee", "", "Uniões", 0],
  former: ["Separação", "#9eafc3", "2 5", "Uniões", 0],
  divorce: ["Divórcio", "#94aec9", "8 6", "Uniões", 0],
  ex: ["Ex-parceiros", "#cfadb8", "6 6", "Uniões", 0],
  widow: ["Viuvez", "#aaa7c7", "1 4", "Uniões", 0],
  sibling: ["Irmãos", "#78c6ff", "", "Irmãos e primos", 0],
  half: ["Meio-irmãos", "#78c6ff", "7 4", "Irmãos e primos", 0],
  twins: ["Gêmeos", "#5ff6ff", "10 2", "Irmãos e primos", 0],
  multiple: ["Trigêmeos ou múltiplos", "#6eeacc", "4 3", "Irmãos e primos", 0],
  adoptiveSibling: ["Irmãos adotivos", "#6af1c3", "5 4", "Irmãos e primos", 0],
  stepSibling: ["Irmãos por afinidade", "#a5b6ff", "2 3", "Irmãos e primos", 0],
  milk: ["Irmãos de leite", "#d3edff", "3 6", "Irmãos e primos", 0],
  cousin: ["Primos de primeiro grau", "#98d9ff", "8 4", "Irmãos e primos", 0],
  secondCousin: ["Primos de segundo grau", "#7fb1ff", "5 5", "Irmãos e primos", 0],
  thirdCousin: ["Primos de terceiro grau", "#b9a7ff", "3 5", "Irmãos e primos", 0],
  distant: ["Primos distantes", "#a8cbdb", "2 7", "Irmãos e primos", 0],
  grand: ["Avô ou avó → neto(a)", "#d19fff", "", "Ascendência", 2],
  great: ["Bisavô ou bisavó → bisneto(a)", "#e6bdff", "7 3", "Ascendência", 3],
  great2: ["Trisavô ou trisavó → trineto(a)", "#bea9ff", "5 3", "Ascendência", 4],
  great3: ["Tetravô ou tetravó → tetraneto(a)", "#e1a2ea", "9 3", "Ascendência", 5],
  ancestor: ["Ancestral → descendente", "#af9ad6", "2 4", "Ascendência", 1],
  uncle: ["Tio ou tia → sobrinho(a)", "#ffb58a", "", "Tios e sobrinhos", 1],
  greatUncle: ["Tio-avô ou tia-avó → sobrinho(a)-neto(a)", "#ffb58a", "6 4", "Tios e sobrinhos", 2],
  greatUncle2: ["Tio-bisavô ou tia-bisavó → sobrinho(a)-bisneto(a)", "#ffb58a", "3 5", "Tios e sobrinhos", 3],
  inlaw: ["Sogro ou sogra → genro ou nora", "#ffc69d", "7 4", "Afinidade", 0],
  siblingsInLaw: ["Cunhados", "#ffa376", "4 4", "Afinidade", 0],
  coInLaw: ["Concunhados", "#ffbebb", "3 3", "Afinidade", 0],
  coParentsInLaw: ["Consogros", "#f8c5ae", "2 5", "Afinidade", 0],
  grandInLaw: ["Avós por afinidade → neto(a)", "#e9af80", "6 3", "Afinidade", 0],
  uncleInLaw: ["Tio ou tia por afinidade → sobrinho(a)", "#edb389", "4 6", "Afinidade", 0],
  godparent: ["Padrinho ou madrinha → afilhado(a)", "#82eabd", "8 4", "Cuidado e família escolhida", 0],
  compadre: ["Compadres ou comadres", "#79d7ad", "4 5", "Cuidado e família escolhida", 0],
  guardian: ["Tutor(a) → tutelado(a)", "#56dfcc", "3 3", "Cuidado e família escolhida", 0],
  custody: ["Responsável legal → dependente", "#79cbbb", "9 5", "Cuidado e família escolhida", 0],
  chosen: ["Família escolhida", "#83efac", "", "Cuidado e família escolhida", 0],
  sworn: ["Irmãos de consideração", "#8dd591", "6 3", "Cuidado e família escolhida", 0],
  custom: ["Personalizado", "#d2e3ee", "4 3", "Cuidado e família escolhida", 0],
} as const;
export type Kind = keyof typeof kinds;
export type Tie = { from: string; to: string; type: Kind; label?: string };
export const kindKeys = Object.keys(kinds) as Kind[];
export const groups = [...new Set(kindKeys.map(k => kinds[k][3]))];
export const tieLabel = (tie: Tie) => tie.type === "custom" ? tie.label || "Personalizado" : kinds[tie.type][0];
export type Member = { id: string; x: number; y: number };
export type Summary = { id: string; name: string; accent: NpcAccent };
export type Family = Summary & { revision: number; members: Member[]; links: Tie[] };
export const vertical = (type: Kind) => kinds[type][4] > 0;
export const encode = ({ name, accent, members, links }: Family) =>
  ({ name: name.trim(), accent, payload: JSON.stringify({ members, links }) });

export function generations(members: Member[], links: Tie[]) {
  const levels = new Map<string, number>();
  const parents = new Map<string, { id: string; gap: number }[]>();
  for (const { from, to, type } of links) {
    if (vertical(type)) parents.set(to, [...(parents.get(to) || []), { id: from, gap: kinds[type][4] }]);
  }
  const visiting = new Set<string>();
  function depth(id: string): number {
    if (visiting.has(id)) throw new Error("Esse vínculo tornaria alguém ancestral de si mesmo.");
    if (!levels.has(id)) {
      visiting.add(id);
      const previous = parents.get(id) || [];
      levels.set(id, Math.max(0, ...previous.map(p => depth(p.id) + p.gap)));
      visiting.delete(id);
    }
    return levels.get(id)!;
  }
  members.forEach(m => depth(m.id));
  // Align partners without known parents with their partner's generation.
  for (const { from, to, type } of links) {
    if (kinds[type][3] !== "Uniões" && kinds[type][3] !== "Irmãos e primos") continue;
    for (const [a,b] of [[from,to],[to,from]]) {
      if (!parents.has(a) && depth(a) < depth(b)) {
        const children = links.filter(l => vertical(l.type) && l.from === a);
        if (children.every(c => depth(c.to) >= depth(b) + kinds[c.type][4])) levels.set(a, depth(b));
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

export function connect(tree: Family, tie: Tie, replace?: Tie) {
  const { from, to, type } = tie;
  if (!from || !to || from === to) throw new Error("Escolha dois integrantes diferentes.");
  const label = tie.label?.trim();
  if (type === "custom" && (!label || label.length > 60)) throw new Error("Dê um nome de até 60 caracteres ao vínculo.");
  const already = tree.links.some(l => {
    if (l === replace || !((l.from === from && l.to === to) || (l.to === from && l.from === to))) return false;
    if (type === "custom") return l.type === type && l.label?.toLowerCase() === label?.toLowerCase();
    return l.type === type || (kinds[type][3] === "Uniões" && kinds[l.type][3] === "Uniões");
  });
  if (already) throw new Error("Esse vínculo ou união já existe. Clique na linha para editar.");
  const next = type === "custom" ? { from, to, type, label } : { from, to, type };
  const links = replace ? tree.links.map(l => l === replace ? next : l) : [...tree.links, next];
  generations(tree.members, links);
  return { ...tree, links };
}
