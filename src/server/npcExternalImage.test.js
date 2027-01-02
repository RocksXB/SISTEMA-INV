import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../../functions/api/aparicoes/[[path]].js";

const originalId = "1234567890123456789";
const customId = "2345678901234567890";
const original = originalId + ".png";
const link = "https://i.imgur.com/portrait.gif";
const other = "https://cdn.example.org/image?id=2";
const topicId = "topic-1";
const edit = { name:"Teste", accent:"cyan", fields:[["Status","Divindade"]], revision:0 };
const photo = new Blob([new Uint8Array([137,80,78,71,13,10,26,10,0])], { type:"image/png" });

function setup(role = "admin") {
  const catalog = { topics:[{id:topicId,title:"Tópico"}], records:[{id:originalId,topicId,name:"Original",image:original,fields:[]}] };
  const objects = new Map([["fichas.json",{value:JSON.stringify(catalog),size:100}], [original,{size:100}]]);
  const stored = new Map();
  const writes = [], deletes = [], fetched = [];
  let conflict = false;
  const bucket = {
    async list() { return {objects:[...objects].map(([key,object])=>({key,size:object.size}))}; },
    async head(key) { return objects.get(key); },
    async get(key) {
      const object = objects.get(key);
      return object && {...object,json:async()=>JSON.parse(object.value)};
    },
    async put(key,value) {
      writes.push(key);
      const object = {value,size:value.byteLength||value.length,etag:String(writes.length)};
      objects.set(key,object); return object;
    },
    async delete(key) { deletes.push(key); objects.delete(key); },
  };
  vi.stubGlobal("fetch",async (url, options) => {
    fetched.push(url);
    if (!url.startsWith("https://firestore.googleapis.com/")) throw Error("Unexpected third-party fetch");
    if (url.includes("/users/")) return Response.json({fields:{role:{stringValue:role}}});
    const id = new URL(url).pathname.split("/").pop();
    if (options.method === "PATCH") {
      if (conflict) return Response.json({error:{status:"FAILED_PRECONDITION"}},{status:409});
      stored.set(id,{...JSON.parse(options.body),updateTime:"current"});
    }
    return stored.has(id) ? Response.json(stored.get(id)) : Response.json({}, {status:404});
  });
  const send = async (id,data,method="PUT",file) => {
    const form=new FormData();
    form.set("ficha",JSON.stringify(data));
    if(file) form.set("retrato",file,"portrait.png");
    const request=new Request("https://example.org/api/aparicoes/fichas/"+id,{
      method,body:form,headers:{Authorization:"Bearer test."+btoa(JSON.stringify({sub:"tester"})).replace(/=+$/,"")+".test"},
    });
    return onRequest({request,params:{path:["fichas",id]},env:{APARICOES_MEDIA:bucket}});
  };
  return {send,objects,writes,deletes,fetched,forceConflict:()=>{conflict=true;},payload:id=>JSON.parse(stored.get(id).fields.payload.stringValue)};
}
afterEach(()=>vi.unstubAllGlobals());

