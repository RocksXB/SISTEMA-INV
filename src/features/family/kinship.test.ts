import { describe, expect, it } from "vitest";
import { kinship } from "./kinship";
import type { Kind, Tie } from "./model";

const tie = (from:string, to:string, type:Kind = "parent"):Tie => ({from,to,type});
const family = [tie("a","c"),tie("a","d"),tie("b","c"),tie("b","d")];

describe("parentesco calculado", () => {
  it("mostra irmãos uma vez e não presume casamento", () => {
    expect(kinship(family,true,false).inferred).toEqual([tie("c","d","sibling")]);
    expect(kinship(family,false,true).visible).toEqual(family);
    expect(family).toHaveLength(4);
  });
  it("reconhece meio-irmãos com apenas um genitor comum, mesmo sem os demais cadastrados", () => {
    const partial = family.slice(0,3);
    expect(kinship(family.slice(0,2),true,false).inferred).toEqual([tie("c","d","half")]);
    expect(kinship(partial,true,false).inferred[0].type).toBe("half");
    expect(kinship([...partial,tie("e","d")],true,false).inferred[0].type).toBe("half");
    expect(kinship([...partial,tie("b","d")],true,false).inferred[0].type).toBe("sibling");
    expect(kinship([...partial,tie("d","c","sibling")],true,false).inferred).toHaveLength(0);
  });
  it("não conta adoção ou padrasto como segundo genitor biológico", () => {
    expect(kinship([...family.slice(0,2),tie("b","c","adoption"),tie("b","d","adoption")],true,false).inferred[0].type).toBe("half");
    expect(kinship([tie("a","c"),tie("a","d","adoption")],true,false).inferred[0].type).toBe("adoptiveSibling");
    expect(kinship([tie("a","c"),tie("a","d","step")],true,false).inferred).toHaveLength(0);
  });
  it("prioriza o par manual nas duas direções e recalcula depois da remoção", () => {
    const twin = tie("d","c","twins");
    const manual = [...family,twin];
    expect(kinship(manual,true,true).inferred).toHaveLength(0);
    expect(kinship(manual,true,false).visible).toContain(twin);
    expect(kinship(manual.slice(0,-1),true,false).inferred).toHaveLength(1);
  });
  it("separa parentes distantes e usa irmãos manuais na família estendida", () => {
    const manual = [tie("a","b","twins"),tie("a","x"),tie("b","y"),tie("x","z"),tie("z","w"),tie("x","m","marriage"),tie("x","s","half")];
    expect(kinship(manual,true,false).inferred).toHaveLength(0);
    expect(kinship(manual,true,true).inferred).toEqual(expect.arrayContaining([
      tie("a","y","uncle"),tie("x","y","cousin"),tie("a","z","grand"),
      tie("a","w","great"),tie("a","m","inlaw"),tie("s","m","siblingsInLaw"),
    ]));
    const withCousin = [...manual,tie("y","x","cousin")];
    expect(kinship(withCousin,true,false).visible).toEqual(manual);
    expect(kinship(withCousin,false,true).visible).toEqual(withCousin);
  });
});
