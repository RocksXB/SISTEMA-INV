import { describe, expect, it } from "vitest";
import { connect, encode, generations, type Family } from "./model";

const base: Family = {
  name:" Sol ", id:"sol", revision:1, accent:"cyan", links:[],
  members:["a","b","c"].map((id,i) => ({id,x:i*160,y:0})),
};
describe("árvore genealógica", () => {
  it("organiza filhos e adoções sem permitir ciclos", () => {
    const first = connect(base,{from:"a",to:"b",type:"parent"});
    const next = connect(first,{from:"b",to:"c",type:"adoption"});
    expect(generations(next.members,next.links).map(m => m.y)).toEqual([0,224,448]);
    expect(() => connect(next,{from:"c",to:"a",type:"parent"})).toThrow();
  });
  it("aceita cruzamentos e bloqueia união duplicada", () => {
    const siblings = connect(connect(base,{from:"a",to:"b",type:"parent"}),{from:"a",to:"c",type:"parent"});
    const family = connect(siblings,{from:"b",to:"c",type:"marriage"});
    expect(family.links).toHaveLength(3);
    expect(() => connect(family,{from:"c",to:"b",type:"marriage"})).toThrow();
  });
  it("substitui apenas a relação escolhida e valida a inversão", () => {
    const blood = connect(base,{from:"a",to:"b",type:"sibling"});
    const pair = connect(blood,{from:"a",to:"b",type:"marriage"});
    const changed = connect(pair,{from:"b",to:"a",type:"divorce"},pair.links[1]);
    expect(changed.links).toEqual([blood.links[0],{from:"b",to:"a",type:"divorce"}]);
    expect(pair.links[1].type).toBe("marriage");
    const next = connect(changed,{from:"a",to:"b",type:"grand"},changed.links[0]);
    expect(generations(next.members,next.links)[1].y).toBe(448);
    expect(() => connect(next,{from:"b",to:"a",type:"parent"},next.links[1])).toThrow();
  });
  it("preserva vínculos livres e recusa nomes vazios ou repetidos", () => {
    const custom = {from:"a",to:"b",type:"custom" as const,label:" Família de juramento "};
    const family = connect(base,custom);
    expect(JSON.parse(encode(family).payload).links[0].label).toBe("Família de juramento");
    expect(() => connect(family,{...custom,from:"b",to:"a"})).toThrow();
    expect(() => connect(base,{...custom,label:" "})).toThrow();
  });
  it("mantém o conteúdo estável ao mudar a revisão", () => {
    expect(encode(base)).toEqual(encode({...base,name:"Sol",revision:2}));
    expect(JSON.parse(encode(base).payload)).toEqual({members:base.members,links:[]});
  });
});
