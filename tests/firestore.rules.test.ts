import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  it,
} from "vitest";

let environment: RulesTestEnvironment;
const request = (requestedBy: string, characterId: string) => ({
  requestedBy,
  characterId,
  status: "pending",
  name: "Katana",
  description: "Lâmina do player.",
  category: "weapon",
  weight: 2.1,
  imageUrl: "",
  rarity: "rare",
  stackable: false,
  maxStack: 1,
  equippable: true,
  allowedEquipmentSlots: ["mainHand"],
  tags: ["lâmina"],
  quantity: 1,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const skillRequest = (requestedBy: string, characterId: string) => ({
  requestedBy,
  characterId,
  status: "pending",
  name: "Railgun",
  type: "technique",
  description: "Disparo eletromagnético.",
  jetCost: 120,
  cooldown: "2 turnos",
  duration: "Instantânea",
  damage: "3d20 + PRE",
  effect: "Perfura a linha de tiro.",
  conditions: "",
  imageUrl: "",
  tags: ["elétrico", "distância"],
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

beforeAll(async () => {
  environment = await initializeTestEnvironment({
    projectId: "demo-sistema-inv",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
afterAll(async () => environment.cleanup());
afterEach(async () => environment.clearFirestore());
beforeEach(async () => {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users/admin"), { role: "admin" });
    await setDoc(doc(db, "users/alice"), { role: "player" });
    await setDoc(doc(db, "users/bob"), { role: "player" });
    await setDoc(doc(db, "characters/alice-character"), { ownerId: "alice" });
    await setDoc(doc(db, "characters/bob-character"), { ownerId: "bob" });
    await setDoc(doc(db, "items/sword"), {
      name: "Espada",
      stackable: false,
      maxStack: 1,
      equippable: true,
      allowedEquipmentSlots: ["mainHand"],
    });
    await setDoc(doc(db, "characters/alice-character/inventory/entry"), {
      itemId: "sword",
      quantity: 1,
      equipped: false,
      equipmentSlot: null,
    });
  });
});

describe("mapa da campanha", () => {
  it("reserva a edição da árvore ao GM e exige a próxima revisão", async () => {
    const gm = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const path = "familyTrees/42d4d247-8b33-45f9-ab1e-d4977df94210";
    const data = { name: "Sol", accent: "cyan", revision: 1, payload: '{"members":[],"links":[]}' };
    await assertFails(setDoc(doc(player, path), data));
    const index = "familyDirectory/all";
    const id = path.split("/")[1];
    const entries = { [id]: { name: data.name, accent: data.accent } };
    await assertFails(setDoc(doc(player, index), { entries }));
    await assertFails(setDoc(doc(gm, path), data));
    const create = writeBatch(gm);
    create.set(doc(gm, index), { entries });
    create.set(doc(gm, path), data);
    await assertSucceeds(create.commit());
    await assertSucceeds(getDoc(doc(player, index)));
    await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), index)));
    await assertFails(updateDoc(doc(player, index), { entries: {} }));
    await assertFails(deleteDoc(doc(player, index)));
    await assertFails(updateDoc(doc(gm, path), { name: "Lua", revision: 2 }));
    await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), path)));
    await assertSucceeds(getDocs(collection(player, "familyTrees")));
    await assertSucceeds(getDoc(doc(player, path)));
    await assertFails(updateDoc(doc(player, path), { revision: 2 }));
    await assertFails(deleteDoc(doc(player, path)));
    await assertFails(updateDoc(doc(gm, path), { revision: 1 }));
    await assertSucceeds(updateDoc(doc(gm, path), { revision: 2 }));
    const rename = writeBatch(gm);
    rename.update(doc(gm, path), { name: "Lua", revision: 3 });
    rename.update(doc(gm, index), { ["entries." + id + ".name"]: "Lua" });
    await assertSucceeds(rename.commit());
    await assertFails(deleteDoc(doc(gm, path)));
    const remove = writeBatch(gm);
    remove.update(doc(gm, index), { entries: {} });
    remove.delete(doc(gm, path));
    await assertSucceeds(remove.commit());
  });

  it("permite consultar o mapa, mas só o GM altera locais e pastas", async () => {
    const gm = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const path = "mapEntries/42d4d247-8b33-45f9-ab1e-d4977df94210";
    const value = { revision: 1, payload: JSON.stringify({ name: "Porto", kind: "place" }) };
    await assertFails(setDoc(doc(player, path), value));
    await assertSucceeds(setDoc(doc(gm, path), value));
    await assertSucceeds(getDocs(collection(player, "mapEntries")));
    await assertFails(getDoc(doc(anonymous, path)));
    await assertFails(updateDoc(doc(player, path), { revision: 2 }));
    await assertFails(updateDoc(doc(gm, path), { revision: 1 }));
    await assertSucceeds(updateDoc(doc(gm, path), { revision: 2 }));
    await assertFails(deleteDoc(doc(player, path)));
    await assertSucceeds(deleteDoc(doc(gm, path)));
  });
});

