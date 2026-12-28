import { useEffect, useState, type CSSProperties } from "react";
import { Compass, Folder, FolderPlus, Images, MapPin, Pencil, Plus, Search, Trash2, ZoomIn } from "lucide-react";
import { CatalogOrder } from "../components/CatalogOrder";
import { ErrorState, Loading, Modal } from "../components/Ui";
import { npcAccents } from "../config/npcAccents";
import { useAuth } from "../features/auth/AuthContext";
import { MapEditor } from "../features/map/MapEditor";
import { normalizeNpcText, portraitSrc } from "../services/aparicoesService";
import { changeMap, watchMap } from "../services/mapService";
import { compareCatalogEntries, type CatalogSort } from "../utils/catalogSort";
import type { MapEntry } from "../utils/mapEntry";
import "./map.css";

const color = (item: MapEntry) => ({ "--ink": npcAccents[item.accent][1] } as CSSProperties);
const count = (n: number) => n === 1 ? "1 local" : n + " locais";

export default function MapPage() {
  const { user, profile } = useAuth();
  const [entries, setEntries] = useState<MapEntry[]>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (user) return watchMap(user, setEntries, () => setError(true));
  }, [user, retry]);
  if (error) return <main className="page"><ErrorState text="Não foi possível carregar o mapa." />
    <button className="primary" onClick={() => { setError(false); setRetry(retry+1); }}>Tentar novamente</button></main>;
  if (!entries || !user) return <Loading label="Carregando mapa…" />;
  return <MapCatalog entries={entries} gm={profile?.role === "admin"} save={(entry, photos) => changeMap(user, entry, photos)} />;
}

function Picture({ image, alt = "" }: { image: string; alt?: string }) {
  const [failed, setFailed] = useState("");
  return image && failed !== image ? <img src={portraitSrc(image)} alt={alt} loading="lazy" onError={() => setFailed(image)} />
    : <span className="atlas-placeholder"><Compass aria-hidden="true" /></span>;
}

function Gallery({ place }: { place: MapEntry }) {
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(false);
  const current = place.images[selected] || place.images[0];
  if (!current) return null;
  return <div className="atlas-gallery">
    <button className="atlas-hero" aria-label={zoom ? "Reduzir imagem" : "Ampliar imagem"} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
      <Picture image={current} alt={place.name} /><ZoomIn />
    </button>
    {place.images.length > 1 && <div className="atlas-strip">{place.images.map((image, i) =>
      <button key={image} aria-label={"Ver imagem " + (i+1)} aria-pressed={image === current}
        onClick={() => { setSelected(i); setZoom(false); }}><Picture image={image} /></button>)}</div>}
  </div>;
}