describe("retratos externos de Aparições",()=>{
  it("salva e edita GIF externo sem upload, reserva de cota ou solicitação externa no servidor", async()=>{
    const {send,objects,writes,deletes,fetched,payload}=setup();
    const response=await send(originalId,{...edit,imageAction:"link",imageUrl:link});
    expect(response.status).toBe(200);
    expect((await response.json()).image).toBe(link);
    expect(payload(originalId).image).toBe(link);
    expect((await send(originalId,{...edit,revision:1,imageAction:"manter"})).status).toBe(200);
    expect(payload(originalId).image).toBe(link);
    expect((await send(originalId,{...edit,revision:2,imageAction:"link",imageUrl:other})).status).toBe(200);
    expect(payload(originalId).image).toBe(other);
    expect(writes).toEqual([]);
    expect(deletes).toEqual([]);
    expect(objects.has(original)).toBe(true);
    expect(fetched.every(url=>url.startsWith("https://firestore.googleapis.com/"))).toBe(true);
  });
  it("permite criar NPC com link direto e manter o status",async()=>{
    const {send,payload,writes}=setup();
    const response=await send(customId,{...edit,topicId,imageAction:"link",imageUrl:link},"POST");
    expect(response.status).toBe(201);
    expect(payload(customId)).toMatchObject({topicId,image:link,fields:edit.fields});
    expect(writes).toEqual([]);
  });
  it("permite reverter ao retrato original sem deletar a imagem original",async()=>{
    const {send,objects,payload,writes,deletes}=setup();
    expect((await send(originalId,{...edit,imageAction:"link",imageUrl:link})).status).toBe(200);
    expect((await send(originalId,{...edit,revision:1,imageAction:"original"})).status).toBe(200);
    expect(payload(originalId).image).toBe(original);
    expect(objects.has(original)).toBe(true);
    expect(writes).toEqual([]);
    expect(deletes).toEqual([]);
  });
  it("substitui upload anterior por link, liberando somente os bytes do upload anterior",async()=>{
    const {send,objects,payload,writes,deletes}=setup();
    expect((await send(originalId,{...edit,imageAction:"trocar"},"PUT",photo)).status).toBe(200);
    const key=payload(originalId).image;
    expect(key).not.toBe(original);
    expect(objects.has(key)).toBe(true);
    expect(JSON.parse(objects.get("_cota_retratos").value).used).toBe(200+photo.size);
    const writesBefore=writes.length;
    expect((await send(originalId,{...edit,revision:1,imageAction:"link",imageUrl:link})).status).toBe(200);
    expect(payload(originalId).image).toBe(link);
    expect(objects.has(key)).toBe(false);
    expect(objects.has(original)).toBe(true);
    expect(deletes).toEqual([key]);
    // O único write ao R2 é a atualização que devolve a cota antiga.
    expect(writes.slice(writesBefore)).toEqual(["_cota_retratos"]);
    expect(JSON.parse(objects.get("_cota_retratos").value).used).toBe(200);
  });
  it("permite voltar a enviar arquivo quando o retrato atual é externo",async()=>{
    const {send,payload,objects,deletes}=setup();
    expect((await send(originalId,{...edit,imageAction:"link",imageUrl:link})).status).toBe(200);
    expect((await send(originalId,{...edit,revision:1,imageAction:"trocar"},"PUT",photo)).status).toBe(200);
    expect(objects.has(payload(originalId).image)).toBe(true);
    expect(deletes).toEqual([]);
  });
  it("não autoriza jogador nem tenta upload",async()=>{
    const {send,writes}=setup("player");
    expect((await send(originalId,{...edit,imageAction:"link",imageUrl:link})).status).toBe(403);
    expect(writes).toEqual([]);
  });
  it("não modifica retratos nem cota em conflito de revisão", async()=>{
    const {send,forceConflict,writes,deletes}=setup();
    forceConflict();
    expect((await send(originalId,{...edit,imageAction:"link",imageUrl:link})).status).toBe(409);
    expect(writes).toEqual([]);
    expect(deletes).toEqual([]);
  });
  it.each(["http://i.imgur.com/portrait.gif","javascript:alert(1)","data:image/gif;base64,AA","https://user:pass@i.imgur.com/portrait.gif",
    "https://127.0.0.1/portrait.gif","https://device.local/portrait.gif","https://cdn.example.org:8443/image",null])
    ("rejeita imagem externa inválida (%s)",async imageUrl=>{
      const {send,writes}=setup();
      expect((await send(originalId,{...edit,imageAction:"link",imageUrl})).status).toBe(400);
      expect(writes).toEqual([]);
    });
  it("rejeita combinar link e arquivo no mesmo envio",async()=>{
    const {send,writes}=setup();
    expect((await send(originalId,{...edit,imageAction:"link",imageUrl:link},"PUT",photo)).status).toBe(400);
    expect(writes).toEqual([]);
  });
});