describe("aparicaoSquads Firestore Rules", () => {
  it("permite ao GM gerenciar equipes e aos jogadores consultar a lista", async () => {
    const admin = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const path = "aparicaoSquads/example";
    const memberIds = ["1518668803343388682"];
    const squad = { name: "Equipe de campo", memberIds, revision: 1 };
    await assertFails(setDoc(doc(player, path), squad));
    await assertFails(setDoc(doc(admin, path), { ...squad, memberIds: [...memberIds, ...memberIds] }));
    await assertSucceeds(setDoc(doc(admin, path), squad));
    await assertSucceeds(getDocs(collection(player, "aparicaoSquads")));
    await assertFails(getDocs(collection(anonymous, "aparicaoSquads")));
    await assertFails(updateDoc(doc(player, path), { memberIds: [], revision: 2 }));
    await assertFails(updateDoc(doc(admin, path), { memberIds: [] }));
    await assertSucceeds(updateDoc(doc(admin, path), { memberIds: [], revision: 2 }));
    await assertFails(updateDoc(doc(admin, path), { createdAt: 1, revision: 3 }));
    const datedPath = "aparicaoSquads/dated";
    await assertSucceeds(setDoc(doc(admin, datedPath), { ...squad, createdAt: 1_800_000_000_000 }));
    await assertFails(updateDoc(doc(admin, datedPath), { createdAt: 1_800_000_000_001, revision: 2 }));
    await assertSucceeds(updateDoc(doc(admin, datedPath), { name: "Equipe renomeada", revision: 2 }));
    await assertSucceeds(updateDoc(doc(admin, datedPath), { memberRoles: { [memberIds[0]]: "Comandante" }, revision: 3 }));
    await assertFails(updateDoc(doc(player, datedPath), { memberRoles: { [memberIds[0]]: "Médico" }, revision: 4 }));
    await assertFails(updateDoc(doc(admin, datedPath), { memberRoles: { outsider: "Comandante" }, revision: 4 }));
    await assertFails(updateDoc(doc(admin, datedPath), { memberIds: [], revision: 4 }));
    await assertSucceeds(updateDoc(doc(admin, datedPath), { memberIds: [], memberRoles: {}, revision: 4 }));
    await assertFails(deleteDoc(doc(player, path)));
    await assertSucceeds(deleteDoc(doc(admin, path)));
  });
});

describe("notas do GM e eventos da campanha", () => {
  it("protege o texto das notas contra leitura direta e listagem por jogadores", async () => {
    const admin = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const path = "npcGmNotes/1518668803343388682";
    await assertSucceeds(setDoc(doc(admin, path), { text: "Segredo do GM.", revision: 1 }));
    await assertSucceeds(getDoc(doc(admin, path)));
    await assertFails(getDoc(doc(player, path)));
    await assertFails(getDoc(doc(anonymous, path)));
    await assertFails(getDocs(collection(player, "npcGmNotes")));
    await assertFails(updateDoc(doc(player, path), { text: "Texto do jogador.", revision: 2 }));
    await assertFails(updateDoc(doc(admin, path), { text: "Revisão antiga.", revision: 1 }));
    await assertSucceeds(updateDoc(doc(admin, path), { text: "Segredo revisado.", revision: 2 }));
    await assertFails(setDoc(doc(admin, "npcGmNotes/invalid"), { text: "Texto.", revision: 1 }));
  });
  it("permite ao GM gerenciar eventos e aos jogadores consultar somente dados públicos", async () => {
    const admin = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const path = "campaignEvents/mission";
    const event = { title: "Festival", date: "2227-07-12", description: "Encontro na praça.", revision: 1 };
    await assertFails(setDoc(doc(player, path), event));
    await assertSucceeds(setDoc(doc(admin, path), event));
    await assertSucceeds(getDocs(query(collection(player, "campaignEvents"),
      where("date", ">=", "2227-07-01"), where("date", "<=", "2227-07-31"))));
    await assertFails(getDoc(doc(anonymous, path)));
    await assertFails(updateDoc(doc(player, path), { title: "Outro título.", revision: 2 }));
    await assertFails(updateDoc(doc(admin, path), { date: "2227-13-12", revision: 2 }));
    await assertFails(updateDoc(doc(admin, path), { title: "Revisão antiga.", revision: 1 }));
    await assertSucceeds(updateDoc(doc(admin, path), { title: "Festival de inverno", date: "2227-08-01", revision: 2 }));
    await assertFails(deleteDoc(doc(player, path)));
    await assertSucceeds(deleteDoc(doc(admin, path)));
  });
});