type Props = {
  entries: MapEntry[];
  gm: boolean;
  save: (entry: MapEntry, photos?: (Blob | string)[]) => Promise<void>;
};
function MapCatalog({ entries, gm, save }: Props) {
  const [folderId, setFolder] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<CatalogSort>("name");
  const [detailId, setDetail] = useState("");
  const [editor, setEditor] = useState<MapEntry>();
  const [removing, setRemoving] = useState<MapEntry>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ordered = [...entries].sort((a, b) => compareCatalogEntries(sort, a, b));
  const folders = ordered.filter(e => e.kind === "folder");
  const folderNames = new Map(folders.map(e => [e.id, e.name]));
  const folder = folders.find(e => e.id === folderId);
  const places = ordered.filter(e => e.kind === "place");
  const detail = places.find(e => e.id === detailId);
  const categories = (items: MapEntry[]) => [...new Set(items.map(e => e.category).filter(Boolean))].sort((a,b) => a.localeCompare(b, "pt-BR"));
  const scope = folder ? places.filter(e => e.folder === folder.id) : places;
  const filters = categories(scope);
  const active = filters.includes(category) ? category : "";
  const words = normalizeNpcText(search).trim().split(/\s+/).filter(Boolean);
  const matches = (e: MapEntry) => {
    const text = normalizeNpcText([e.name, e.category, folderNames.get(e.folder), e.description, ...e.fields.flat()].join(" "));
    return words.every(word => text.includes(word));
  };
  const filtered = scope.filter(matches);
  const visible = filtered.filter(e => !active || e.category === active);
  const showAll = !!active || words.length > 0;
  const cards = folder || showAll ? visible : visible.filter(e => !folderNames.has(e.folder));
  const visibleFolders = folder || active ? [] : folders.filter(matches);
  function browse(id = "") {
    setFolder(id);
    setCategory("");
    setSearch("");
    setDetail("");
  }
  function edit(item: MapEntry) {
    setEditor({ ...item, folder: folderNames.has(item.folder) ? item.folder : "" });
  }
  function create(kind: MapEntry["kind"]) {
    edit({ id: crypto.randomUUID(), kind, name: "", description: "", category: kind === "place" ? active : "",
      folder: kind === "place" ? folder?.id || "" : "", accent: folder?.accent ?? "cyan",
      images: [], fields: [], revision: 0, createdAt: 0 });
  }
  async function remove() {
    if (!removing || busy) return;
    setBusy(true);
    try {
      await save(removing);
      if (removing.kind === "folder") browse();
      setDetail("");
      setRemoving(undefined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível excluir.");
    } finally { setBusy(false); }
  }
  const controls = (item: MapEntry) => gm && <div className="atlas-actions">
    <button className="atlas-btn" onClick={() => edit(item)}><Pencil /> Editar {item.kind === "folder" ? "pasta" : "local"}</button>
    <button className="atlas-btn atlas-delete" aria-label={"Excluir " + item.name}
      onClick={() => { setError(""); setRemoving(item); }}><Trash2 /></button>
  </div>;
  return <main className="page atlas">
    <div className="page-heading atlas-heading">
      <div><h1>Mapa</h1><p>Locais da campanha</p></div>
      {gm && <div className="atlas-actions">
        {!folder && <button className="atlas-btn" onClick={() => create("folder")}><FolderPlus /> Nova pasta</button>}
        <button className="primary" onClick={() => create("place")}><Plus /> Novo local</button>
      </div>}
    </div>
    <div className="atlas-toolbar">
      <label className="atlas-search"><Search /><input type="search" aria-label="Buscar no mapa" placeholder={folder ? "Buscar nesta pasta" : "Buscar locais e pastas"}
        value={search} onChange={e => setSearch(e.target.value)} /></label>
      <CatalogOrder value={sort} onChange={setSort} />
    </div>
    {folder && <section className="atlas-folder" style={color(folder)}>
      <div><button className="atlas-back" onClick={() => browse()}>Mapa</button> / <Folder /> <strong>{folder.name}</strong>
        {folder.description && <p>{folder.description}</p>}</div>
      {controls(folder)}
    </section>}
    {!!scope.length && <nav className="atlas-filters" aria-label="Categorias de locais">
      <button aria-pressed={!active} onClick={() => setCategory("")}>{folder ? "Todos" : "Visão geral"} <span>{filtered.length}</span></button>
      {filters.map(name => <button key={name} aria-pressed={name === active} onClick={() => setCategory(active === name ? "" : name)}>
        {name} <span>{filtered.filter(e => e.category === name).length}</span></button>)}
    </nav>}
    {visibleFolders.length + cards.length > 0 ? <div className="atlas-grid">
      {visibleFolders.map(f => {
        const children = places.filter(p => p.folder === f.id);
        const covers = f.images.length ? f.images : children.flatMap(p => p.images.slice(0, 1)).slice(0, 4);
        return <button key={f.id} className="atlas-card atlas-group" style={color(f)} onClick={() => browse(f.id)}>
          <span className="atlas-mosaic" data-count={covers.length}>
            {covers.length ? covers.map(image => <Picture key={image} image={image} />) : <Folder />}
          </span>
          <span className="atlas-caption"><strong><Folder /> {f.name}</strong><small>{count(children.length)}</small></span>
        </button>;
      })}
      {cards.map(place => <button key={place.id} className="atlas-card atlas-place" style={color(place)} onClick={() => setDetail(place.id)}>
        <Picture image={place.images[0]} />
        {place.images.length > 1 && <span className="atlas-count"><Images />{place.images.length}</span>}
        <span className="atlas-caption"><span><MapPin /> Local</span><strong>{place.name}</strong>
          {place.category && <small>{place.category}</small>}
          {showAll && !folder && folderNames.has(place.folder) && <small><Folder /> {folderNames.get(place.folder)}</small>}
        </span>
      </button>)}
    </div> : <section className="atlas-empty panel">
      <Compass />
      <h2>{showAll ? "Nenhum resultado" : folder ? "Esta pasta está vazia" : "Nenhum local cadastrado"}</h2>
      {showAll ? <button className="atlas-btn" onClick={() => browse(folder?.id)}>Limpar filtros</button>
        : gm && <p>Use <b>Novo local</b> para adicionar o primeiro ponto de interesse.</p>}
    </section>}
    {detail && !editor && !removing && <Modal title={detail.name} className="atlas-modal atlas-detail" onClose={() => setDetail("")}>
      <Gallery place={detail} />
      <section style={color(detail)}>
        <div className="atlas-meta"><MapPin /> {detail.category || "Local"}
          {folderNames.has(detail.folder) && <button className="atlas-back" onClick={() => browse(detail.folder)}><Folder /> {folderNames.get(detail.folder)}</button>}
        </div>
        {detail.description && <p>{detail.description}</p>}
        <dl>{detail.fields.map(([label, value], i) => <div key={i}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {controls(detail)}
      </section>
    </Modal>}
    {gm && editor && <MapEditor initial={editor} folders={folders} categories={categories(places)} onClose={() => setEditor(undefined)}
      onSave={async (entry, photos) => {
        await save(entry, photos);
        setEditor(undefined);
        browse(entry.kind === "folder" ? entry.id : entry.folder);
        if (entry.kind === "place") setDetail(entry.id);
      }} />}
    {gm && removing && <Modal title={removing.kind === "folder" ? "Excluir pasta" : "Excluir local"} className="atlas-modal"
      onClose={() => { if (!busy) setRemoving(undefined); }}>
      <p>Excluir <strong>{removing.name}</strong>?</p>
      <p>{removing.kind === "folder" ? "Os locais serão mantidos na página principal do mapa." : "As imagens e as informações deste local serão removidas."}</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="atlas-actions"><button className="atlas-btn" disabled={busy} onClick={() => setRemoving(undefined)}>Cancelar</button>
        <button className="danger" disabled={busy} onClick={remove}>Excluir</button></div>
    </Modal>}
  </main>;
}
