import { useEffect, useState, type CSSProperties } from "react";
import { ArrowLeft, ChevronRight, Network, Plus, Save, Search, Settings, UserPlus } from "lucide-react";
import { Loading, Modal } from "../components/Ui";
import { useAuth } from "../features/auth/AuthContext";
import { npcAccents, type NpcAccent } from "../config/npcAccents";
import { loadNpcs, normalizeNpcText, refreshPortraitSession, type Npc } from "../services/aparicoesService";
import { listFamilies, readFamily, saveFamily } from "../services/familyService";
import { connect, encode, generations, kinds, type Family, type Kind, type Summary } from "../features/family/model";
import Board from "../features/family/Board";
import "./family.css";

const tint = (accent: NpcAccent) => ({ "--kin": npcAccents[accent][1] } as CSSProperties);
const matches = (name: string, search: string) => normalizeNpcText(name).includes(normalizeNpcText(search.trim()));
const byName = (a: {name:string}, b: {name:string}) => a.name.localeCompare(b.name, "pt-BR");
const fingerprint = (tree: Family) => JSON.stringify(encode(tree));

export default function FamilyPage() {
  const { user, profile } = useAuth();
  const gm = profile?.role === "admin";
  const [list, setList] = useState<Summary[]>();
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [tree, setTree] = useState<Family>();
  const [saved, setSaved] = useState("");
  const [cards, setCards] = useState(new Map<string, Npc>());
  const [catalog, setCatalog] = useState<Npc[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"settings"|"add"|"member"|"ties"|"quick">();
  const [term, setTerm] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<Kind>("parent");
  const [reset, setReset] = useState(0);
  const dirty = !!tree && fingerprint(tree) !== saved;
  const hasImages = !!tree?.members.length;
  useEffect(() => {
    if (!user) return;
    const ctl = new AbortController();
    listFamilies(user, gm, ctl.signal).then(rows => { if (!ctl.signal.aborted) setList(rows); })
      .catch(() => { if (!ctl.signal.aborted) setError("Não foi possível carregar as famílias."); });
    return () => ctl.abort();
  }, [user, gm, retry]);
  useEffect(() => {
    if (!user || !hasImages) return;
    const timer = setInterval(() => void refreshPortraitSession(user).catch(() => {}), 1200000);
    return () => clearInterval(timer);
  }, [user, hasImages]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    const leave = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (a && !a.target && !confirm("Sair sem salvar a árvore?")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", leave, true); };
  }, [dirty]);

  function close() { setModal(undefined); setError(""); }
  function back() {
    close(); setTree(undefined); setCards(new Map()); setCatalog(undefined);
  }
  async function open(id: string) {
    if (!user || busy) return;
    setBusy(true); setError("");
    try {
      const family = await readFamily(id);
      const result = await loadNpcs(user, undefined, family.members.map(m => m.id));
      if (!result.editsAvailable) throw new Error();
      setCards(new Map(result.records.map(n => [n.id, n])));
      setSaved(fingerprint(family)); setTree(family);
    } catch { setError("Não foi possível abrir essa família. Tente novamente."); }
    finally { setBusy(false); }
  }
  async function picker() {
    if (!gm || !user || busy) return;
    setTerm(""); setError("");
    if (!catalog) {
      setBusy(true);
      try {
        const result = await loadNpcs(user);
        if (!result.editsAvailable) throw new Error();
        setCatalog(result.records.sort(byName));
        setCards(new Map(result.records.map(n => [n.id, n])));
      } catch { setError("Não foi possível buscar os personagens."); return; }
      finally { setBusy(false); }
    }
    setModal("add");
  }
  async function persist(remove = false) {
    if (!gm || !tree || busy || (!remove && (!dirty || !tree.name.trim()))) return;
    if (remove && !confirm("Excluir esta família e seus vínculos? As fichas serão mantidas.")) return;
    setBusy(true); setError("");
    try {
      await saveFamily(tree, remove);
      const { id, accent } = tree, name = tree.name.trim();
      setList(rows => [...(rows || []).filter(f => f.id !== id), ...(remove ? [] : [{ id, name, accent }])]);
      if (remove) back();
      else {
        setSaved(fingerprint(tree)); setTree({ ...tree, name, revision: tree.revision+1 });
        close();
      }
    } catch (e) { setError(e instanceof Error && e.name === "Error" ? e.message : "Falha ao salvar a família."); }
    finally { setBusy(false); }
  }
  const notice = error && <p role="alert">{error}</p>;
  if (!tree) {
    const shown = list?.filter(f => matches(f.name, search)).sort(byName);
    return <main className="page kin">
      <div className="page-heading"><div><h1>Árvore genealógica</h1><p>Escolha uma família para ver seus integrantes.</p></div>
        {gm && list && <button className="primary" disabled={busy} onClick={() => {
          setSaved(""); setError(""); setTree({ id: crypto.randomUUID(), name: "", revision: 0, accent: "cyan", members: [], links: [] }); setModal("settings");
        }}><Plus/> Nova família</button>}
      </div>
      {notice}
      {!list && error && <button className="primary" onClick={() => { setError(""); setRetry(retry+1); }}>Tentar novamente</button>}
      {(!list && !error || busy) && <Loading/>}
      {list && !busy && <>
        <label className="kin-search"><Search/><input aria-label="Buscar família" type="search" value={search} placeholder="Buscar família" onChange={e => setSearch(e.target.value)}/><span>{shown?.length} / {list.length}</span></label>
        <div className="kin-grid">{shown?.map(f => <button style={tint(f.accent)} key={f.id} onClick={() => open(f.id)}>
          <Network/><span><small>Família</small>{f.name}</span><ChevronRight/>
        </button>)}</div>
        {!shown?.length && <div className="kin-empty"><Network/><h2>{list.length ? "Nenhum resultado" : "Nenhuma família cadastrada"}</h2>
          {gm && !list.length && <p>Crie a primeira família e conecte os personagens da campanha.</p>}</div>}
      </>}
    </main>;
  }
  const { members, links } = tree;
  const name = (id: string) => cards.get(id)?.name || "Indisponível";
  const options = members.map(m => <option key={m.id} value={m.id}>{name(m.id)}</option>);
  const choices = catalog?.filter(n => !members.some(m => m.id === n.id) && matches(n.name,term));
  const title = modal === "member" ? name(from) : modal === "settings" ? tree.revision ? "Editar família" : "Nova família" : modal === "add" ? "Adicionar personagens" : "Vínculos";
  return <main className="page kin" style={tint(tree.accent)}>
    <div className="kin-row">
      <button disabled={busy} onClick={() => { if (!dirty || confirm("Descartar alterações desta família?")) back(); }}><ArrowLeft/> Famílias</button>
      <h1>{tree.name || "Nova família"}</h1>
      {gm && <><button disabled={busy} onClick={() => setModal("settings")}><Settings/> Editar</button>
      <button className="primary" disabled={!tree.name.trim() || busy || !dirty} onClick={() => persist()}><Save/> {dirty ? "Salvar árvore" : "Salvo"}</button></>}
    </div>
    <div className="kin-row">
      <span>{members.length} integrante{members.length === 1 ? "" : "s"}</span>
      {gm && <button disabled={busy} onClick={picker}><UserPlus/> Adicionar personagem</button>}
      <button disabled={busy || members.length < 2} onClick={() => { setFrom(members[0].id); setTo(members[1].id); setModal("ties"); }}>Vínculos ({links.length})</button>
      {gm && <button disabled={busy || members.length < 2} onClick={() => {
        setTree({ ...tree, members: generations(members,links) }); setReset(reset+1);
      }}>Organizar gerações</button>}
    </div>
    {busy && <p role="status">Aguarde…</p>}
    {!modal && notice}
    <Board tree={tree} cards={cards} edit={gm && !busy && !modal} reset={reset} move={next => setTree({ ...tree, members: members.map(m => m.id === next.id ? next : m) })}
      link={(a,b) => { setFrom(a); setTo(b); setError(""); setModal("quick"); }}
      select={id => { if (!busy) { setFrom(id); setModal("member"); } }}/>
    <div className="kin-legend">{Object.values(kinds).map(([label,color,dash]) => <span key={label}><i style={{ borderColor: color, borderStyle: dash ? "dashed" : "solid" }}/>{label}</span>)}</div>
    <p>Arraste o fundo para navegar. Clique num retrato para ver os vínculos e a ficha. {gm && "Arraste o + até outro retrato para vincular ou toque no + e depois no destino. Mova os retratos e salve ao terminar."}</p>
    {modal && <Modal title={title} onClose={() => { if (!busy) { if (!tree.revision && modal === "settings" && !tree.name.trim() && !members.length) back(); else close(); } }}>
      <div className="kin-dialog">
        {modal === "settings" && gm && <>
          <label>Nome da família<input maxLength={60} placeholder="Ex. Valença" value={tree.name} onChange={e => setTree({ ...tree, name: e.target.value })}/></label>
          <label>Cor de destaque<select value={tree.accent} onChange={e => setTree({ ...tree, accent: e.target.value as NpcAccent })}>
            {Object.entries(npcAccents).map(([key,[label]]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <div className="kin-row"><Network color={npcAccents[tree.accent][1]}/>{tree.name}</div>
          <button className="primary" disabled={busy || !tree.name.trim()} onClick={close}>Continuar na árvore</button>
          {!!tree.revision && <button disabled={busy} onClick={() => persist(true)}>Excluir família</button>}
        </>}
        {modal === "add" && gm && <>
          <input type="search" aria-label="Buscar personagem" placeholder="Buscar personagem" value={term} onChange={e => setTerm(e.target.value)}/>
          <div className="kin-choices">{choices?.map(n => <button key={n.id} onClick={() => {
            const x = members.length ? Math.max(...members.map(m => m.x))+164 : 0;
            setTree({ ...tree, members: [...members,{ id:n.id, x, y:0 }] }); setReset(reset+1);
          }}><Plus/>{n.name}</button>)}{!choices?.length && "Nenhum outro personagem encontrado."}</div>
          <button className="primary" onClick={close}>Concluir · {members.length}</button>
        </>}
        {modal === "quick" && gm && <>
          <div className="kin-row"><span>{name(from)} → {name(to)}</span>
            <button onClick={() => { setFrom(to); setTo(from); setError(""); }}>⇄ Inverter</button>
          </div>
          {Object.entries(kinds).map(([type,[label,color]]) => <button key={type} onClick={() => {
            try { setTree(connect(tree,{ from, to, type: type as Kind })); close(); }
            catch (e) { if (e instanceof Error) setError(e.message); }
          }}><i style={{ borderTop: "3px solid "+color, width: 24 }}/>{label}</button>)}
        </>}
        {modal === "ties" && gm && <>
          <label>De<select value={from} onChange={e => setFrom(e.target.value)}>{options}</select></label>
          <label>Vínculo<select value={kind} onChange={e => setKind(e.target.value as Kind)}>{Object.entries(kinds).map(([k,[label]]) => <option value={k} key={k}>{label}</option>)}</select></label>
          <label>Para<select value={to} onChange={e => setTo(e.target.value)}>{options}</select></label>
          <button className="primary" disabled={from===to} onClick={() => {
            try { setTree(connect(tree,{ from, to, type: kind })); setError(""); }
            catch (e) { if (e instanceof Error) setError(e.message); }
          }}>Adicionar vínculo</button>
        </>}
        {notice}
        {(modal === "member" || modal === "ties") && <>
          {modal === "member" && cards.has(from) && <a href={"/aparicoes?personagem="+from} target="_blank" rel="noopener noreferrer">Abrir ficha ↗</a>}
          {links.filter(l => modal === "ties" || l.from === from || l.to === from).map(l => <div className="kin-row" key={[l.from,l.type,l.to].join("-")}>
            <span>{name(l.from)} · <b style={{color:kinds[l.type][1]}}>{kinds[l.type][0]}</b> · {name(l.to)}</span>
            {gm && <button onClick={() => setTree({ ...tree, links: links.filter(other => other !== l) })}>Desvincular</button>}
          </div>)}
          {modal === "member" && gm && <button onClick={() => {
            if (!confirm("Remover o integrante e seus vínculos desta família? A ficha será mantida.")) return;
            setTree({ ...tree, members: members.filter(m => m.id !== from), links: links.filter(l => l.from !== from && l.to !== from) }); close();
          }}>Remover da família</button>}
        </>}
      </div>
    </Modal>}
  </main>;
}
