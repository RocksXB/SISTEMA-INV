import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../../functions/api/aparicoes/[[path]].js";

const id = "42d4d247-8b33-45f9-ab1e-d4977df94210";
const entry = { kind: "place", name: "Baía", description: "", folder: "", category: "Porto",
  accent: "cyan", fields: [["Região", "Sul"]], images: ["new-0"], revision: 0 };
const photo = new Blob([new Uint8Array([137,80,78,71,13,10,26,10,0])], { type: "image/png" });

function setup(role = "admin") {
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
  vi.stubGlobal("fetch", async (url, options) => {
    if (url.includes("/users/")) return Response.json({fields:{role:{stringValue:role}}});
    if (options.method === "PATCH") {
      if (conflict) return Response.json({}, { status: 409 });
      stored = { ...JSON.parse(options.body), updateTime: "time" };
    } else if (options.method === "DELETE") {
      stored = undefined;
      return Response.json({});
    }
    return stored ? Response.json(stored) : Response.json({}, { status: 404 });
  });
  const send = async (data, method = "PUT") => {
    const form = new FormData();
    form.set("entry", JSON.stringify(data));
    form.set("new-0", photo, "cover.png");
    const request = new Request("https://example.org/api/aparicoes/mapa/" + id, {
      method, body: method === "PUT" ? form : undefined,
      headers: { Authorization: "Bearer test." + btoa(JSON.stringify({ sub: "tester" })).replace(/=+$/, "") + ".test", "X-Revision": String(data.revision) },
    });
    return onRequest({ request, params: { path: ["mapa", id] }, env: { APARICOES_MEDIA: bucket } });
  };
  return { send, objects, forceConflict: () => { conflict = true; }, used: async () => (await objects.get("_cota_retratos").json()).used };
}
afterEach(() => vi.unstubAllGlobals());

describe("imagens do mapa", () => {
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
  it("desfaz o envio se outra edição vencer a disputa", async () => {
    const { send, objects, forceConflict, used } = setup();
    forceConflict();
    expect((await send(entry)).status).toBe(409);
    expect(await used()).toBe(0);
    expect(objects.size).toBe(1);
  });
});