describe("campaignCalendar Firestore Rules", () => {
  it("mantém uma data compartilhada com leitura dos jogadores e edição apenas do GM", async () => {
    const admin = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const current = "campaignCalendar/current";
    await assertFails(setDoc(doc(player, current), { date: "2227-07-11" }));
    await assertSucceeds(setDoc(doc(admin, current), { date: "2227-07-11" }));
    await assertSucceeds(getDoc(doc(player, current)));
    await assertFails(getDoc(doc(anonymous, current)));
    await assertFails(updateDoc(doc(admin, current), { date: "2227-13-11" }));
    await assertFails(setDoc(doc(admin, "campaignCalendar/other"), { date: "2227-07-12" }));
    await assertSucceeds(updateDoc(doc(admin, current), { date: "2227-07-12" }));
  });
});

describe("aparicaoTopics Firestore Rules", () => {
  it("permite somente ao GM criar tópicos e mantém a leitura restrita a perfis cadastrados", async () => {
    const id = "t-" + "a".repeat(64);
    const admin = environment.authenticatedContext("admin").firestore();
    const player = environment.authenticatedContext("alice").firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const path = `aparicaoTopics/${id}`;
    await assertFails(setDoc(doc(player, path), { title: "Arquivo" }));
    await assertFails(setDoc(doc(admin, path), { title: "" }));
    await assertSucceeds(setDoc(doc(admin, path), { title: "Arquivo" }));
    await assertSucceeds(getDoc(doc(player, path)));
    await assertFails(getDoc(doc(anonymous, path)));
    await assertFails(setDoc(doc(admin, path), { title: "Outra pasta" }));
  });
});

describe("aparicaoEdits Firestore Rules", () => {
  it("permite ao GM salvar, aos jogadores ler e exige avanço de revisão", async () => {
    const id = "1518668803343388682";
    const admin = doc(environment.authenticatedContext("admin").firestore(), "aparicaoEdits", id);
    const player = doc(environment.authenticatedContext("alice").firestore(), "aparicaoEdits", id);
    const anonymous = doc(environment.unauthenticatedContext().firestore(), "aparicaoEdits", id);
    const edit = { revision: 1, payload: '{"name":"Maxim"}' };
    await assertFails(setDoc(player, edit));
    await assertSucceeds(setDoc(admin, edit));
    await assertSucceeds(getDoc(player));
    await assertFails(getDoc(anonymous));
    await assertFails(setDoc(admin, edit));
    await assertSucceeds(setDoc(admin, { ...edit, revision: 2 }));
  });
});

