import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../../functions/api/aparicoes/[[path]].js";

const id = "42d4d247-8b33-45f9-ab1e-d4977df94210";
const entry = { kind: "place", name: "Baía", description: "", folder: "", category: "Porto",
  accent: "cyan", fields: [["Região", "Sul"]], images: ["new-0"], revision: 0 };
const photo = new Blob([new Uint8Array([137,80,78,71,13,10,26,10,0])], { type: "image/png" });

function setup(role = "admin", parents = new Map()) {
  const objects = new Map();
  const bucket = {
    async get(key) { return objects.get(key); },
    async head(key) { return objects.get(key); },
    async list() { return { objects: [] }; },
    async put(key, value) {
      const item = { size: value.byteLength || value.length, json: async () => JSON.parse(value) };
      objects.set(key, item);
      return item;
    },
    async delete(key) { objects.delete(key); },
  };
  let stored;
  let conflict = false;
  const fetched = [];
  vi.stubGlobal("fetch", async (url, options) => {
    fetched.push(url);
    if (!url.startsWith("https://firestore.googleapis.com/")) throw Error("Unexpected remote fetch");
    if (url.includes("/users/")) return Response.json({fields:{role:{stringValue:role}}});
    if (url.endsWith(":beginTransaction")) return Response.json({ transaction: "abc==" });
    if (url.endsWith(":rollback")) return Response.json({});
    if (url.endsWith(":commit")) {
      const { transaction, writes } = JSON.parse(options.body);
      if (transaction !== "abc==" || writes[0].currentDocument.updateTime !== stored.updateTime ||
          writes[0].update.name !== stored.name) return Response.json({}, { status: 409 });
      stored = { ...writes[0].update, updateTime: "changed" };
      return Response.json({});
    }
    const target = new URL(url).pathname.split("/").pop();
    if (target !== id) {
      const parent = parents.get(target);
      return parent ? Response.json({ fields: { payload: { stringValue: JSON.stringify(parent) } } })
        : Response.json({}, { status: 404 });
    }
    if (options.method === "PATCH") {
      if (conflict) return Response.json({}, { status: 409 });
      stored = { ...JSON.parse(options.body), updateTime: "time", name: "projects/demo/databases/(default)/documents/mapEntries/" + id };
    } else if (options.method === "DELETE") {
      stored = undefined;
      return Response.json({});
    }
    return stored ? Response.json(stored) : Response.json({}, { status: 404 });
  });
  const send = async (data, method = "PUT") => {
    const form = new FormData();
    form.set("entry", JSON.stringify(data));
    if (data.images?.includes("new-0")) form.set("new-0", photo, "cover.png");
    const request = new Request("https://example.org/api/aparicoes/mapa/" + id, {
      method, body: method === "PUT" ? form : undefined,
      headers: { Authorization: "Bearer test." + btoa(JSON.stringify({ sub: "tester" })).replace(/=+$/, "") + ".test", "X-Revision": String(data.revision) },
    });
    return onRequest({ request, params: { path: ["mapa", id] }, env: { APARICOES_MEDIA: bucket } });
  };
  return { send, objects, fetched, payload: () => JSON.parse(stored.fields.payload.stringValue), forceConflict: () => { conflict = true; }, used: async () => (await objects.get("_cota_retratos").json()).used };
}
afterEach(() => vi.unstubAllGlobals());

