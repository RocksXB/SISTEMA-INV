import type { Kind, Tie } from "./model";

const extended = new Set<Kind>([
  "cousin","secondCousin","thirdCousin","distant","grand","great","great2","great3","ancestor",
  "uncle","greatUncle","greatUncle2","inlaw","siblingsInLaw","coInLaw","coParentsInLaw","grandInLaw","uncleInLaw",
]);
const siblingTypes = new Set<Kind>(["sibling","half","twins","multiple","adoptiveSibling"]);
const pair = (a: string,b: string) => a < b ? a+":"+b : b+":"+a;
type Index = Map<string, Set<string>>;
function add(index: Index, key: string, value: string) {
  if (!index.has(key)) index.set(key, new Set());
  index.get(key)!.add(value);
}

// Only explicit ties are inputs. Derived ties never belong to the persisted tree.
export function kinship(manual: Tie[], automatic: boolean, showExtended: boolean) {
  const visible = showExtended ? manual : manual.filter(l => !extended.has(l.type));
  const inferred: Tie[] = [];
  if (!automatic) return { visible, inferred };
  const taken = new Set(manual.map(l => pair(l.from,l.to)));
  const parents: Index = new Map(), children: Index = new Map(), biological: Index = new Map();
  const siblings: Index = new Map();
  function suggest(from: string, to: string, type: Kind) {
    const key = pair(from,to);
    if (from === to || taken.has(key)) return;
    taken.add(key);
    inferred.push({ from, to, type });
  }
  function relate(a: string,b: string) {
    add(siblings,a,b);
    add(siblings,b,a);
  }
  for (const { from, to, type } of manual) {
    if (type === "parent" || type === "adoption") {
      add(parents,to,from);
      add(children,from,to);
      if (type === "parent") add(biological,to,from);
    }
    if (siblingTypes.has(type)) relate(from,to);
  }
  for (const family of children.values()) {
    const ids = [...family];
    for (let i=0; i<ids.length; i++) for (let j=i+1; j<ids.length; j++) {
      const a = ids[i], b = ids[j];
      if (taken.has(pair(a,b))) continue;
      const left = biological.get(a), right = biological.get(b);
      const common = left && right ? [...left].filter(p => right.has(p)).length : 0;
      // A missing second parent is not evidence of different parents.
      const half = common === 1 && (left?.size ?? 0) >= 2 && (right?.size ?? 0) >= 2;
      suggest(a,b,!common ? "adoptiveSibling" : half ? "half" : "sibling");
      relate(a,b);
    }
  }
  if (showExtended) {
    for (const [child,direct] of parents) {
      for (const p of direct) for (const gp of parents.get(p) || []) suggest(gp,child,"grand");
    }
    for (const [child,direct] of parents) {
      for (const p of direct) for (const gp of parents.get(p) || []) {
        for (const elder of parents.get(gp) || []) suggest(elder,child,"great");
      }
    }
    for (const [a,peers] of siblings) for (const b of peers) {
      for (const child of children.get(b) || []) suggest(a,child,"uncle");
    }
    for (const [a,peers] of siblings) for (const b of peers) {
      if (a >= b) continue;
      for (const x of children.get(a) || []) for (const y of children.get(b) || []) suggest(x,y,"cousin");
    }
    for (const {from,to,type} of manual) {
      if (type !== "marriage" && type !== "civil") continue;
      for (const [a,b] of [[from,to],[to,from]]) {
        for (const p of parents.get(a) || []) suggest(p,b,"inlaw");
        for (const s of siblings.get(a) || []) suggest(s,b,"siblingsInLaw");
      }
    }
  }
  return { visible: [...inferred,...visible], inferred };
}
