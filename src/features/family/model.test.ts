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
  it("mantém o conteúdo estável ao mudar a revisão", () => {
    expect(encode(base)).toEqual(encode({...base,name:"Sol",revision:2}));
    expect(JSON.parse(encode(base).payload)).toEqual({members:base.members,links:[]});
  });
});