describe("imagens do mapa", () => {
  it("aceita subpastas e rejeita mover uma pasta para dentro de uma descendente", async () => {
    const root = "42d4d247-8b33-45f9-ab1e-d4977df94211";
    const child = "42d4d247-8b33-45f9-ab1e-d4977df94212";
    const grandchild = "42d4d247-8b33-45f9-ab1e-d4977df94213";
    const { send } = setup("admin", new Map([
      [root, { kind: "folder", folder: "" }],
      [child, { kind: "folder", folder: id }],
      [grandchild, { kind: "folder", folder: child }],
    ]));
    const folder = { ...entry, kind: "folder", images: [], folder: root };
    expect((await send(folder)).status).toBe(200);
    expect((await send({ ...folder, folder: id, revision: 1 })).status).toBe(400);
    expect((await send({ ...folder, folder: grandchild, revision: 1 })).status).toBe(400);
    expect((await send({ ...folder, folder: "", revision: 1 })).status).toBe(200);
    expect((await send({ ...folder, revision: 2 })).status).toBe(200);
  });
  it("bloqueia gravações de jogadores antes de enviar imagens ao bucket", async () => {
    const { send, objects } = setup("player");
    expect((await send(entry)).status).toBe(403);
    expect((await send(entry, "DELETE")).status).toBe(403);
    expect(objects.size).toBe(0);
  });
  it("mantém imagens ao editar e libera a cota ao substituir e excluir", async () => {
    const { send, objects, used } = setup();
    expect((await send(entry)).status).toBe(200);
    const key = [...objects.keys()].find(k => k.startsWith("map-"));
    expect(await used()).toBe(photo.size);
    expect((await send({ ...entry, images: [key], revision: 1 })).status).toBe(200);
    expect(objects.has(key)).toBe(true);
    expect((await send({ ...entry, revision: 2 })).status).toBe(200);
    expect(objects.has(key)).toBe(false);
    expect(await used()).toBe(photo.size);
    expect((await send({ revision: 3 }, "DELETE")).status).toBe(200);
    expect(await used()).toBe(0);
  });
  it("grava GIF e imagem externa sem buscar a URL nem criar objetos no R2", async () => {
    const { send, objects, fetched, payload } = setup();
    const images = ["https://i.imgur.com/demo.gif", "https://cdn.example.org/image?id=123"];
    expect((await send({ ...entry, images })).status).toBe(200);
    expect(payload().images).toEqual(images);
    expect(objects.size).toBe(0);
    expect(fetched.every(url => url.startsWith("https://firestore.googleapis.com/"))).toBe(true);
    expect((await send({ ...entry, images: [...images].reverse(), revision: 1 })).status).toBe(200);
    expect(payload().images).toEqual([...images].reverse());
    expect((await send({ revision: 2 }, "DELETE")).status).toBe(200);
    expect(objects.size).toBe(0);
  });
  it("permite capa externa para pasta", async () => {
    const { send, objects, payload } = setup();
    const images = ["https://i.imgur.com/cover.gif"];
    expect((await send({ ...entry, kind: "folder", images })).status).toBe(200);
    expect(payload().images).toEqual(images);
    expect(objects.size).toBe(0);
  });
  it("mistura link e upload, mantendo ordem e liberando apenas a cota de arquivos", async () => {
    const { send, objects, payload, used } = setup();
    const external = "https://i.imgur.com/photo.gif";
    expect((await send({ ...entry, images: [external, "new-0"] })).status).toBe(200);
    const [url, key] = payload().images;
    expect(url).toBe(external);
    expect(objects.has(key)).toBe(true);
    expect(await used()).toBe(photo.size);
    expect((await send({ ...entry, images: [key, external], revision: 1 })).status).toBe(200);
    expect(payload().images).toEqual([key, external]);
    expect(await used()).toBe(photo.size);
    expect((await send({ ...entry, images: [external], revision: 2 })).status).toBe(200);
    expect(objects.has(key)).toBe(false);
    expect(await used()).toBe(0);
  });
  it.each([
    "http://i.imgur.com/photo.gif", "javascript:alert(1)", "data:image/gif;base64,AA",
    "https://user:pass@i.imgur.com/photo.gif", "https://127.0.0.1/photo.gif",
    "https://localhost/photo.gif", "https://device.local/pic.png",
    "https://cdn.example.org:8443/pic.png", "https://example.org/" + "a".repeat(2048),
    "map-42d4d247-8b33-45f9-ab1e-d4977df94211-42d4d247-8b33-45f9-ab1e-d4977df94212.gif",
  ])("rejeita referências inválidas ou de outro local (%s)", async image => {
    const { send, objects } = setup();
    expect((await send({ ...entry, images: [image] })).status).toBe(400);
    expect(objects.size).toBe(0);
  });
  it("desfaz o envio se outra edição vencer a disputa", async () => {
    const { send, objects, forceConflict, used } = setup();
    forceConflict();
    expect((await send(entry)).status).toBe(409);
    expect(await used()).toBe(0);
    expect(objects.size).toBe(1);
  });
});