describe("itemRequests Firestore Rules", () => {
  it("transporta artefatos com 12 habilidades e preserva os registros antigos", async () => {
    const player = environment.authenticatedContext("alice").firestore();
    const admin = environment.authenticatedContext("admin").firestore();
    const mechanics = {
      type: "Cimitarras", attunement: "Nível 6", baseDamage: "2d12 + PRE",
      charges: "5", activationCost: "1 Trava", exhaustion: "", risks: "",
      abilities: Array.from({ length: 12 }, (_, index) => ({
        id: String(index), name: "Habilidade", type: index % 2 ? "passive" : "active",
        effect: "Efeito do item.", cost: "", roll: "", damageType: "", duration: "", cooldown: "",
      })),
    };
    const value = { ...request("alice", "alice-character"), artifactSeries: "platinum", mechanics };
    const ref = doc(player, "itemRequests/artifact");
    await assertSucceeds(setDoc(ref, value));
    await assertFails(setDoc(doc(player, "itemRequests/invalid-series"), { ...value, artifactSeries: "unknown" }));
    await assertFails(setDoc(doc(player, "itemRequests/invalid-ability"), {
      ...value, mechanics: { ...mechanics, abilities: ["invalid"] },
    }));
    await assertFails(setDoc(doc(player, "itemRequests/too-many-abilities"), {
      ...value, mechanics: { ...mechanics, abilities: [...mechanics.abilities, mechanics.abilities[0]] },
    }));
    await assertSucceeds(setDoc(doc(admin, "items/artifact"), value));
    await assertSucceeds(updateDoc(doc(admin, "items/sword"), { description: "Texto antigo\npreservado." }));
    await assertFails(setDoc(doc(player, "items/artifact"), value));
    const approval = writeBatch(admin);
    approval.set(doc(admin, "items/artifact"), value);
    approval.set(doc(admin, "characters/alice-character/inventory/artifact"), {
      itemId: "artifact", quantity: 1, equipped: false, equipmentSlot: null,
    });
    approval.update(doc(admin, "itemRequests/artifact"), {
      status: "approved", reviewedBy: "admin", reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(), approvedItemId: "artifact",
    });
    await assertSucceeds(approval.commit());
  });
  it("permite criar solicitação própria pending", async () => {
    const db = environment.authenticatedContext("alice").firestore();
    await assertSucceeds(
      addDoc(
        collection(db, "itemRequests"),
        request("alice", "alice-character"),
      ),
    );
  });
  it("nega personagem alheio, status approved e campos de revisão", async () => {
    const db = environment.authenticatedContext("alice").firestore();
    await assertFails(
      addDoc(collection(db, "itemRequests"), request("alice", "bob-character")),
    );
    await assertFails(
      addDoc(collection(db, "itemRequests"), {
        ...request("alice", "alice-character"),
        status: "approved",
      }),
    );
    await assertFails(
      addDoc(collection(db, "itemRequests"), {
        ...request("alice", "alice-character"),
        reviewedBy: "alice",
        reviewedAt: serverTimestamp(),
        approvedItemId: "sword",
      }),
    );
  });
  it("nega leitura de outro player e qualquer atualização pelo player", async () => {
    await environment.withSecurityRulesDisabled((context) =>
      setDoc(
        doc(context.firestore(), "itemRequests/bob-request"),
        request("bob", "bob-character"),
      ),
    );
    const alice = environment.authenticatedContext("alice").firestore();
    await assertFails(getDoc(doc(alice, "itemRequests/bob-request")));
    await assertFails(
      updateDoc(doc(alice, "itemRequests/bob-request"), { status: "approved" }),
    );
  });
  it("permite excluir própria pending, mas não uma revisada", async () => {
    await environment.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(
        doc(db, "itemRequests/pending"),
        request("alice", "alice-character"),
      );
      await setDoc(doc(db, "itemRequests/approved"), {
        ...request("alice", "alice-character"),
        status: "approved",
        reviewedBy: "admin",
        reviewedAt: serverTimestamp(),
        approvedItemId: "sword",
      });
    });
    const alice = environment.authenticatedContext("alice").firestore();
    await assertSucceeds(deleteDoc(doc(alice, "itemRequests/pending")));
    await assertFails(deleteDoc(doc(alice, "itemRequests/approved")));
  });
  it("permite admin ler e revisar, vinculando reviewedBy ao UID autenticado", async () => {
    await environment.withSecurityRulesDisabled((context) =>
      setDoc(
        doc(context.firestore(), "itemRequests/review"),
        request("alice", "alice-character"),
      ),
    );
    const admin = environment.authenticatedContext("admin").firestore();
    const ref = doc(admin, "itemRequests/review");
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(
      updateDoc(ref, {
        status: "approved",
        reviewedBy: "admin",
        reviewedAt: serverTimestamp(),
        approvedItemId: "sword",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(ref, {
        reviewedBy: "outro-admin",
        reviewedAt: serverTimestamp(),
        approvedItemId: "sword",
        updatedAt: serverTimestamp(),
      }),
    );
  });
  it("permite ao dono controlar se o item está sendo levado", async () => {
    const alice = environment.authenticatedContext("alice").firestore();
    const ref = doc(alice, "characters/alice-character/inventory/entry");
    await assertSucceeds(
      updateDoc(ref, { carried: false, updatedAt: serverTimestamp() }),
    );
    await assertSucceeds(
      updateDoc(ref, {
        carried: true,
        equipped: true,
        equipmentSlot: "mainHand",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(ref, { carried: false, updatedAt: serverTimestamp() }),
    );
    await assertSucceeds(
      updateDoc(ref, {
        carried: false,
        equipped: false,
        equipmentSlot: null,
        updatedAt: serverTimestamp(),
      }),
    );
  });
  it("nega valor inválido de carried e mantém quantity bloqueada", async () => {
    const alice = environment.authenticatedContext("alice").firestore();
    const ref = doc(alice, "characters/alice-character/inventory/entry");
    await assertFails(updateDoc(ref, { carried: "não" }));
    await assertFails(updateDoc(ref, { quantity: 2 }));
  });
  it("mantém /items bloqueado para player", async () => {
    const alice = environment.authenticatedContext("alice").firestore();
    await assertFails(setDoc(doc(alice, "items/forged"), { name: "Forjado" }));
  });
});


describe("skills Firestore Rules", () => {
  it("permite ao player solicitar habilidade para o próprio personagem", async () => {
    const db = environment.authenticatedContext("alice").firestore();
    await assertSucceeds(
      addDoc(
        collection(db, "skillRequests"),
        skillRequest("alice", "alice-character"),
      ),
    );
    await assertFails(
      addDoc(
        collection(db, "skillRequests"),
        skillRequest("alice", "bob-character"),
      ),
    );
    await assertFails(
      addDoc(collection(db, "skillRequests"), {
        ...skillRequest("alice", "alice-character"),
        status: "approved",
      }),
    );
  });

  it("impede player de gravar skills e isola leitura por ownerId", async () => {
    await environment.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const base = {
        name: "Técnica oficial",
        type: "technique",
        description: "",
        jetCost: 30,
        cooldown: "",
        duration: "",
        damage: "",
        effect: "",
        conditions: "",
        imageUrl: "",
        tags: [],
        createdBy: "admin",
      };
      await setDoc(doc(db, "skills/alice-skill"), {
        ...base,
        characterId: "alice-character",
        ownerId: "alice",
      });
      await setDoc(doc(db, "skills/bob-skill"), {
        ...base,
        characterId: "bob-character",
        ownerId: "bob",
      });
    });
    const alice = environment.authenticatedContext("alice").firestore();
    await assertSucceeds(getDoc(doc(alice, "skills/alice-skill")));
    await assertFails(getDoc(doc(alice, "skills/bob-skill")));
    await assertFails(
      setDoc(doc(alice, "skills/forged"), {
        characterId: "alice-character",
        ownerId: "alice",
        name: "Forjada",
      }),
    );
    const ownQuery = query(
      collection(alice, "skills"),
      where("ownerId", "==", "alice"),
    );
    await assertSucceeds(getDocs(ownQuery));
  });

  it("permite admin criar skill oficial e aprovar solicitação", async () => {
    await environment.withSecurityRulesDisabled((context) =>
      setDoc(
        doc(context.firestore(), "skillRequests/review"),
        skillRequest("alice", "alice-character"),
      ),
    );
    const admin = environment.authenticatedContext("admin").firestore();
    await assertSucceeds(
      setDoc(doc(admin, "skills/approved-skill"), {
        characterId: "alice-character",
        ownerId: "alice",
        name: "Railgun",
        type: "technique",
        description: "Disparo eletromagnético.",
        jetCost: 120,
        cooldown: "2 turnos",
        duration: "Instantânea",
        damage: "3d20 + PRE",
        effect: "Perfura a linha de tiro.",
        conditions: "",
        imageUrl: "",
        tags: ["elétrico"],
        createdBy: "alice",
        approvedBy: "admin",
        approvedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      updateDoc(doc(admin, "skillRequests/review"), {
        status: "approved",
        reviewedBy: "admin",
        reviewedAt: serverTimestamp(),
        approvedSkillId: "approved-skill",
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it("permite cancelar própria skill pendente e bloqueia a de outro player", async () => {
    await environment.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(
        doc(db, "skillRequests/alice-pending"),
        skillRequest("alice", "alice-character"),
      );
      await setDoc(
        doc(db, "skillRequests/bob-pending"),
        skillRequest("bob", "bob-character"),
      );
    });
    const alice = environment.authenticatedContext("alice").firestore();
    await assertSucceeds(deleteDoc(doc(alice, "skillRequests/alice-pending")));
    await assertFails(getDoc(doc(alice, "skillRequests/bob-pending")));
    await assertFails(deleteDoc(doc(alice, "skillRequests/bob-pending")));
  });
});
