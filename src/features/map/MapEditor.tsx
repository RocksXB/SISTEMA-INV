import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, Link2, Plus, Star, X } from "lucide-react";
import { Modal } from "../../components/Ui";
import { npcAccents, type NpcAccent } from "../../config/npcAccents";
import { fetchNpcImage, normalizeNpcText } from "../../services/aparicoesService";
import { mapPictureSrc } from "../../services/mapService";
import { maxImages, maxMapImageUrlLength, normalizeMapImageUrl, type MapEntry } from "../../utils/mapEntry";
import type { MapTree } from "../../utils/mapTree";
import { portraitSourceLimit, prepareNpcPortrait } from "../aparicoes/portraitCompression";

type Picture = string | Blob;
function Preview({ picture }: { picture: Picture }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (typeof picture === "string") return;
    const src = URL.createObjectURL(picture);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [picture]);
  const src = typeof picture === "string" ? mapPictureSrc(picture) : url;
  return src && failed !== src
    ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)} />
    : <div className="atlas-preview-error">{failed === src && src ? "Imagem indisponível" : "Carregando…"}</div>;
}

type Props = {
  initial: MapEntry;
  tree: MapTree;
  categories: string[];
  onClose: () => void;
  onSave: (entry: MapEntry, photos: Picture[]) => Promise<void>;
};
export function MapEditor({ initial, tree, categories, onClose, onSave }: Props) {
  const [entry, setEntry] = useState(initial);
  const [photos, setPhotos] = useState<Picture[]>(initial.images);
  const [compress, setCompress] = useState(true);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const folder = entry.kind === "folder";
  const destinations = tree.destinations(entry.id);
  const missing = !!entry.folder && !destinations.some(f => f.id === entry.folder);
  const title = folder ? (entry.revision ? "Editar pasta" : "Nova pasta") : (entry.revision ? "Editar local" : "Novo local");
  const limit = folder ? 1 : maxImages;
  const patch = (value: Partial<MapEntry>) => setEntry(old => ({ ...old, ...value }));
  function updateField(index: number, pair: [string, string]) {
    patch({ fields: entry.fields.map((item, i) => i === index ? pair : item) });
  }

  async function prepare(files: Blob[]) {
    const prepared: Blob[] = [];
    if (files.length + photos.length > limit) throw Error("Limite de " + limit + (folder ? " capa." : " imagens por local."));
    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) throw Error("Use JPG, PNG, WebP ou GIF.");
      prepared.push(await prepareNpcPortrait(file, compress, 1920));
    }
    return prepared;
  }
  async function add(files?: Blob[]) {
    setBusy("Preparando imagens…");
    setError("");
    try {
      const prepared = await prepare(files ?? [await fetchNpcImage(link, portraitSourceLimit(compress))]);
      setPhotos([...photos, ...prepared]);
      if (!files || photos.length + prepared.length === limit) setLink("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível adicionar a imagem.");
    } finally { setBusy(""); }
  }
  function externalLink(): string {
    const url = normalizeMapImageUrl(link);
    if (!url) throw Error("Informe um link HTTPS direto de uma imagem ou GIF.");
    if (photos.length >= limit) throw Error("Limite de " + limit + (folder ? " capa." : " imagens por local."));
    if (photos.includes(url)) throw Error("Esta imagem já está na galeria.");
    return url;
  }
  function addExternal() {
    setError("");
    try {
      setPhotos([...photos, externalLink()]);
      setLink("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Link inválido.");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !entry.name.trim()) return;
    if (missing) { setError("Escolha uma pasta disponível."); return; }
    if (folder && tree.folders.some(f => f.id !== entry.id && tree.parent(f) === entry.folder &&
      normalizeNpcText(f.name) === normalizeNpcText(entry.name.trim()))) {
      setError("Já existe uma pasta com esse nome neste destino."); return;
    }
    if (entry.fields.some(([label]) => !label.trim())) { setError("Dê um nome a cada campo."); return; }
    setBusy("Salvando…");
    setError("");
    try {
      const extra = link.trim() ? [externalLink()] : [];
      await onSave({ ...entry, name: entry.name.trim(), category: entry.category.trim() }, [...photos, ...extra]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar.");
    } finally { setBusy(""); }
  }

  return <Modal title={title} className="atlas-modal atlas-edit" onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={submit}>
      <div className="atlas-scroll"><fieldset disabled={!!busy} className="atlas-inputs">
        <label>Nome<input value={entry.name} required maxLength={120} placeholder={folder ? "Ex. Cidades costeiras" : "Ex. Baía de Ferro"}
          onChange={e => patch({ name: e.target.value })} /></label>
        <div className={folder ? undefined : "atlas-pair"}>
          <label>{folder ? "Pasta superior" : "Pasta"}<select value={entry.folder} onChange={e => patch({ folder: e.target.value })}>
            <option value="">Mapa (raiz)</option>
            {missing && <option value={entry.folder} disabled>Escolha outro destino</option>}
            {destinations.map(f => <option value={f.id} key={f.id}>{f.label}</option>)}
          </select></label>
          {!folder && <label>Categoria<input list="map-categories" maxLength={60} value={entry.category}
            onChange={e => patch({ category: e.target.value })} placeholder="Ex. Cidade, templo, base" /></label>}
          <datalist id="map-categories">{categories.map(category => <option key={category} value={category} />)}</datalist>
        </div>
        <div className="atlas-colors" role="group" aria-label="Cor de destaque">
          <span>Cor de destaque</span>
          {(Object.keys(npcAccents) as NpcAccent[]).map(color => <button key={color} type="button"
            aria-label={npcAccents[color][0]} title={npcAccents[color][0]} aria-pressed={entry.accent === color}
            style={{ background: npcAccents[color][1] }} onClick={() => patch({ accent: color })} />)}
        </div>
        <section className="atlas-photos">
          <strong>{folder ? "Capa da pasta" : "Galeria · " + photos.length + " de " + limit}</strong>
          <small>{folder ? "Sem capa, a pasta mostra um mosaico dos locais." : "A primeira imagem é a capa. Use a estrela para trocar."}</small>
          {photos.length > 0 && <div className="atlas-strip">{photos.map((photo, i) =>
            <div key={i}><Preview picture={photo} />
              {i === 0 ? <span>Capa</span> : <button type="button" aria-label={"Usar imagem " + (i+1) + " como capa"}
                onClick={() => setPhotos([photo, ...photos.filter((_, j) => i !== j)])}><Star /></button>}
              <button type="button" aria-label={"Remover imagem " + (i+1)}
                onClick={() => setPhotos(photos.filter((_, j) => i !== j))}><X /></button>
            </div>)}</div>}
          {photos.length < limit && <>
            <div className="atlas-pair">
              <label className="atlas-file"><ImagePlus /> {folder ? "Enviar capa" : "Enviar imagens"}
                <input type="file" aria-label="Enviar imagens" multiple={!folder} accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={e => { const files = Array.from(e.target.files || []); e.target.value = ""; if (files.length) void add(files); }} />
              </label>
              <select aria-label="Qualidade das próximas imagens" value={compress ? "auto" : "original"}
                onChange={e => setCompress(e.target.value === "auto")}>
                <option value="auto">Comprimir automaticamente</option><option value="original">Manter original</option>
              </select>
            </div>
            <div className="atlas-link-entry">
              <input type="url" value={link} maxLength={maxMapImageUrlLength}
                placeholder="Link direto da imagem ou GIF (https://…)" aria-label="Link da imagem"
                onChange={e => setLink(e.target.value)} />
              <div className="atlas-actions">
                <button className="atlas-btn atlas-link-direct" type="button" disabled={!link.trim()} onClick={addExternal}><Link2 /> Usar link</button>
                <button className="atlas-btn" type="button" disabled={!link.trim()} onClick={() => void add()} title="Cria uma cópia no armazenamento do sistema">Importar cópia</button>
              </div>
              <small>Usar link mantém a imagem no site de origem (sem ocupar R2). No Imgur, copie o endereço direto da imagem ou GIF, não o álbum.</small>
            </div>
            <small>Envio de arquivo ou importação: {compress ? "até 24 MB por arquivo antes da compressão. Animações até 8 MB." : "até 8 MB por arquivo."} Até 16 MB por envio.</small>
          </>}
        </section>
        <label>Descrição<textarea rows={folder ? 3 : 5} maxLength={16000} value={entry.description}
          onChange={e => patch({ description: e.target.value })} placeholder={folder ? "Sobre esta coleção de locais" : "História, ambiente, pontos de interesse…"} /></label>
        {!folder && <>
          {entry.fields.map(([label, value], i) => <div className="atlas-line atlas-field" key={i}>
            <input aria-label={"Nome do campo " + (i+1)} required placeholder="Ex. População" maxLength={80}
              value={label} onChange={e => updateField(i, [e.target.value, value])} />
            <textarea aria-label={"Valor do campo " + (i+1)} maxLength={1000} rows={1} placeholder="Informação"
              value={value} onChange={e => updateField(i, [label, e.target.value])} />
            <button type="button" className="atlas-btn" aria-label="Remover campo"
              onClick={() => patch({ fields: entry.fields.filter((_, j) => j !== i) })}><X /></button>
          </div>)}
          <button type="button" className="atlas-btn" disabled={entry.fields.length >= 20}
            onClick={() => patch({ fields: [...entry.fields, ["", ""]] })}><Plus /> Adicionar campo</button>
        </>}
      </fieldset></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <footer className="atlas-actions">
        <button type="button" disabled={!!busy} className="atlas-btn" onClick={onClose}>Cancelar</button>
        <button className="primary" disabled={!!busy || !entry.name.trim()}>{busy || (folder ? "Salvar pasta" : "Salvar local")}</button>
      </footer>
    </form>
  </Modal>;
}
