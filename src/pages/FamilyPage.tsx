import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { kinship } from "../features/family/kinship";
import { ArrowLeft, ChevronRight, Network, Plus, Save, Search, Settings, UserPlus } from "lucide-react";
import { Loading, Modal } from "../components/Ui";
import { useAuth } from "../features/auth/AuthContext";
import { npcAccents, npcAccentInk, type NpcAccent } from "../config/npcAccents";
import { loadNpcs, normalizeNpcText, refreshPortraitSession, type Npc } from "../services/aparicoesService";
import { listFamilies, readFamily, saveFamily } from "../services/familyService";
import { connect, encode, generations, groups, kindKeys, kinds, tieLabel, type Family, type Kind, type Summary, type Tie } from "../features/family/model";
import Board from "../features/family/Board";
import "./family.css";

const tint = (accent: NpcAccent) => ({ "--kin": npcAccentInk(accent) } as CSSProperties);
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
  const [modal, setModal] = useState<"settings"|"add"|"member"|"ties"|"quick"|"edge"|"overlap">();
  const [hits, setHits] = useState<Tie[]>([]);
  const [custom, setCustom] = useState("");
  const [filter, setFilter] = useState("");
  const [term, setTerm] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<Kind>("parent");
  const [reset, setReset] = useState(0);
  const dirty = !!tree && fingerprint(tree) !== saved;
  const hasImages = !!tree?.members.length;
  const [automatic, setAutomatic] = useState(true);
  const [extended, setExtended] = useState(false);
  const manual = tree?.links;
  const { visible, inferred } = useMemo(() => kinship(manual || [], automatic, extended), [manual, automatic, extended]);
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

  function close() { setModal(undefined); setError(""); setHits([]); setCustom(""); setFilter(""); }
  function inspect(ties: Tie[]) {
    setError("");
    setHits(ties);
    if (ties.length > 1) { setModal("overlap"); return; }
    const tie = ties[0];
    setFrom(tie.from); setTo(tie.to); setKind(tie.type); setCustom(tie.label || "");
    setModal("edge");
  }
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
  const derived = modal === "edge" && inferred.includes(hits[0]);
  const title = modal === "edge" ? derived ? "Vínculo automático" : gm ? "Editar vínculo" : "Vínculo" : modal === "overlap" ? "Escolha o vínculo" : modal === "member" ? name(from) : modal === "settings" ? tree.revision ? "Editar família" : "Nova família" : modal === "add" ? "Adicionar personagens" : "Vínculos";
  const describe = (l: Tie) => <>{name(l.from)} · <b style={{color:kinds[l.type][1]}}>{tieLabel(l)}</b> · {name(l.to)} {!links.includes(l) && <small>Automático</small>}</>;
  const labelField = <label>Nome do vínculo<input maxLength={60} placeholder="Ex. Irmãos de juramento" value={custom} onChange={e => setCustom(e.target.value)}/></label>;
  const kindField = <>
    <label>Vínculo<select value={kind} onChange={e => { setKind(e.target.value as Kind); setError(""); }}>
      {groups.map(group => <optgroup key={group} label={group}>
        {kindKeys.filter(k => kinds[k][3] === group).map(k => <option value={k} key={k}>{kinds[k][0]}</option>)}
      </optgroup>)}
    </select></label>
    {kind === "custom" && labelField}
  </>;
  function applyTie(type: Kind) {
    if (!gm || !tree) return;
    try {
      setTree(connect(tree, { from, to, type, label: custom }, modal === "edge" && !derived ? hits[0] : undefined));
      if (modal === "ties") { setError(""); setCustom(""); }
      else close();
    } catch (e) { if (e instanceof Error) setError(e.message); }
  }
  const legend = new Map(visible.map(l => [tieLabel(l), kinds[l.type]]));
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
      <button disabled={busy || members.length < 2} onClick={() => { setFrom(members[0].id); setTo(members[1].id); setModal("ties"); }}>Vínculos ({links.length+inferred.length})</button>
      {gm && <button disabled={busy || members.length < 2} onClick={() => {
        setTree({ ...tree, members: generations(members,links) }); setReset(reset+1);
      }}>Organizar gerações</button>}
    </div>
    <div className="kin-row kin-filters" role="group" aria-label="Exibição da árvore">
      <button aria-pressed={automatic} onClick={() => setAutomatic(!automatic)}>Vínculos automáticos</button>
      <button aria-pressed={extended} onClick={() => setExtended(!extended)}>Família estendida</button>
      <span>{extended ? "Avós, tios, primos e parentes por afinidade visíveis" : "Principais vínculos"} · {inferred.length} automáticos</span>
    </div>
    {busy && <p role="status">Aguarde…</p>}
    {!modal && notice}
    <Board tree={{...tree, links:visible}} inferredCount={inferred.length} cards={cards} edit={gm && !busy && !modal} reset={reset} move={next => setTree({ ...tree, members: members.map(m => m.id === next.id ? next : m) })}
      inspect={inspect} link={(a,b) => { setFrom(a); setTo(b); setError(""); setModal("quick"); }}
      select={id => { if (!busy) { setFrom(id); setModal("member"); } }}/>
    <div className="kin-legend">{Array.from(legend, ([label,[,color,dash]]) => <span key={label}><i style={{ borderColor: color, borderStyle: dash ? "dashed" : "solid" }}/>{label}</span>)}</div>
    {!!visible.length && <p>Clique na linha para consultar o vínculo. {gm && "Você pode editar os manuais ou tornar um automático manual."}</p>}
    <p>Arraste o fundo para navegar. Clique num retrato para ver os vínculos e a ficha. {gm && "Arraste o + até outro retrato para vincular ou toque no + e depois no destino. Mova os retratos e salve ao terminar."}</p>
    {modal && <Modal title={title} onClose={() => { if (!busy) { if (!tree.revision && modal === "settings" && !tree.name.trim() && !members.length) back(); else close(); } }}>
      <div className="kin-dialog">
        {modal === "settings" && gm && <>
          <label>Nome da família<input maxLength={60} placeholder="Ex. Valença" value={tree.name} onChange={e => setTree({ ...tree, name: e.target.value })}/></label>
          <label>Cor de destaque<select value={tree.accent} onChange={e => setTree({ ...tree, accent: e.target.value as NpcAccent })}>
            {Object.entries(npcAccents).map(([key,[label]]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <div className="kin-row"><Network color={npcAccentInk(tree.accent)}/>{tree.name}</div>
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
        {modal === "overlap" && hits.map((l,i) => <button key={i} onClick={() => inspect([l])}><span>{describe(l)}</span></button>)}
        {modal === "edge" && !gm && <span>{describe(hits[0])}</span>}
        {derived && gm && <p>Calculado a partir dos vínculos da família. Ao tornar manual, o vínculo escolhido passa a ter prioridade e deixa de ser recalculado.</p>}
        {(modal === "quick" || modal === "edge") && gm && <>
          <div className="kin-row"><span>{name(from)} → {name(to)}</span>
            <button onClick={() => { setFrom(to); setTo(from); setError(""); }}>⇄ Inverter</button>
          </div>
        </>}
        {modal === "edge" && gm && <>
          {kindField}
          <button className="primary" onClick={() => applyTie(kind)}>{derived ? "Tornar manual" : "Aplicar alteração"}</button>
          {!derived && <button className="kin-delete" onClick={() => {
            if (!confirm("Excluir o vínculo “"+tieLabel(hits[0])+"” entre "+name(hits[0].from)+" e "+name(hits[0].to)+"?")) return;
            setTree({ ...tree, links: links.filter(l => l !== hits[0]) }); close();
          }}>Excluir vínculo</button>}
        </>}
        {modal === "quick" && gm && <>
          <input type="search" aria-label="Buscar vínculo" placeholder="Buscar vínculo ou categoria" value={filter} onChange={e => setFilter(e.target.value)}/>
          <div className="kin-kinds">
            {groups.map(group => {
              const keys = kindKeys.filter(k => kinds[k][3] === group && k !== "custom" && matches(group+" "+kinds[k][0],filter));
              return keys.length > 0 && <section key={group}><h3>{group}</h3>
                {keys.map(k => <button key={k} onClick={() => applyTie(k)}>
                  <i style={{ borderTop: "3px solid "+kinds[k][1], width: 20 }}/>{kinds[k][0]}</button>)}
              </section>;
            })}
            <section>{labelField}<button disabled={!custom.trim()} onClick={() => applyTie("custom")}>Criar vínculo personalizado</button></section>
          </div>
        </>}
        {modal === "ties" && gm && <>
          <label>De<select value={from} onChange={e => setFrom(e.target.value)}>{options}</select></label>
          {kindField}
          <label>Para<select value={to} onChange={e => setTo(e.target.value)}>{options}</select></label>
          <button className="primary" disabled={from===to} onClick={() => applyTie(kind)}>Adicionar vínculo</button>
        </>}
        {notice}
        {(modal === "member" || modal === "ties") && <>
          {modal === "member" && cards.has(from) && <a href={"/aparicoes?personagem="+from} target="_blank" rel="noopener noreferrer">Abrir ficha ↗</a>}
          {[...links,...inferred].filter(l => modal === "ties" || l.from === from || l.to === from).map((l,i) => <div className="kin-row" key={i}>
            <span>{describe(l)}</span>
            {gm && <button onClick={() => inspect([l])}>{links.includes(l) ? "Editar vínculo" : "Ver automático"}</button>}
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
