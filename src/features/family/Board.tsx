import { useLayoutEffect, useRef, useState } from "react";
import { Maximize, Minus, Plus, UserRound } from "lucide-react";
import { portraitSrc, type Npc } from "../../services/aparicoesService";
import { npcCardStatus } from "../aparicoes/npcStatus";
import { kinds, vertical, type Family, type Member } from "./model";

type View = { x: number; y: number; scale: number };
type Drag = { pointer: number; x: number; y: number; start: View; member?: Member; moved: boolean };

function fit(members: Member[], el: HTMLElement): View {
  const xs = members.map(m => m.x), ys = members.map(m => m.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const w = el.clientWidth, h = el.clientHeight;
  if (!members.length) return { x: w/2, y: h/2, scale: 1 };
  const scale = Math.min(1, w/(right-left+180), h/(bottom-top+240));
  return { x: (w-(left+right)*scale)/2, y: (h-(top+bottom)*scale)/2, scale };
}

export default function Board({ tree, cards, edit, move, select, reset }: {
  tree: Family; cards: Map<string, Npc>; edit: boolean; move: (m: Member) => void; select: (id: string) => void; reset: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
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
        drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, start: view, moved: false, member: positions.get(target?.dataset.id || "") };
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || d.pointer !== e.pointerId) return;
        const dx = e.clientX-d.x, dy = e.clientY-d.y;
        if (!d.moved && Math.hypot(dx,dy) < 5) return;
        d.moved = true;
        if (edit && d.member) move({ id: d.member.id, x: Math.round(d.member.x+dx/d.start.scale), y: Math.round(d.member.y+dy/d.start.scale) });
        else setView({ ...d.start, x: d.start.x+dx, y: d.start.y+dy });
      }}
      onPointerUp={e => {
        const d = drag.current;
        if (d?.pointer !== e.pointerId) return;
        drag.current = null;
        if (!d.moved && d.member) select(d.member.id);
      }}
      onPointerCancel={() => { drag.current = null; }}>
      {!tree.members.length && <p>{edit ? "Adicione personagens para montar a árvore." : "Esta família ainda não tem integrantes."}</p>}
      <div className="kin-plane" style={{ transform: "translate("+view.x+"px,"+view.y+"px) scale("+view.scale+")" }}>
        <svg width="1" height="1" aria-hidden="true">
          {tree.links.map(({ from, to, type }) => {
            const a = positions.get(from)!, b = positions.get(to)!;
            const [,color,dash] = kinds[type];
            const y = (a.y+b.y)/2, x = (a.x+b.x)/2;
            const path = vertical(type) ? Math.abs(a.y-b.y) < 165
              ? "M"+a.x+" "+a.y+" V"+(Math.min(a.y,b.y)-96)+" H"+b.x+" V"+b.y
              : "M"+a.x+" "+a.y+" V"+y+" H"+b.x+" V"+b.y
              : "M"+a.x+" "+a.y+" H"+x+" V"+b.y+" H"+b.x;
            return <path key={[from,to,type].join("-")} d={path} stroke={color} strokeWidth="2" fill="none" strokeDasharray={dash}/>;
          })}
        </svg>
        {tree.members.map(m => {
          const npc = cards.get(m.id);
          const dead = npc && npcCardStatus(npc.fields, "") === "morto";
          return <button key={m.id} data-id={m.id} className={"kin-node"+(dead ? " fallen" : "")}
            title={npc?.name} style={{ left: m.x, top: m.y }} onClick={e => { if (!e.detail) select(m.id); }}>
            {npc?.image ? <img src={portraitSrc(npc.image)} alt="" draggable={false}/> : <UserRound/>}
            <strong>{npc?.name || "Indisponível"}</strong>
          </button>;
        })}
      </div>
    </div>
    <div className="kin-tools">
      <button aria-label="Afastar" onClick={() => zoom(.8)}><Minus/></button>
      <span>{Math.round(view.scale*100)}%</span>
      <button aria-label="Aproximar" onClick={() => zoom(1.25)}><Plus/></button>
      <button title="Enquadrar árvore" aria-label="Enquadrar árvore" onClick={() => setView(fit(tree.members, box.current!))}><Maximize/></button>
    </div>
  </div>;
}
