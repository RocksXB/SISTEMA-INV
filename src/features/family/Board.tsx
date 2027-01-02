import { useLayoutEffect, useRef, useState } from "react";
import { Maximize, Minus, Plus, UserRound } from "lucide-react";
import { portraitSrc, type Npc } from "../../services/aparicoesService";
import { npcCardStatus } from "../aparicoes/npcStatus";
import { kinds, vertical, tieLabel, type Family, type Member, type Tie } from "./model";

type View = { x: number; y: number; scale: number };
type Drag = { pointer: number; x: number; y: number; start: View; member?: Member; moved: boolean; port: boolean };

function FamilyPortrait({ image }: { image?: string }) {
  const [failed, setFailed] = useState("");
  return image && failed !== image
    ? <img src={portraitSrc(image)} alt="" referrerPolicy="no-referrer" draggable={false} onError={() => setFailed(image)} />
    : <UserRound />;
}

function fit(members: Member[], el: HTMLElement): View {
  const xs = members.map(m => m.x), ys = members.map(m => m.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const w = el.clientWidth, h = el.clientHeight;
  if (!members.length) return { x: w/2, y: h/2, scale: 1 };
  const scale = Math.min(1, w/(right-left+180), h/(bottom-top+240));
  return { x: (w-(left+right)*scale)/2, y: (h-(top+bottom)*scale)/2, scale };
}

export default function Board({ tree, cards, edit, move, select, reset, link, inspect, inferredCount }: {
  inferredCount: number;
  inspect: (ties: Tie[]) => void;
  link: (from: string, to: string) => void;
  tree: Family; cards: Map<string, Npc>; edit: boolean; move: (m: Member) => void; select: (id: string) => void; reset: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [source, setSource] = useState("");
  const [wire, setWire] = useState<{ start: Member; x: number; y: number; target?: string }>();
  function cancel() {
    drag.current = null;
    setSource("");
    setWire(undefined);
  }
  useLayoutEffect(() => {
    if (!edit) cancel();
    function escape(e: KeyboardEvent) { if (e.key === "Escape") cancel(); }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [edit]);
  function activate(id: string, port: boolean) {
    if (edit && source) {
      if (source !== id) link(source, id);
      cancel();
    } else if (edit && port) setSource(id);
    else select(id);
  }
  function targetAt(x: number, y: number) {
    return document.elementFromPoint(x,y)?.closest<HTMLButtonElement>("button[data-id]")?.dataset.id;
  }
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const latest = useRef(tree.members);
  useLayoutEffect(() => { latest.current = tree.members; }, [tree.members]);
  useLayoutEffect(() => {
    const el = box.current!;
    const resize = new ResizeObserver(() => setView(fit(latest.current, el)));
    resize.observe(el);
    setView(fit(latest.current, el));
    return () => resize.disconnect();
  }, [reset]);
  function zoom(factor: number) {
    const el = box.current!, cx = el.clientWidth/2, cy = el.clientHeight/2;
    const scale = Math.max(.03, Math.min(2.5, view.scale * factor));
    setView({ scale, x: cx+(view.x-cx)*scale/view.scale, y: cy+(view.y-cy)*scale/view.scale });
  }
  const positions = new Map(tree.members.map(m => [m.id, m]));
  return <div className="kin-board">
    <div className="kin-viewport" ref={box}
      onPointerDown={e => {
        if (e.button !== 0 || drag.current) return;
        const target = (e.target as HTMLElement).closest("button");
        (target || e.currentTarget).setPointerCapture(e.pointerId);
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, start: view, moved: false,
          port: !!target?.classList.contains("kin-port"), member: positions.get(target?.dataset.id || "") };
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || d.pointer !== e.pointerId) return;
        const dx = e.clientX-d.x, dy = e.clientY-d.y;
        if (!d.moved && Math.hypot(dx,dy) < 5) return;
        d.moved = true;
        if (edit && d.member && d.port) {
          const rect = e.currentTarget.getBoundingClientRect();
          const target = targetAt(e.clientX,e.clientY);
          setSource("");
          setWire({ start: d.member, x: (e.clientX-rect.left-view.x)/view.scale, y: (e.clientY-rect.top-view.y)/view.scale,
            target: target !== d.member.id ? target : undefined });
        } else if (edit && d.member) move({ id: d.member.id, x: Math.round(d.member.x+dx/d.start.scale), y: Math.round(d.member.y+dy/d.start.scale) });
        else setView({ ...d.start, x: d.start.x+dx, y: d.start.y+dy });
      }}
      onPointerUp={e => {
        const d = drag.current;
        if (d?.pointer !== e.pointerId) return;
        drag.current = null;
        if (!d.moved && d.member) activate(d.member.id, d.port);
        else if (d.port && d.member && edit) {
          const id = targetAt(e.clientX,e.clientY);
          if (id && id !== d.member.id && positions.has(id)) link(d.member.id, id);
          cancel();
        } else if (!d.moved) {
          if (!source) {
            const hits = document.elementsFromPoint(e.clientX, e.clientY)
              .filter(el => el.hasAttribute("data-tie") && e.currentTarget.contains(el))
              .map(el => tree.links[Number(el.getAttribute("data-tie"))]);
            if (hits.length) inspect(hits);
          }
          cancel();
        }
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={e => { if (drag.current?.pointer === e.pointerId) cancel(); }}>
      {!tree.members.length && <p>{edit ? "Adicione personagens para montar a árvore." : "Esta família ainda não tem integrantes."}</p>}
      <div className="kin-plane" style={{ transform: "translate("+view.x+"px,"+view.y+"px) scale("+view.scale+")" }}>
        <svg width="1" height="1" aria-hidden="true">
          {tree.links.map((tie, i) => {
            const { from, to, type } = tie;
            const a = positions.get(from)!, b = positions.get(to)!;
            const [,color,dash] = kinds[type];
            const y = (a.y+b.y)/2, x = (a.x+b.x)/2;
            const path = vertical(type) ? Math.abs(a.y-b.y) < 165
              ? "M"+a.x+" "+a.y+" V"+(Math.min(a.y,b.y)-96)+" H"+b.x+" V"+b.y
              : "M"+a.x+" "+a.y+" V"+y+" H"+b.x+" V"+b.y
              : "M"+a.x+" "+a.y+" H"+x+" V"+b.y+" H"+b.x;
            const automatic = i < inferredCount;
            return <g key={i} className="kin-edge" fill="none">
              <path d={path} stroke={color} opacity={automatic ? .8 : 1} strokeWidth="2" strokeDasharray={automatic ? "3 4" : dash}/>
              <path data-tie={i} d={path} stroke="transparent" strokeWidth="18" vectorEffect="non-scaling-stroke" pointerEvents="stroke">
                <title>{cards.get(from)?.name} · {tieLabel(tie)} · {cards.get(to)?.name}{automatic ? " (automático)" : ""}</title>
              </path>
            </g>;
          })}
        </svg>
        {tree.members.map(m => {
          const npc = cards.get(m.id);
          const dead = npc && npcCardStatus(npc.fields, "") === "morto";
          const active = source === m.id || wire?.target === m.id || wire?.start.id === m.id;
          return <button key={m.id} data-id={m.id} className={"kin-node"+(dead ? " fallen" : "")+(active ? " kin-active" : "")}
            title={npc?.name} style={{ left: m.x, top: m.y }} onClick={e => { if (!e.detail) activate(m.id,false); }}>
            <FamilyPortrait image={npc?.image} />
            <strong>{npc?.name || "Indisponível"}</strong>
          </button>;
        })}
        {wire && <svg className="kin-wire" width="1" height="1" aria-hidden="true">
          <line x1={wire.start.x+54} y1={wire.start.y-44} x2={wire.x} y2={wire.y} stroke="var(--kin)" strokeDasharray="6 4" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
          <circle cx={wire.x} cy={wire.y} r={5/view.scale} fill="var(--kin)"/>
        </svg>}
        {edit && tree.members.length > 1 && tree.members.map(m => <button key={m.id} data-id={m.id}
          className="kin-port" aria-label={"Vincular "+(cards.get(m.id)?.name || "integrante")} aria-pressed={source===m.id}
          title="Arraste até outro retrato ou clique para vincular"
          style={{ left: m.x+54, top: m.y-44, transform: "translate(-50%,-50%) scale("+Math.min(1.6,1/view.scale)+")" }}
          onClick={e => { if (!e.detail) activate(m.id,true); }}><Plus/></button>)}
      </div>
    </div>
    {source && <button className="kin-cancel" onClick={cancel}>Escolha outro retrato · Cancelar ×</button>}
    <div className="kin-tools">
      <button aria-label="Afastar" onClick={() => zoom(.8)}><Minus/></button>
      <span>{Math.round(view.scale*100)}%</span>
      <button aria-label="Aproximar" onClick={() => zoom(1.25)}><Plus/></button>
      <button title="Enquadrar árvore" aria-label="Enquadrar árvore" onClick={() => setView(fit(tree.members, box.current!))}><Maximize/></button>
    </div>
  </div>;
}
