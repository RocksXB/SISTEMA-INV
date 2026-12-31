// Continuous, time-based effects. No animated sprites, borders or fixed frame loops.
const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x);
const hash=n=>fract(Math.sin(n*127.1+311.7)*43758.5453123);
const themes={
 gold:{rgb:[233,174,71],light:[255,232,170],white:[255,253,231]},
 red:{rgb:[220,33,55],light:[255,104,94],white:[255,218,184]},
 violet:{rgb:[143,66,220],light:[246,145,235],white:[255,225,255]}
};
const rgba=(c,a)=>'rgba('+c.join(',')+','+clamp(a)+')';
function bloom(c,x,y,rx,ry,tint,strength){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(tint,strength));g.addColorStop(.38,rgba(tint,strength*.51));g.addColorStop(.75,rgba(tint,strength*.13));g.addColorStop(1,rgba(tint,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function curve(a,b,c,d){return s=>{let r=1-s;return [r*r*r*a[0]+3*r*r*s*b[0]+3*r*s*s*c[0]+s*s*s*d[0],r*r*r*a[1]+3*r*r*s*b[1]+3*r*s*s*c[1]+s*s*s*d[1]]}}
function track(fn,n=40){let v=[];for(let k=0;k<=n;k++)v.push(fn(k/n));return v}
function trace(c,pts,offset=0){
 c.beginPath();for(let k=0;k<pts.length;k++){let p=pts[k],x=p[0],y=p[1];if(offset){let a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;x+=-dy/l*offset;y+=dx/l*offset}k?c.lineTo(x,y):c.moveTo(x,y)}
}
function alongGradient(c,pts,P,alpha,hue=P.rgb){
 const start=pts[0],end=pts.at(-1),g=c.createLinearGradient(...start,...end);g.addColorStop(0,rgba(hue,0));g.addColorStop(.18,rgba(hue,alpha*.48));g.addColorStop(.48,rgba(P.light,alpha));g.addColorStop(.76,rgba(hue,alpha*.65));g.addColorStop(1,rgba(hue,0));return g
}
function filament(c,pts,width,P,alpha,hot=false){
 c.save();c.lineCap='round';c.lineJoin='round';
 trace(c,pts);c.strokeStyle=alongGradient(c,pts,P,alpha*.10);c.lineWidth=width*6.2;c.stroke();
 trace(c,pts);c.strokeStyle=alongGradient(c,pts,P,alpha*.24);c.lineWidth=width*2.4;c.stroke();
 trace(c,pts);c.strokeStyle=alongGradient(c,pts,P,alpha,hot?P.white:P.light);c.lineWidth=width;c.stroke();c.restore()
}
function silk(c,fn,width,P,alpha,twist=0){
 const pts=track(fn,35),left=[],right=[];
 for(let i=0;i<pts.length;i++){
  const s=i/(pts.length-1),a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],p=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
  const taper=Math.pow(Math.sin(Math.PI*s),1.2),wave=.6+.4*Math.sin(s*TAU*1.4+twist);
  const d=width*taper*(.55+.45*wave);
  left.push([p[0]-dy/len*d,p[1]+dx/len*d]);right.push([p[0]+dy/len*d*.55,p[1]-dx/len*d*.55])
 }
 c.save();c.beginPath();left.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));right.reverse().forEach(p=>c.lineTo(...p));c.closePath();
 const gradient=alongGradient(c,pts,P,alpha);c.fillStyle=gradient;c.fill();c.restore();
 filament(c,pts,.65,P,alpha*.8,true);
 for(let i=1;i<=3;i++){c.save();trace(c,pts,(i-2)*width*.19);c.strokeStyle=alongGradient(c,pts,P,alpha*.23);c.lineWidth=.5;c.stroke();c.restore()}
}
function star(c,x,y,r,P,alpha,kind=0,angle=0){
 if(alpha<.03)return;
 c.save();c.translate(x,y);c.rotate(angle);const hot=rgba(P.white,alpha);
 if(kind===1){
  const g=c.createRadialGradient(0,0,0,0,0,r*4);g.addColorStop(0,rgba(P.light,alpha*.5));g.addColorStop(1,rgba(P.rgb,0));c.fillStyle=g;c.fillRect(-r*4,-r*4,r*8,r*8);
  c.fillStyle=hot;c.beginPath();c.moveTo(0,-r*2.8);c.quadraticCurveTo(r*.2,-r*.2,r*1.9,0);c.quadraticCurveTo(r*.21,r*.19,0,r*2.8);c.quadraticCurveTo(-r*.2,r*.2,-r*1.9,0);c.quadraticCurveTo(-r*.2,-r*.2,0,-r*2.8);c.fill();
 } else if(kind===2){c.fillStyle=rgba(P.light,alpha*.7);c.beginPath();c.moveTo(-r*1.9,0);c.quadraticCurveTo(0,-r*1.4,r*1.8,0);c.quadraticCurveTo(0,r*1.1,-r*1.9,0);c.fill();}
 else {c.fillStyle=hot;c.beginPath();c.arc(0,0,r,0,TAU);c.fill()}
 c.restore();
}
function elliptical(w,h,t,a0,span,extra,angle){
 const rx=w*.53+extra,ry=h*.52+extra*.64,cc=Math.cos(angle),ss=Math.sin(angle),cx=w*.5,cy=h*.5;
 return s=>{const a=a0+span*s+t*.19,x=rx*Math.cos(a),y=ry*Math.sin(a);return[cx+x*cc-y*ss,cy+x*ss+y*cc]}
}
function gold(c,w,h,t,P,I){
 bloom(c,w*.84,-5,100,43,P.rgb,.22*I);bloom(c,w*.07,h-6,65,65,P.rgb,.19*I);bloom(c,w+2,h*.37,32,104,P.light,.12*I);
 // Tilted orbital filaments, each with different period/rotation.
 for(let j=0;j<4;j++){
  const phase=j*1.42+Math.sin(t*.31+j)*.21,fn=elliptical(w,h,t*(j%2?-.75:1),phase,Math.PI*.78,12+j*3,-.34+.07*j);
  filament(c,track(fn),j===0?1.3:.6,P,(j===0?.9:.56)*I,true)
 }
 // Slow, luminous nebula arcs stay anchored to two different corners.
 const f=curve([w*.36,-5],[w*.79,-44+6*Math.sin(t*.7)],[w+40,-16],[w+12,h*.35]);
 silk(c,f,8,P,.47*I,t*.60);
 const f2=curve([w*.55,h+10],[w*.2,h+36],[ -36,h*.88],[-5,h*.51]);silk(c,f2,6,P,.40*I,t*.6);
 for(let j=0;j<3;j++){
  const theta=t*.45+j*TAU/3, e=elliptical(w,h,0,theta,.22,16,-.28);
  const pts=track(e,16),pos=pts.at(-1),[x,y]=pos;
  filament(c,pts,1.2,P,.55*I,true);
  if(!(x>2&&x<w-2&&y>2&&y<h-2))star(c,x,y,2.6,P,.85*I,1,theta);
 }
 for(let i=0;i<42;i++){
  const a=hash(i*5.3)*TAU+t*(.045+hash(i*8.3)*.10),rx=w*.54+6+27*hash(i*6.2),ry=h*.54+5+18*hash(i*2.8);
  const x=w/2+Math.cos(a)*rx,y=h/2+Math.sin(a)*ry,tw=.28+.72*Math.pow(Math.sin(t*(.8+hash(i)*1.8)+i*4.7),2);
  if(x>1&&x<w-1&&y>1&&y<h-1)continue;
  star(c,x,y,.55+hash(i*12.1)*1.15,P,tw*.73*I,i%7===0?1:0)
 }
}
function red(c,w,h,t,P,I){
 bloom(c,3,h*.69,60,115,P.rgb,.21*I);bloom(c,w+1,h*.30,59,115,P.rgb,.26*I);bloom(c,w*.83,-6,92,52,P.rgb,.23*I);bloom(c,w*.12,h+1,91,37,P.rgb,.13*I);
 // Long, asymmetric flame wisps rise like burning incense, not a uniform border.
 for(let j=0;j<6;j++){
  const side=j%2?1:-1,edge=side<0?0:w,offset=3+(j%3)*5,phase=t*(.85+hash(j+10)*.35)+j*1.53;
  const low=.90-(j>>1)*.19,high=.13-(j>>1)*.075;
  const fn=s=>{
   const y=h*(low+(high-low)*s)+12*Math.sin(s*3.5+phase)*s;
   const out=offset+Math.sin(Math.PI*s)*(8+8*Math.sin(phase+s*5))+3*Math.sin(s*15-phase)*Math.sin(Math.PI*s);
   return [edge+side*out,y]
  };
  silk(c,fn,10+(j%3)*3,P,(.29+(j%3)*.055)*I,phase);
  // Bright narrow filaments inside each broad wisp.
  if(j<4)filament(c,track(s=>{let [x,y]=fn(s);return[x+side*(3*Math.sin(s*8-phase)),y]}),.9,P,.64*I,true);
 }
 // The crest blossoms from the same flowing energy, never as isolated flames.
 for(let j=0;j<4;j++){
  const phase=t*.76+j*1.1, x=w*(.72+j*.05);
  const fn=curve([w+5,h*.20+j*4],[w+35+j*3,-18+Math.sin(phase)*9],[x-3,-5+Math.cos(phase)*8],[x-18-12*j,-28+7*Math.sin(phase*.8)]);
  silk(c,fn,15-j*1.9,P,(.42-j*.055)*I,phase)
 }
 const bottom=curve([0,h*.70],[-22,h*.97],[w*.05,h+22+6*Math.sin(t*.86)],[w*.45,h+4]);silk(c,bottom,12,P,.34*I,t);
  for(let i=0;i<48;i++){
  const s=hash(i*5.1)<.52?-1:1,edge=s<0?0:w,life=1.8+hash(i*3.1)*2.4,phase=fract(t/life+hash(i*7.2));
  const y=h*(.12+hash(i*8.3)*.92)-phase*(50+hash(i*2.3)*91),x=edge+s*(5+hash(i*1.2)*13+phase*13)+Math.sin(t*2+i)*4;
  const a=Math.pow(Math.sin(phase*Math.PI),1.7)*(.45+.5*hash(i*3));star(c,x,y,.65+hash(i*14)*1.3,P,a*I);
  if(i%7===0)filament(c,[[x,y+8],[x+1.5*Math.sin(t+i),y+1],[x,y-3]],.65,P,a*.8*I,true)
 }
}
function violet(c,w,h,t,P,I){
 bloom(c,w*.92,4,75,50,P.rgb,.24*I);bloom(c,0,h*.76,49,92,P.rgb,.23*I);bloom(c,w*.67,h+1,100,29,P.light,.13*I);
 // Translucent silk and rose-colored energy weave in and out around the card.
 for(let j=0;j<4;j++){
  const ph=t*.68+j*.87,a=6*Math.sin(ph),b=8*Math.cos(ph*1.13);
  const path=curve([w*.28,h+4],[-33-j*4,h+21+a],[-31-b,h*.52],[-2+6*Math.sin(ph),h*.23]);
  silk(c,path,10+j*1.1,P,(.29-j*.035)*I,ph)
 }
 for(let j=0;j<4;j++){
  const phase=t*.65+j*.72,a=9*Math.sin(phase),b=7*Math.cos(phase);
  const path=curve([w*.48,-1],[w*.83,-32-j*3+a],[w+38+b,-7-a],[w+4,h*.50+j*8]);
  silk(c,path,12-j*1.7,P,(.31-j*.035)*I,phase)
 }
 const f=curve([w*.32,h+2],[w*.74,h+21+Math.sin(t)*4],[w+24,h+9],[w+2,h*.69]);
 filament(c,track(f),1.0,P,.83*I,true);
 for(let i=0;i<38;i++){
  const a=hash(i*7.7)*TAU+t*.11,rx=w*.54+7+18*hash(i*3.8),ry=h*.54+3+17*hash(i*8);
  const x=w/2+Math.cos(a)*rx+2*Math.sin(t+i),y=h/2+Math.sin(a)*ry;
  if(x>2&&x<w-2&&y>2&&y<h-2)continue;
  const fade=.2+.8*Math.sin(t*(.7+hash(i)*1.4)+i*3.7)**2;
  star(c,x,y,.7+hash(i*4.1)*1.25,P,fade*.74*I,i%6===0?1:(i%7===0?2:0),a+t*.9)
 }
}
function outside(c,w,h,pad,t,theme,I=1){
 const P=themes[theme];c.save();c.translate(pad,pad);c.globalCompositeOperation='source-over';
 if(theme==='gold')gold(c,w,h,t,P,I);else if(theme==='red')red(c,w,h,t,P,I);else violet(c,w,h,t,P,I);
 c.restore()
}
function inside(c,w,h,t,theme,I=1){
 const P=themes[theme];c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 const pulse=.72+.28*Math.sin(t*1.35);
 // Soft moving light within the entire card, painted under the content.
 const dim=I*.54;
 if(theme==='gold'){
  bloom(c,w*.87,0,w*.72,130,P.rgb,.18*dim*pulse);
  bloom(c,0,h*.92,w*.50,90,P.light,.12*dim);
  const f=curve([w*.35,-2],[w*.67,16+4*Math.sin(t*.7)],[w*.94,17],[w+5,76]);filament(c,track(f),.75,P,.34*dim,true);
 }else if(theme==='red'){
  bloom(c,w*.96,h*.19,w*.6,h*.65,P.rgb,.20*dim*pulse);
  bloom(c,0,h*.90,w*.72,115,P.rgb,.17*dim);
  const f=curve([w+4,h*.85],[w-31,h*.65],[w+10,h*.49],[w-4,h*.20]);silk(c,f,12,P,.22*dim,t)
 }else{
  bloom(c,w*.95,9,w*.65,145,P.rgb,.24*dim*pulse);
  bloom(c,w*.04,h*.90,w*.58,120,P.light,.15*dim);
  const f=curve([w*.5,-2],[w*.77,12],[w-15,12+3*Math.sin(t)],[w+5,62]);silk(c,f,10,P,.20*dim,t)
 }
 for(let i=0;i<12;i++){
  const phase=fract(t*(.07+hash(i*3.1)*.08)+hash(i*2)),x=w*(.78+.21*hash(i*4.1)),y=(i%2===0?19: h-8)-phase*19;
  star(c,x,y,.45+hash(i)*.75,P,Math.sin(phase*Math.PI)*.36*I,theme==='gold'&&i%4===0?1:0)
 }
 c.restore()
}

// Each registered accent uses its own motion grammar as well as a palette.
Object.assign(themes,{
 cyan:{rgb:[32,195,242],light:[133,238,255],white:[223,255,255]},
 amber:{rgb:[224,120,26],light:[255,197,97],white:[255,240,190]},
 green:{rgb:[31,177,113],light:[116,238,174],white:[218,255,220]},
 rose:{rgb:[226,85,137],light:[255,160,193],white:[255,234,243]},
 blue:{rgb:[45,107,225],light:[122,191,255],white:[222,245,255]},
 indigo:{rgb:[83,76,203],light:[166,170,255],white:[225,232,255]},
 magenta:{rgb:[206,50,181],light:[249,158,245],white:[255,222,253]},
 crimson:themes.red,
 copper:{rgb:[187,83,41],light:[250,159,104],white:[255,229,179]},
 lime:{rgb:[130,197,44],light:[199,249,111],white:[236,255,205]},
 teal:{rgb:[20,154,148],light:[105,237,214],white:[194,255,246]},
 silver:{rgb:[134,165,197],light:[203,234,250],white:[250,255,255]}
});
const edgePoint=(s,w,h)=>{
 let d=fract(s)*2*(w+h);if(d<w)return{x:d,y:0,nx:0,ny:-1};d-=w;if(d<h)return{x:w,y:d,nx:1,ny:0};d-=h;if(d<w)return{x:w-d,y:h,nx:0,ny:1};d-=w;return{x:0,y:h-d,nx:-1,ny:0}
};
function leaf(c,x,y,angle,len,P,a){
 c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.45,-len*.27,len,0);c.quadraticCurveTo(len*.47,len*.35,0,0);c.fillStyle=rgba(P.light,a);c.fill();c.strokeStyle=rgba(P.white,a*.5);c.lineWidth=.5;c.beginPath();c.moveTo(0,0);c.lineTo(len*.77,0);c.stroke();c.restore();
}
function cyanEffect(c,w,h,t,P,I){
 bloom(c,w+2,h*.2,52,90,P.rgb,.19*I);bloom(c,-5,h*.8,57,80,P.rgb,.17*I);
 // Continuous pulse travels around the edge; branched arcs flicker with coherent phase.
 for(let i=0;i<5;i++){
  const center=fract(t*.22+i*.193),span=.075+.021*Math.sin(t*2+i);
  let pts=track(s=>{const p=edgePoint(center+s*span,w,h),v=(5+Math.sin(s*Math.PI)*8+3*Math.sin(s*38+t*8+i)+2*Math.sin(s*77-t*11+i));return[p.x+p.nx*v,p.y+p.ny*v]},25);
  filament(c,pts,1.15,P,.8*I,true);
  for(let q=0;q<2;q++){
   let ix=6+q*8,p=pts[ix],a=pts[ix-1],b=pts[ix+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=dy/l,ny=-dx/l,ph=t*6+i+q;
   filament(c,[[p[0],p[1]],[p[0]+nx*6+Math.sin(ph)*3,p[1]+ny*6],[p[0]+nx*11,p[1]+ny*11+Math.cos(ph)*4]],.55,P,.5*I,true)
  }
  if(i%2===0)star(c,...pts[14],1.7,P,.65*I,1)
 }
}
function amberEffect(c,w,h,t,P,I){
 bloom(c,0,h*.88,69,93,P.rgb,.23*I);bloom(c,w,h*.66,57,120,P.rgb,.20*I);
 for(let j=0;j<6;j++){
  let side=j%2?1:-1,x=side<0?0:w,ph=t*.75+j*1.31,y=h*(.87-(j>>1)*.16);
  // The plume rises and turns over on itself like heated air.
  const fn=curve([x+side*3,y],[x+side*(27+6*Math.sin(ph)),y-25],[x+side*(8+10*Math.cos(ph)),y-74],[x+side*3,y-111+10*Math.sin(ph)]);
  silk(c,fn,12-j%3*1.6,P,.42*I,ph)
 }
 for(let i=0;i<32;i++){
  const side=i%2?1:-1,edge=side<0?0:w,phase=fract(t/(1.65+hash(i)*2.1)+hash(i*2)),y=h*(.42+hash(i*9)*.55)-phase*75,x=edge+side*(4+phase*23+hash(i*2.1)*8)+Math.sin(t*1.8+i)*4;
  star(c,x,y,.7+hash(i*4)*1.5,P,Math.sin(phase*Math.PI)*.75*I,i%11===0?1:0)
 }
}
function greenEffect(c,w,h,t,P,I){
 bloom(c,0,h*.81,57,96,P.rgb,.20*I);bloom(c,w+5,h*.22,61,89,P.light,.12*I);
 for(let i=0;i<2;i++){
  const side=i?1:-1,edge=i?w:0,ph=t*.6+i*2.3;
  const fn=s=>[edge+side*(5+17*Math.sin(s*Math.PI)+7*Math.sin(s*9+ph)*Math.sin(Math.PI*s)),h*(.93-.86*s)];
  filament(c,track(fn),1.9,P,.65*I);for(let j=1;j<8;j++){
   let s=j/9+.022*Math.sin(ph+j),[x,y]=fn(s),a=(-1.6+(j%2?-.9:.9)*side+.18*Math.sin(ph+j));
   leaf(c,x,y,a,9+5*hash(j+i*8),P,(.34+.25*Math.sin(t*.8+j)**2)*I)
  }
 }
 for(let i=0;i<24;i++){
  let p=edgePoint(hash(i*2.7)+t*.023,w,h),q=fract(t*.22+hash(i*7)),x=p.x+p.nx*(5+q*20),y=p.y+p.ny*(5+q*20)-q*5;
  star(c,x,y,.6+hash(i*2)*.8,P,Math.sin(q*Math.PI)*.65*I)
 }
}
function roseEffect(c,w,h,t,P,I){
 bloom(c,w*.84,-2,81,56,P.rgb,.19*I);bloom(c,-2,h*.71,50,98,P.rgb,.19*I);
 const a=curve([w*.18,h+5],[-27,h*.9],[-12,h*.42],[-3,h*.16]);silk(c,a,13,P,.27*I,t*.6);
 const b=curve([w*.42,-3],[w*.78,-22+Math.sin(t*.8)*6],[w+24,-4],[w+8,h*.40]);silk(c,b,12,P,.33*I,t*.7);
 for(let i=0;i<31;i++){
  const phase=fract(t/(3+hash(i)*2.9)+hash(i*5)),theta=phase*TAU+hash(i*9)*TAU;
  const p=edgePoint(hash(i*7.3)+phase*.21,w,h),x=p.x+p.nx*(6+20*Math.sin(phase*Math.PI))+Math.sin(theta)*6,y=p.y+p.ny*(8+phase*14)+Math.cos(theta)*5;
  leaf(c,x,y,theta,3.5+hash(i*1.5)*5.5,P,Math.sin(phase*Math.PI)*.62*I)
 }
}
function blueEffect(c,w,h,t,P,I){
 bloom(c,0,h*.35,59,104,P.rgb,.19*I);bloom(c,w*.61,h,100,35,P.light,.19*I);
 for(let j=0;j<4;j++){
  const ph=t*1.25-j*.65;
  const fn=s=>[w*(.18+.79*s),h+8+j*3+Math.sin(s*Math.PI*2+ph)*(7+j*1.8)*Math.sin(Math.PI*s)];
  silk(c,fn,9-j*1.3,P,(.36-j*.05)*I,ph)
 }
 for(let j=0;j<3;j++){
  const ph=t*.9+j*.67,fn=s=>[-5-j*3+Math.sin(s*9+ph)*6*Math.sin(Math.PI*s),h*(.84-.79*s)];
  filament(c,track(fn),1.2,P,.55*I,true)
 }
 for(let i=0;i<25;i++){
  const q=fract(t*.30+hash(i)),p=edgePoint(hash(i*1.7)+q*.13,w,h),r=1+hash(i*5)*1.6,x=p.x+p.nx*(6+q*18),y=p.y+p.ny*(6+q*18);
  c.save();c.globalAlpha=Math.sin(Math.PI*q)*.56*I;c.strokeStyle=rgba(P.light,.85);c.lineWidth=.6;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.restore()
 }
}
function indigoEffect(c,w,h,t,P,I){
 bloom(c,w*.79,-5,95,53,P.rgb,.21*I);bloom(c,0,h*.72,55,90,P.rgb,.15*I);
 const points=[];for(let i=0;i<30;i++){
  let p=edgePoint(hash(i*5.8)+t*.008,w,h),distance=5+hash(i*7.8)*24,x=p.x+p.nx*distance+Math.sin(t*.5+i)*2,y=p.y+p.ny*distance+Math.cos(t*.48+i)*2;points.push([x,y]);
  star(c,x,y,.55+hash(i*8)*1.18,P,(.35+.65*Math.sin(t*.7+i*3.7)**2)*I,i%9===0?1:0)
 }
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  const a=points[i],b=points[j],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<41&&d>10&&hash(i*13.5+j)>.53){c.strokeStyle=rgba(P.light,(1-d/55)*.24*I);c.lineWidth=.6;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
 }
 const f=curve([w*.30,-3],[w*.68,-20],[w*.9,-34+6*Math.sin(t*.7)],[w+10,h*.06]);filament(c,track(f),1.1,P,.67*I,true);
}
function magentaEffect(c,w,h,t,P,I){
 bloom(c,w*.94,h*.06,68,60,P.rgb,.22*I);bloom(c,w*.1,h*.9,76,68,P.rgb,.18*I);
 // Fragmented rotating seals and sigils, deliberately thin so text stays readable.
 for(const [cx,cy,r,sign] of [[w-9,4,37,1],[8,h-4,34,-1]]){
  c.save();c.translate(cx,cy);c.rotate(t*.31*sign);c.strokeStyle=rgba(P.light,.55*I);c.lineWidth=.8;
  for(let i=0;i<5;i++){c.beginPath();c.arc(0,0,r,i*TAU/5+.17,i*TAU/5+.85);c.stroke()}
  c.strokeStyle=rgba(P.rgb,.55*I);c.beginPath();c.arc(0,0,r-5,0,TAU);c.stroke();
  for(let i=0;i<6;i++){let a=i*TAU/6,cx=Math.cos(a)*(r-2),cy=Math.sin(a)*(r-2);c.save();c.translate(cx,cy);c.rotate(a+Math.PI/4);c.strokeRect(-2.4,-2.4,4.8,4.8);c.restore()}
  c.restore()
 }
 for(let j=0;j<3;j++){let p=curve([w*.28,-3],[w*.62,-17-j*4],[w+19,-11],[w+5,h*.48]);filament(c,track(p),.7+j*.2,P,(.45+.12*Math.sin(t*1.7+j))*I,true)}
 for(let i=0;i<25;i++){let p=edgePoint(hash(i*3)+t*.025,w,h),d=6+hash(i*1.1)*17;star(c,p.x+p.nx*d,p.y+p.ny*d,1.0,P,(.1+.8*Math.sin(t*1.8+i)**2)*I,i%5===0?1:0)}
}
function copperEffect(c,w,h,t,P,I){
 bloom(c,-1,h*.91,61,73,P.rgb,.24*I);bloom(c,w+1,h*.83,61,76,P.rgb,.23*I);
 const a=curve([0,h*.73],[-24,h*.9],[-18,h+15],[w*.35,h+3]);silk(c,a,14,P,.40*I,t*.6);
 const b=curve([w,h*.68],[w+22,h*.92],[w+16,h+13],[w*.75,h+4]);silk(c,b,12,P,.38*I,t*.55);
 for(let i=0;i<40;i++){
  let side=i%2?1:-1,edge=side<0?0:w,phase=fract(t/(1.0+hash(i*7)*1.1)+hash(i*4)),x=edge+side*(3+(12+hash(i*2)*17)*phase),y=h*(.9+hash(i*3)*.07)-(60+hash(i*5)*142)*phase+30*phase*phase;
  let a=Math.pow(Math.sin(phase*Math.PI),1.4)*I;filament(c,[[x-side*2,y+7],[x,y],[x+side*.6,y-2]],.75,P,.75*a,true);star(c,x,y,.8,P,a)
 }
}
function limeEffect(c,w,h,t,P,I){
 bloom(c,w+1,h*.3,55,94,P.rgb,.17*I);bloom(c,0,h*.76,56,80,P.rgb,.17*I);
 for(let j=0;j<3;j++){
  const ph=t*.63+j*2.1,fn=s=>[w+4+8*Math.sin(s*8+ph)*Math.sin(Math.PI*s),h*(.13+.72*s)];
  filament(c,track(fn),.75,P,.44*I)
 }
 for(let i=0;i<38;i++){
  let q=fract(t/(2.7+hash(i)*2)+hash(i*6)),p=edgePoint(hash(i*3.3)+q*.16,w,h),d=5+19*q,
    x=p.x+p.nx*d+Math.sin(q*TAU+i)*3,y=p.y+p.ny*d+Math.cos(q*TAU+i)*3,r=.65+hash(i)*2.4,a=Math.sin(q*Math.PI)*I;
  bloom(c,x,y,r*3,r*3,P.rgb,.21*a);c.fillStyle=rgba(P.light,.7*a);c.beginPath();c.arc(x,y,r*.6,0,TAU);c.fill();
  if(i%6===0){c.strokeStyle=rgba(P.light,.33*a);c.lineWidth=.55;c.beginPath();c.arc(x,y,r*1.7,0,TAU);c.stroke()}
 }
}
function tealEffect(c,w,h,t,P,I){
 bloom(c,w*.25,-3,102,47,P.rgb,.21*I);bloom(c,w+1,h*.67,65,90,P.rgb,.19*I);
 // Layered aurora curtains stretch and breathe across the upper frame.
 for(let j=0;j<5;j++){
  const ph=t*.44+j*.43,fn=s=>[w*(.03+.92*s),-7-j*2.4-(12+5*j)*Math.sin(Math.PI*s)*( .52+.48*Math.sin(s*6+ph))];
  silk(c,fn,13-j*1.9,P,(.25-j*.026)*I,ph)
 }
 for(let j=0;j<3;j++){let f=curve([w+3,h*.24],[w+23,h*.45],[w-1,h*.72+7*Math.sin(t*.5+j)],[w*.79,h+6]);filament(c,track(f),.9,P,.53*I)}
 for(let i=0;i<29;i++){let x=w*.08+hash(i*5)*w*.85,y=-5-22*hash(i*7)+4*Math.sin(t*.6+i);star(c,x,y,.5+hash(i)*.8,P,(.27+.50*Math.sin(t*.75+i)**2)*I)}
}
function snow(c,x,y,r,angle,P,a){
 c.save();c.translate(x,y);c.rotate(angle);c.strokeStyle=rgba(P.white,a);c.lineWidth=.6;
 for(let i=0;i<6;i++){const q=i*TAU/6,dx=Math.cos(q),dy=Math.sin(q);c.beginPath();c.moveTo(0,0);c.lineTo(dx*r,dy*r);c.moveTo(dx*r*.62,dy*r*.62);c.lineTo(dx*r*.85-dy*r*.21,dy*r*.85+dx*r*.21);c.moveTo(dx*r*.62,dy*r*.62);c.lineTo(dx*r*.85+dy*r*.21,dy*r*.85-dx*r*.21);c.stroke()}
 c.restore()
}
function silverEffect(c,w,h,t,P,I){
 bloom(c,w+1,h*.17,54,84,P.rgb,.19*I);bloom(c,1,h*.81,56,83,P.light,.17*I);
 const f=curve([w*.19,-2],[w*.59,-18],[w+22,-12],[w+5,h*.36]);filament(c,track(f),1.05,P,.75*I,true);
 const g=curve([w*.74,h+2],[w*.37,h+19],[-20,h*.92],[-4,h*.56]);filament(c,track(g),.9,P,.58*I,true);
 for(let i=0;i<33;i++){
  const q=fract(t/(4+hash(i)*2)+hash(i*3)),p=edgePoint(hash(i*8.1)-q*.11,w,h),d=6+q*18,x=p.x+p.nx*d+Math.sin(t+i)*2,y=p.y+p.ny*d+2*Math.cos(t*.7+i),a=Math.sin(q*Math.PI)*I;
  if(i%5===0)snow(c,x,y,2.1+hash(i*5)*2.3,t*.3+i,P,a*.78);else star(c,x,y,.65+hash(i)*1.0,P,a*.7,i%7===0?1:0)
 }
}
const recipes={cyan:cyanEffect,violet,amber:amberEffect,green:greenEffect,rose:roseEffect,blue:blueEffect,indigo:indigoEffect,magenta:magentaEffect,crimson:red,copper:copperEffect,gold,lime:limeEffect,teal:tealEffect,silver:silverEffect};
function paintOuter(c,w,h,pad,t,theme,I=1){if(isExtraAura(theme)){paintExtraOuter(c,w,h,pad,t,theme,'divindade',I);return}const key=recipes[theme]?theme:'cyan',P=themes[key];c.save();c.translate(pad,pad);recipes[key](c,w,h,t,P,I);c.restore()}
function paintInner(c,w,h,t,theme,I=1){
 if(isExtraAura(theme)){paintExtraInner(c,w,h,t,theme,'divindade',I);return}
 if(theme==='gold'||theme==='violet'||theme==='crimson'){inside(c,w,h,t,theme==='crimson'?'red':theme,I);return}
 const P=themes[theme]||themes.cyan,pulse=.75+.25*Math.sin(t*.9);c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 bloom(c,w*.98,3,w*.65,112,P.rgb,.13*I*pulse);bloom(c,w*.03,h*.9,w*.4,80,P.light,.075*I);
 const f=curve([w*.40,0],[w*.69,10+Math.sin(t*.9)*5],[w+8,20],[w+3,60]);filament(c,track(f),.7,P,.22*I,true);
 for(let i=0;i<8;i++){let q=fract(t*.14+hash(i*3)),x=w*(.87+hash(i*2)*.12),y=h*(.06+hash(i*5)*.18)-q*9;star(c,x,y,.55,P,Math.sin(q*Math.PI)*.3*I)}
 c.restore()
}

// Two independent families. Each accent changes the shape language, not just the pigment.
const statusMix=(a,b,k)=>a.map((x,i)=>Math.round(x+(b[i]-x)*k));
const statusProfiles={
 cyan:{seed:11,fracture:0.82,turn:0.5,kind:'electric'},
 violet:{seed:21,fracture:0.42,turn:1.2,kind:'tendril'},
 amber:{seed:34,fracture:0.65,turn:1.5,kind:'ember'},
 green:{seed:47,fracture:0.52,turn:1.0,kind:'thorn'},
 rose:{seed:58,fracture:0.35,turn:0.75,kind:'petal'},
 blue:{seed:63,fracture:0.47,turn:0.85,kind:'ink'},
 indigo:{seed:72,fracture:0.58,turn:1.35,kind:'constellation'},
 magenta:{seed:83,fracture:0.7,turn:1.65,kind:'rune'},
 crimson:{seed:94,fracture:0.75,turn:1.15,kind:'vein'},
 copper:{seed:109,fracture:0.81,turn:0.95,kind:'metal'},
 gold:{seed:121,fracture:0.39,turn:1.3,kind:'eclipse'},
 lime:{seed:136,fracture:0.43,turn:0.7,kind:'spore'},
 teal:{seed:149,fracture:0.48,turn:1.6,kind:'mist'},
 silver:{seed:157,fracture:0.88,turn:0.65,kind:'ice'}
};
function shadowBand(c,fn,width,P,t,alpha=.9){
 const pts=track(fn,38),left=[],right=[];
 for(let i=0;i<pts.length;i++){
  const s=i/(pts.length-1),p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
  const taper=Math.pow(Math.sin(Math.PI*s),.87),pulse=.76+.22*Math.sin(s*TAU*2.2+t),v=width*taper*pulse;
  left.push([p[0]-dy/len*v,p[1]+dx/len*v]);right.push([p[0]+dy/len*v*.68,p[1]-dx/len*v*.68])
 }
 c.save();c.beginPath();left.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));right.slice().reverse().forEach(p=>c.lineTo(...p));c.closePath();
 const g=c.createLinearGradient(...pts[0],...pts.at(-1));g.addColorStop(0,rgba(P.rgb,0));g.addColorStop(.18,rgba([13,8,20],alpha*.82));g.addColorStop(.47,rgba([27,10,28],alpha));g.addColorStop(.77,rgba(P.rgb,alpha*.73));g.addColorStop(1,rgba(P.rgb,0));
 c.fillStyle=g;c.shadowColor=rgba(P.rgb,.6);c.shadowBlur=9;c.fill();c.shadowBlur=0;
 filament(c,left,.85,P,alpha*.65,true);c.restore()
}
function shard(c,x,y,r,angle,P,a,shape=0){
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=a;
 c.fillStyle=rgba([11,9,18],.84);c.strokeStyle=rgba(P.light,.8);c.lineWidth=.65;c.beginPath();
 if(shape===1){c.moveTo(0,-r*1.8);c.lineTo(r*.7,-r*.1);c.lineTo(0,r*1.5);c.lineTo(-r*.7,r*.3)}
 else{c.moveTo(-r*.65,-r*.9);c.lineTo(r*1.0,-r*.28);c.lineTo(r*.18,r*1.3);c.lineTo(-r*.85,r*.24)}
 c.closePath();c.fill();c.stroke();c.restore()
}
function brokenPath(c,fn,P,seed,t,I){
 const pts=track(fn,28);
 // Cracks open and close in short segments, so the edge never turns into a static rectangle.
 for(let j=0;j<4;j++){
  const s=fract(t*.12+hash(seed+j*5)),start=Math.floor(s*19),end=start+5+Math.floor(hash(seed+j*2)*3);
  const seg=pts.slice(start,Math.min(pts.length,end));if(seg.length<2)continue;
  const mod=seg.map((p,k)=>[p[0]+Math.sin(k*5.1+t*4+j)*1.7,p[1]+Math.cos(k*6.3-t*4+j)*2.2]);
  filament(c,mod,.8,P,(.50+.45*Math.sin(t*1.8+j)**2)*I,true);
  const mid=mod[Math.floor(mod.length/2)],a=mod[0],b=mod.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=dy/l,ny=-dx/l;
  filament(c,[mid,[mid[0]+nx*5+Math.sin(t+j)*4,mid[1]+ny*5],[mid[0]+nx*10,mid[1]+ny*10]],.48,P,.45*I)
 }
}
function pulseRing(c,x,y,r,P,a,t,broken=false){
 c.save();c.translate(x,y);c.rotate(t*.45);c.strokeStyle=rgba(P.light,a);c.lineWidth=.9;
 const n=broken?5:1;
 for(let j=0;j<n;j++){let from=j*TAU/n+(broken?.14:0);c.beginPath();c.ellipse(0,0,r,r*.77,.3,from,from+(broken?TAU/n*.55:TAU));c.stroke()}
 c.restore();
}
function corruptSignature(c,w,h,t,key,P,I){
 const x=w-4,y=9,seed=statusProfiles[key].seed,kind=statusProfiles[key].kind;
 // Different corruption manifestations per existing accent.
 if(kind==='electric'||kind==='ice'||kind==='vein'){
  for(let j=0;j<3;j++){const side=j%2?1:-1,edge=side===1?w:0;let f=s=>[edge+side*(6+Math.sin(s*37+t*3+j)*3+Math.sin(s*8-j)*6),h*(.12+.75*s)];brokenPath(c,f,P,seed+j,t,I)}
  if(kind==='vein'){
   const v=curve([w+3,h*.11],[w-23,h*.29],[w+7,h*.55],[w+15,h*.77]);brokenPath(c,v,P,seed+5,t*1.4,I);
   const v2=curve([0,h*.74],[-31,h*.91],[w*.18,h+20],[w*.4,h+4]);shadowBand(c,v2,14,P,t,.85*I)
  }
  if(kind==='ice')for(let j=0;j<8;j++){let p=edgePoint(hash(seed+j*3),w,h);shard(c,p.x+p.nx*10,p.y+p.ny*10,4.5,t*.3+j,P,.65*I,1)}
 }else if(kind==='thorn'){
  for(let j=0;j<3;j++){const side=j%2?1:-1,edge=side===1?w:0;const f=s=>[edge+side*(6+10*Math.sin(s*9+t*.8+j)),h*(.95-.86*s)];shadowBand(c,f,6,P,t+j,.85*I);for(let k=1;k<8;k++){let [x,y]=f(k/9),dir=(k%2?1:-1)*side;filament(c,[[x,y],[x+dir*6,y-3],[x+dir*9,y-10]],.7,P,.55*I,true)}}
 }else if(kind==='rune'||kind==='constellation'||kind==='eclipse'){
  for(const [cx,cy,r] of [[w-5,2,31],[6,h-3,25]]){pulseRing(c,cx,cy,r,P,.65*I,t+seed,true);pulseRing(c,cx,cy,r-5,P,.35*I,-t*.8+seed,true);if(kind==='eclipse'){bloom(c,cx,cy,r,r,P.light,.22*I);c.fillStyle='rgba(5,4,12,.93)';c.beginPath();c.arc(cx,cy,r*.47,0,TAU);c.fill()}}
  for(let j=0;j<8;j++){let p=edgePoint(hash(seed+j*2)+t*.015,w,h);shard(c,p.x+p.nx*11,p.y+p.ny*11,3.2,t*.5+j,P,.62*I,kind==='rune'?1:0)}
 }else if(kind==='spore'||kind==='ink'||kind==='mist'){
  for(let j=0;j<3;j++){const side=j%2?1:-1,edge=side===1?w:0;let fn=s=>[edge+side*(5+11*Math.sin(s*8+t*.6+j)),h*(.12+.74*s)];shadowBand(c,fn,13-j*2,P,t*.9+j,.75*I)}
  if(kind==='spore')for(let j=0;j<13;j++){const q=fract(t*.14+hash(seed+j)),p=edgePoint(hash(j*9+seed)+q*.12,w,h),r=1.8+hash(j)*3,px=p.x+p.nx*(6+q*19),py=p.y+p.ny*(6+q*19);pulseRing(c,px,py,r,P,Math.sin(q*Math.PI)*.7*I,t,true)}
 }else if(kind==='petal'){
  for(let j=0;j<18;j++){const p=edgePoint(hash(j*4+seed)+t*.018,w,h),q=fract(t*.21+hash(j*2)),px=p.x+p.nx*(7+q*19),py=p.y+p.ny*(7+q*19);shard(c,px,py,2.4+hash(j)*1.6,t*.8+j,P,Math.sin(q*Math.PI)*.66*I)}
 }else if(kind==='metal'||kind==='ember'){
  for(let j=0;j<20;j++){const q=fract(t*(.32+hash(j)*.18)+hash(j*4+seed)),side=j%2?1:-1,edge=side===1?w:0,px=edge+side*(5+q*20),py=h*.9-q*h*.73,alpha=Math.sin(q*Math.PI)*I;filament(c,[[px-side*3,py+7],[px,py],[px+side*2,py-3]],.7,P,.66*alpha,true);if(j%3===0)shard(c,px,py,2.4,t+j,P,alpha*.7)}
 }else{
  const fn=curve([w*.3,-2],[w*.68,-33+7*Math.sin(t)],[w+26,-9],[w+7,h*.6]);shadowBand(c,fn,16,P,t,.82*I);
  const f2=curve([0,h*.28],[-25,h*.65],[-18,h+26],[w*.55,h+3]);shadowBand(c,f2,13,P,-t,.78*I);
 }
}
// Corruption is an invasive living process.
const conceptualProfiles={
 cyan:{corrupt:'Parasita elétrico',form:0,tint:[49,217,255],energy:1.1},
 violet:{corrupt:'Simbiose abissal',form:1,tint:[172,100,251],energy:1.0},
 amber:{corrupt:'Combustão impura',form:2,tint:[255,165,54],energy:.92},
 green:{corrupt:'Raízes necróticas',form:3,tint:[96,229,155],energy:.9},
 rose:{corrupt:'Jardim de espinhos',form:4,tint:[247,109,164],energy:.86},
 blue:{corrupt:'Maré de tinta',form:5,tint:[85,153,255],energy:.94},
 indigo:{corrupt:'Estrelas devoradas',form:6,tint:[134,138,255],energy:.97},
 magenta:{corrupt:'Maldição fractal',form:7,tint:[240,100,231],energy:1.1},
 crimson:{corrupt:'Veias do abismo',form:8,tint:[248,66,94],energy:1.15},
 copper:{corrupt:'Ferrugem viva',form:9,tint:[247,139,78],energy:1.02},
 gold:{corrupt:'Sol devorado',form:10,tint:[247,204,84],energy:.92},
 lime:{corrupt:'Colônia parasitária',form:11,tint:[180,240,81],energy:1.0},
 teal:{corrupt:'Aurora contaminada',form:12,tint:[71,222,204],energy:.88},
 silver:{corrupt:'Cristal infectado',form:13,tint:[205,228,246],energy:1.03},
};
const cycle=(t,d,offset=0)=>fract(t/d+offset);
const ease=x=>0.5-0.5*Math.cos(TAU*x);
function pointAtEdge(s,w,h){return edgePoint(s,w,h)}
function conceptPalette(key){
 const a=conceptualProfiles[key]||conceptualProfiles.cyan,T=a.tint;
 return {rgb:statusMix(T,[35,4,27],.52),light:statusMix(T,[236,184,199],.16),white:statusMix(T,[255,245,250],.44)};
}
function paintInkRibbon(c,points,width,P,alpha=1,phase=0,bright=.6){
 const l=[],r=[],n=points.length-1;
 for(let i=0;i<=n;i++){
  const s=i/n,p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(n,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
  // Uneven biological ridges, with a narrow tip rather than a uniform stroke.
  const taper=(.32+.68*Math.sin(s*Math.PI*.87))*Math.pow(1-s,.40);
  const d=width*taper*(.76+.17*Math.sin(s*17+phase)+.07*Math.sin(s*41-phase));
  l.push([p[0]-dy/len*d,p[1]+dx/len*d]);r.push([p[0]+dy/len*d*.68,p[1]-dx/len*d*.68]);
 }
 c.save();
 c.beginPath();l.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));r.slice().reverse().forEach(p=>c.lineTo(...p));c.closePath();
 const g=c.createLinearGradient(...points[0],...points.at(-1));
 g.addColorStop(0,rgba([14,5,19],alpha*.82));g.addColorStop(.20,rgba(statusMix(P.rgb,[6,4,12],.45),alpha));g.addColorStop(.58,rgba(statusMix(P.rgb,[16,6,21],.28),alpha));g.addColorStop(.86,rgba(P.rgb,alpha*.83));g.addColorStop(1,rgba(P.rgb,0));
 c.fillStyle=g;c.shadowColor=rgba(P.rgb,.75);c.shadowBlur=11;c.fill();c.shadowBlur=0;
 // Iridescent light is trapped UNDER the membrane: thin moving capillaries.
 filament(c,l,1.05,P,alpha*bright,true);filament(c,r,.6,P,alpha*bright*.48);
 c.save();trace(c,points);c.strokeStyle=alongGradient(c,points,P,alpha*bright*.65);c.lineWidth=.75;c.stroke();c.restore();
 c.restore();
}
function growTendril(c,root,normal,length,width,P,seed,t,progress,style=0){
 const [ox,oy]=root,[nx,ny]=normal,tx=-ny,ty=nx,ph=t*.8+seed*.73;
 const sway=5+(seed%3)*3,reach=length*progress;
 const fn=s=>{
  const f=s*progress,g=Math.sin(Math.PI*f);
  // A root coils as it stretches, or fractures in angular waves for crystalline styles.
  const curveSide=(sway*Math.sin(f*8.2+ph)+2.5*Math.sin(f*12-ph))*g;
  const drift=(style===0||style===13?2.7*Math.sin(f*19+ph)*g:style===3?7*Math.sin(f*11+ph)*g:0);
  return[ox+nx*(reach*s+3*Math.sin(f*11+ph)*g)+tx*(curveSide+drift),oy+ny*(reach*s+3*Math.sin(f*11+ph)*g)+ty*(curveSide+drift)]
 };
 const pts=track(fn,32);paintInkRibbon(c,pts,width,P,0.98,ph,.72);
 for(let j=0;j<3;j++){
  const anchor=.26+j*.2,phase=anchor/progress;if(phase>=.92)continue;
  const pos=fn(phase),branchSide=(j%2?1:-1),p2=fn(Math.min(.99,phase+.06)),vx=p2[0]-pos[0],vy=p2[1]-pos[1],m=Math.hypot(vx,vy)||1;
  const bx=vx/m,by=vy/m,perp=[-by*branchSide,bx*branchSide];
  const a=clamp((progress-anchor)*1.7),len=(8+hash(seed+j)*12)*a;
  const f=curve(pos,[pos[0]+bx*len*.35+perp[0]*len*.2,pos[1]+by*len*.35+perp[1]*len*.2],[pos[0]+perp[0]*len*.85+bx*len*.5,pos[1]+perp[1]*len*.85+by*len*.5],[pos[0]+perp[0]*len+bx*len*.8+Math.sin(ph+j)*2,pos[1]+perp[1]*len+by*len*.8]);
  paintInkRibbon(c,track(f,16),width*.28,P,.8,ph+j,.54)
 }
 const tip=pts.at(-1);return tip
}
function corruptionEvent(c,w,h,t,key,P,I){
 const a=conceptualProfiles[key],form=a.form,seed=statusProfiles[key].seed;
 // Three outbreaks, out of sync: grow, rupture, recede, then restart at a new pace.
 const anchors=[.13+hash(seed)*.08,.42+hash(seed+9)*.11,.74+hash(seed+19)*.11];
 for(let j=0;j<3;j++){
  const phase=cycle(t,4.6+hash(seed+j*2)*1.9,hash(seed+j*19)),strength=.40+.60*Math.pow(Math.sin(Math.PI*phase),.95),p=pointAtEdge(anchors[j],w,h),edge=[p.x,p.y];
  const dir=[p.nx,p.ny];bloom(c,p.x,p.y,35+strength*16,35+strength*16,P.rgb,.35*I);
  const n=2+(form===3||form===8||form===11?1:0);
  for(let k=0;k<n;k++){
   const off=(k-(n-1)/2)*(8+4*strength),tx=-p.ny,ty=p.nx,root=[edge[0]+tx*off,edge[1]+ty*off];
   const length=(23+hash(seed+j*7+k)*19)*a.energy,tip=growTendril(c,root,dir,length,7.3+hash(seed+k)*3.8,P,seed+j*9+k,t,strength,form);
   if(strength>.64){
    // Deteriorated pieces drift from the tip and dissolve instead of producing a flash.
    for(let m=0;m<2;m++){const q=cycle(t,1.2+hash(seed+m)*.7,hash(seed+j*5+k+m)),px=tip[0]+p.nx*q*12+tx*Math.sin(t+m*2)*q*12,py=tip[1]+p.ny*q*12+ty*Math.sin(t+m*2)*q*12;
     shard(c,px,py,1.5+hash(seed+m)*2.7,t*.5+m,P,Math.sin(Math.PI*q)*.66*I,form===13?1:0)}
   }
  }
 }
 // Longer waves of tar connect the outbreaks, but never close into a frame.
 const f=curve([w*.32,-3],[w*.67,-18-8*Math.sin(t*.8)],[w+19,-10],[w+4,h*.44]);
 const f2=curve([0,h*.31],[-23,h*.6],[-17,h+22],[w*.51,h+1]);
 paintInkRibbon(c,track(f),10+4*ease(cycle(t,5.1,seed*.03)),P,.91,t+seed*.1,.68);
 paintInkRibbon(c,track(f2),9+2*Math.sin(t*.7),P,.82,-t,.59);
 // Use the color-specific corruption signatures from V1 as an additional layer, not the foundation.
 c.save();c.globalAlpha=.60;corruptSignature(c,w,h,t,key,P,I);c.restore()
 // Dark residue leaks out and is reabsorbed near the roots.
 for(let j=0;j<24;j++){
  const q=cycle(t,2.4+hash(seed+j)*2.1,hash(j*11+seed)),p=pointAtEdge(hash(seed+j*9)+.04*q,w,h),d=4+Math.pow(q,.65)*19,x=p.x+p.nx*d+Math.sin(t*.7+j)*4,y=p.y+p.ny*d+Math.cos(t*.75+j)*4;
  const a0=Math.sin(Math.PI*q)*I;if(j%3===0)shard(c,x,y,1.4+hash(j)*2.3,t*.6+j,P,a0*.72,form===6||form===13?1:0);else star(c,x,y,.45+hash(j)*.8,P,a0*.5)
 }
}
function paintCorruptedConcept(c,w,h,pad,t,key,I=1){
 if(!conceptualProfiles[key])key='cyan';const P=conceptPalette(key);
 c.save();c.translate(pad,pad);
 bloom(c,0,h*.68,65,105,P.rgb,.28*I);bloom(c,w,h*.22,64,86,P.rgb,.31*I);
 corruptionEvent(c,w,h,t,key,P,I);
 c.restore();
}
function paintCorruptedInner(c,w,h,t,key,I=1){
 if(!conceptualProfiles[key])key='cyan';const P=conceptPalette(key),seed=statusProfiles[key].seed;
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
  bloom(c,w*.97,2,w*.60,132,[46,12,34],.43*I);bloom(c,0,h-2,92,72,P.rgb,.22*I);
  // Actual invasion, visible only at the unused corners, not on the card's text.
  // A slow, organic invasion travels beneath the foreground, toward the empty header/body.
  for(let j=0;j<3;j++){const q=.40+.60*ease(cycle(t,5.4+j*.55,hash(seed+j))),root=[w-3-j*8,0],dir=[-.24-j*.24,1];growTendril(c,root,dir,29+j*9,5.0+j*.5,P,seed+j,t,q,conceptualProfiles[key].form)}
  for(let j=0;j<2;j++){const q=.26+.74*ease(cycle(t,5.9+j*.63,hash(seed+j+8))),root=[w,h*.63+j*15],dir=[-1,-.19+j*.37];growTendril(c,root,dir,33+j*8,6.2,P,seed+j+15,t,q,conceptualProfiles[key].form)}
  const f=curve([1,h*.83],[7,h*.87],[3,h*.94],[35,h+3]);paintInkRibbon(c,track(f,20),9,P,.72,t,.44)
 c.restore()
}

// Entidade: finite power climbs, coalesces, reaches toward a higher state,
// then releases the excess. No voids, corruption, or completed divine halo.
const ascensionProfiles={
 cyan:['Céu partido','Descargas convergem e rompem o limite.',11],
 violet:['Asas em formação','Penas etéreas se juntam e tentam abrir voo.',21],
 amber:['Renascimento ígneo','Brasas tomam a forma de uma fênix ascendente.',34],
 green:['Árvore da vida','Ramos de luz crescem e florescem acima da ficha.',47],
 rose:['Flor do despertar','Pétalas se desprendem e formam uma flor luminosa.',58],
 blue:['Maré celeste','Correntes líquidas sobem contra a gravidade.',63],
 indigo:['Escadaria astral','Estrelas se conectam em degraus de transcendência.',72],
 magenta:['Ritual de elevação','Glifos de energia se reúnem em um selo incompleto.',83],
 crimson:['Limite da alma','Ondas de pressão explodem em labaredas ascendentes.',94],
 copper:['Correntes rompidas','Elo após elo se desfaz em fragmentos incandescentes.',109],
 gold:['Coroa em construção','Raios convergem em uma coroa que ainda não se fecha.',121],
 lime:['Metamorfose','Células de luz amadurecem, abrem e liberam novas formas.',136],
 teal:['Véu do infinito','Auroras se erguem e abrem passagem para um plano superior.',149],
 silver:['Prisma da transcendência','Cristais flutuam e se alinham rumo à luz.',157],
};
function ascPalette(key){
 const b=themes[key]||themes.cyan;return {rgb:b.rgb,light:statusMix(b.light,[255,248,223],.18),white:statusMix(b.white,[255,255,250],.45)}
}
const asFade=q=>Math.pow(Math.sin(Math.PI*clamp(q)),.78);
function asStroke(c,pts,P,a,width=1){
 if(a<=.005||pts.length<2)return;c.save();c.lineCap='round';c.lineJoin='round';
 trace(c,pts);c.strokeStyle=rgba(P.rgb,a*.14);c.lineWidth=width*6;c.stroke();
 c.strokeStyle=rgba(P.light,a*.26);c.lineWidth=width*2.5;c.stroke();
 c.strokeStyle=rgba(P.white,a*.88);c.lineWidth=width;c.stroke();c.restore()
}
function asLeaf(c,x,y,size,rot,P,a,kind=0){
 if(a<.01)return;c.save();c.translate(x,y);c.rotate(rot);let s=size;
 c.beginPath();c.moveTo(0,s*.6);c.bezierCurveTo(-s*.65,0,-s*.58,-s*.5,0,-s);
 c.bezierCurveTo(s*.58,-s*.45,s*.61,0,0,s*.6);c.closePath();
 const g=c.createLinearGradient(0,s*.6,0,-s);g.addColorStop(0,rgba(P.rgb,0));g.addColorStop(.45,rgba(P.rgb,a*.7));g.addColorStop(1,rgba(P.white,a*.83));
 c.fillStyle=g;c.fill();c.strokeStyle=rgba(P.light,a*.68);c.lineWidth=.65;c.stroke();
 if(kind===1){c.beginPath();c.moveTo(0,s*.4);c.lineTo(0,-s*.85);c.stroke()}
 c.restore()
}
function asArc(c,x,y,rx,ry,start,end,P,a,width=.8){asStroke(c,track(s=>[x+rx*Math.cos(start+(end-start)*s),y+ry*Math.sin(start+(end-start)*s)],26),P,a,width)}
function asShard(c,x,y,r,rot,P,a){
 c.save();c.translate(x,y);c.rotate(rot);const pts=[[0,-r*1.5],[r*.58,-r*.2],[r*.34,r*.7],[0,r],[-r*.55,-r*.1],[0,-r*1.5]];
 c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.fillStyle=rgba(P.rgb,a*.28);c.fill();c.strokeStyle=rgba(P.light,a);c.lineWidth=.8;c.stroke();
 asStroke(c,[[0,-r*1.5],[0,r],[r*.58,-r*.2]],P,a*.7,.6);c.restore()
}
function asGlyph(c,x,y,r,angle,P,a,segments=4){
 c.save();c.translate(x,y);c.rotate(angle);const pts=track(s=>[Math.cos(s*TAU)*r,Math.sin(s*TAU)*r],segments);
 asStroke(c,pts,P,a,.75);asStroke(c,[[0,-r*.63],[0,r*.63],[-r*.43,0],[r*.43,0]],P,a*.72,.65);c.restore()
}
function ascensionPath(w,h,j,t,key){
 const side=j%2?1:-1,e=side>0?w:0,phase=t*(.72+(j%3)*.12)+j*1.6;
 // All energies take off from below, but their path changes by color.
 return s=>{const y=h+13-(h+33)*s,base=4+(j%3)*5,turn=key==='blue'?9:key==='teal'?7:key==='violet'?5:3.6;
  return [e+side*(base+Math.sin(s*Math.PI)*6+Math.sin(s*(key==='cyan'?22:9)+phase)*turn),y]
 }
}
function ascensionUpflow(c,w,h,t,key,P,I){
 const seed=ascensionProfiles[key][2],amp=.66+.34*(.5-.5*Math.cos(t*1.35+seed));
 const count=key==='teal'?3:key==='crimson'?4:2;
 for(let j=0;j<count;j++){
  const fn=ascensionPath(w,h,j,t,key),phase=t*.77+j;
  silk(c,fn,key==='teal'?12:key==='crimson'?10:7.0,P,(.24+.15*amp)*I,phase);
  const q=fract(t*(.27+(j%3)*.035)+hash(seed+j));const len=.31+.10*amp;
  const a=Math.max(0,q-len),b=Math.min(1,q+.02);if(b>a)asStroke(c,track(s=>fn(a+(b-a)*s),28),P,asFade(q)*.94*I,1.05);
 }
 for(let j=0;j<22;j++){
  const q=fract(t*(.23+hash(j+seed)*.18)+hash(j*7+seed)),side=j%2?1:-1,e=side>0?w:0;
  const x=e+side*(4+10*hash(j*3.1)+4*Math.sin(q*7+j)),y=h+12-q*(h+35);
  const a=asFade(q)*(.5+.5*hash(j))*I;
  if(key==='cyan'||key==='crimson'||key==='copper')asStroke(c,[[x,y+3+8*hash(j)],[x,y]],P,a,.75);
  else if(key==='rose'||key==='green')asLeaf(c,x,y,1.8+hash(j)*2,q*5+j,P,a*.7,1);
  else if(key==='silver')asShard(c,x,y,1.3+hash(j)*1.8,j+q*2,P,a*.75);
  else star(c,x,y,.65+hash(j)*1.15,P,a,j%8===0?1:0)
 }
}
// Each signature is an ascent, not an independent spatial anomaly.
function ascensionSignature(c,w,h,t,key,P,I){
 const seed=ascensionProfiles[key][2],q=fract(t/5.6+hash(seed)),charge=Math.pow(q,.66),release=asFade(q);
 const cx=w*.5,cy=-7;const A=I*(.60+.40*release);
 switch(key){
 case 'cyan':{
   // Successive bolts climb from different heights, fuse at the apex.
   for(let j=0;j<5;j++){
    const side=j%2?1:-1,e=side>0?w:0,u=fract(t*.59+j*.21),y=h+7-u*(h+8),pts=[];
    for(let k=0;k<=12;k++){const s=k/12;pts.push([e+side*(4+3*Math.sin(k*5+seed+j)+7*Math.sin(s*Math.PI)),y-24*s])}
    asStroke(c,pts,P,asFade(u)*.95*I,1.1)
   }
   for(let j=0;j<2;j++){const side=j?1:-1,fn=s=>[cx+side*(w*.48)*(1-s),-2-16*Math.sin(s*Math.PI*.5)+3*Math.sin(s*28+t*6+j)*Math.sin(Math.PI*s)];asStroke(c,track(fn,36),P,A,.95)}
   star(c,cx,-18,2.6+2*release,P,A,1);break
 }
 case 'violet':{
   // Two incomplete wings unfold, with feathers independently sliding upward.
   for(let j=0;j<2;j++){const side=j?1:-1,edge=j?w:0,open=.24+.76*release;
    for(let k=0;k<8;k++){const f=k/7,x=edge+side*(5+f*8),y=h*.60-f*h*.55,len=(25+23*f)*open;
     const path=curve([x,y],[x+side*len*.3,y-len*.16],[x+side*len*.48,y-len*.67],[x+side*len*.25,y-len]);
     silk(c,path,5.6+2*f,P,.66*A,t+j+k);asStroke(c,track(path,20),P,.50*A,.6)
    }
    const top=curve([edge,-1],[edge+side*18,-18],[cx+side*w*.19,-20],[cx+side*10,-10]);silk(c,top,5.5,P,A*.43,t+j);
   }star(c,cx,-12,2.4,P,A,1);break
 }
 case 'amber':{
   // A phoenix-like crest bursts from a pair of flames that race upwards.
   for(let j=0;j<7;j++){let side=j%2?1:-1,spread=(j>>1)*.13,x=cx+side*w*(.12+spread);
    let f=curve([x,0],[x+side*10,-9],[cx+side*w*.18,-13-9*release],[cx+side*w*.095,-25+7*Math.sin(t*2+j)]);
    silk(c,f,10-j*.64,P,A*.75,t*2+j);filament(c,track(f),1.05,P,A*.87,true)
   }
   for(let side of [-1,1]){const f=curve([cx+side*19,3],[cx+side*8,-9],[cx+side*3,-15],[cx,-27]);silk(c,f,8.2,P,A*.78,t*1.6+side);filament(c,track(f),1.1,P,A*.9,true)}star(c,cx,-25,2.8,P,A,1);
   for(let j=0;j<12;j++){let u=fract(t*.41+j*.083),x=cx+(hash(j+seed)-.5)*w*.68,y=-u*25;
    star(c,x,y,.8+hash(j)*1.3,P,asFade(u)*A,j%5===0?1:0)}break
 }
 case 'green':{
   // Deliberate growth: each stem reaches the canopy; leaves unfurl in sequence.
   for(let side of [-1,1]){let e=side>0?w:0;
    const path=s=>[e+side*(7+5*Math.sin(s*13+t*.6)),h*(1-s)-7*s];
    asStroke(c,track(path,45),P,A*.83,.85);
    for(let j=0;j<9;j++){let s=(j+.5)/10,[x,y]=path(s),open=asFade(fract(q+j*.092));asLeaf(c,x+side*5,y-5,3+6*open,side*(j%2?.70:-.7),P,A*.73,1)}
    let branch=curve([e,-3],[e+side*16,-11],[cx+side*w*.22,-29],[cx+side*2,-16]);asStroke(c,track(branch),P,A*.76,1);
    for(let j=1;j<=5;j++){let [x,y]=branch(j/6);asLeaf(c,x,y,3+4*release,side*(.6-j*.28),P,A*.85,1)}
   }
   for(let j=0;j<5;j++)asLeaf(c,cx,-12,4+4*release,j*TAU/5+t*.14,P,A*.66);break
 }
 case 'rose':{
   for(let j=0;j<18;j++){const u=fract(t*.24+j*.057),side=j%2?1:-1,x=u<.90?(side>0?w:0)+side*(7+8*Math.sin(u*10+j)):cx+side*w*.45*(1-(u-.90)*10),y=h*(1-u)-23*u;asLeaf(c,x,y,3+hash(j)*3.4,u*5+j,P,asFade(u)*A)}
   for(let j=0;j<10;j++){let angle=j*TAU/10+t*.16,r=7+9*release;asLeaf(c,cx+Math.sin(angle)*r,-11-Math.cos(angle)*r*.55,6+4*charge,angle,P,A*.84)}
   star(c,cx,-11,2.6,P,A,1);break
 }
 case 'blue':{
   for(let j=0;j<5;j++){const side=j%2?1:-1,e=side>0?w:0;
    const fn=s=>[e+side*(6+(j%3)*4+7*Math.sin(s*TAU*1.5-t*1.45+j)),h+5-s*(h+24)];
    silk(c,fn,6.7,P,.40*A,t-j);filament(c,track(fn),.65,P,.73*A,true)
   }
   for(let j=0;j<3;j++){const wave=curve([w*.08,-j*3],[w*.32,-24-j*1.6],[w*.62,-4+j*2],[w*.93,-21+4*Math.sin(t+j)]);silk(c,wave,4.4,P,.45*A,t+j)}
   for(let j=0;j<11;j++){const u=fract(t*.33+j*.091),x=w*(.10+.8*hash(j)),y=-3-u*21;star(c,x,y,1+hash(j)*1.6,P,asFade(u)*A,0)}break
 }
 case 'indigo':{
   for(let side of [-1,1]){const e=side>0?w:0;let points=[];for(let j=0;j<7;j++){const u=j/6,x=e+side*(7+8*Math.sin(j*1.65)),y=h-8-u*(h+3);points.push([x,y]);if(j){const a=points[j-1],b=points[j];asStroke(c,[a,[a[0]+side*7,b[1]],b],P,A*.6,.7)}star(c,x,y,1.4+1.4*Math.pow(Math.sin(t*2-j*.55),2),P,A,1)}}
   let constellation=[[w*.12,-5],[w*.23,-17],[w*.40,-12],[cx,-26],[w*.60,-12],[w*.77,-17],[w*.88,-5]];
   asStroke(c,constellation,P,A*.91,.75);for(let j=0;j<constellation.length;j++)star(c,...constellation[j],j===3?3:1.4,P,A*.9,1);break
 }
 case 'magenta':{
   for(let j=0;j<10;j++){let u=fract(t*.20+j*.10),side=j%2?1:-1,e=side>0?w:0;asGlyph(c,e+side*(8+4*Math.sin(u*6)),h+5-u*(h+12),3.4+u*2.3,t*.5+j,P,asFade(u)*A,j%2?4:3)}
   for(let j=0;j<3;j++){let r=7+j*4+charge*2;asArc(c,cx,-9,r*1.8,r*.67,-Math.PI*.94+t*.13+j*.65,Math.PI*.46+t*.13+j*.65,P,A*.86,.75)}
   for(let j=0;j<3;j++)asGlyph(c,cx+(j-1)*w*.20,-7-7*(j===1),5+release*2,t*.28+j,P,A,j===1?6:4);break
 }
 case 'crimson':{
   for(let j=0;j<4;j++){const u=fract(t*.57+j*.25),y=h+7-u*(h+13);for(let side of [-1,1]){const e=side>0?w:0,fn=curve([e,y+8],[e+side*(20+9*release),y+3],[e+side*9,y-9],[e+side*5,y-15]);silk(c,fn,7+release*2,P,asFade(u)*.9*I,t+j);filament(c,track(fn),1.2,P,asFade(u)*I,true)}}
   for(let j=0;j<9;j++){const x=w*(.10+j*.10),f=curve([x,4],[x+9*Math.sin(t*2+j),-5],[x-5*Math.sin(t+j),-18],[x+6*Math.sin(t*1.4+j),-9-17*Math.pow(Math.sin(t*1.4+j),2)]);silk(c,f,8.5,P,.70*A,t*2+j)}break
 }
 case 'copper':{
   for(let j=0;j<12;j++){const side=j%2?1:-1,e=side>0?w:0,u=fract(t*.20+j*.0833),x=e+side*(7+10*u*u),y=h+4-u*(h+25),a=asFade(u)*I;
    if(u<.66){asArc(c,x,y,3.5,6.6,(j%2)*.4,TAU+(j%2)*.4,P,a*.9,1.25)}
    else{for(let k=0;k<2;k++)asShard(c,x+side*(k?1:-1)*5*(u-.65)*4,y+(k?2:-2),2.6,t*2+k,P,a*.9)}
   }
   for(let j=0;j<7;j++){const u=fract(t*.37+j*.143);asStroke(c,[[cx+(j-3)*w*.115,-2],[cx+(j-3)*w*.13,-8-16*u]],P,asFade(u)*A,1.05)}
   asArc(c,cx,-2,w*.30,15,Math.PI*1.08,Math.PI*1.49,P,A,.95);asArc(c,cx,-2,w*.30,15,Math.PI*1.55,Math.PI*1.92,P,A,.95);break
 }
 case 'gold':{
   const lift=4+14*release,span=w*.40;let pts=[[cx-span,-1],[cx-span*.74,-lift*.78],[cx-span*.46,-lift*.48],[cx-span*.26,-lift-3],[cx-4,-lift*.64]];
   asStroke(c,pts,P,A,1.25);asStroke(c,pts.map(p=>[w-p[0],p[1]]),P,A,1.25);
   for(let j=0;j<7;j++){const x=cx+(j-3)*span/3,u=fract(t*.30+j*.13),y=-3-15*u;asStroke(c,[[x,y+10],[x,y]],P,asFade(u)*A,.86)}
   for(let j=0;j<2;j++){const a=Math.PI*(1.06+j*.48);asArc(c,cx,-2,span,19,a,a+.42*Math.PI,P,A*.47,.6)}
   star(c,cx,-lift-4,2.7+release,P,A,1);break
 }
 case 'lime':{
   for(let j=0;j<14;j++){const side=j%2?1:-1,e=side>0?w:0,u=fract(t*.25+j/14),x=e+side*(8+6*Math.sin(u*7+j)),y=h+3-u*(h+18),r=2+4*Math.sin(Math.PI*u),a=asFade(u)*A;
    if(u<.60){asArc(c,x,y,r,r*1.2,0,TAU,P,a,.65);star(c,x,y,r*.32,P,a,0)}
    else{asLeaf(c,x-2,y,r,-.8,P,a);asLeaf(c,x+2,y,r,.8,P,a)}
   }
   for(let j=0;j<6;j++){let r=4+3*Math.sin(t*1.2+j),x=w*(.18+j*.128),y=-7-7*Math.sin(j*Math.PI/5);asLeaf(c,x-3,y,r,-.7,P,A);asLeaf(c,x+3,y,r,.7,P,A)}break
 }
 case 'teal':{
   for(let j=0;j<5;j++){const side=j%2?1:-1,e=side>0?w:0,fn=s=>[e+side*(5+(j%3)*4+9*Math.sin(s*13-t*.8+j)*Math.sin(s*Math.PI)),h+4-s*(h+24)];silk(c,fn,8,P,.40*A,t*.8+j)}
   for(let j=0;j<4;j++){const fn=s=>[w*(.04+.92*s),-5-13*Math.sin(Math.PI*s)+5*Math.sin(s*10-t*.9+j)+j*2];silk(c,fn,5.7,P,.43*A,t+j)}
   for(let j=0;j<10;j++){const u=fract(t*.21+j*.1),x=w*(.08+.84*hash(j+seed));star(c,x,-5-u*21,.9+hash(j)*1.5,P,asFade(u)*A,j%5===0?1:0)}break
 }
 case 'silver':{
   for(let j=0;j<12;j++){const u=fract(t*.18+j/12),side=j%2?1:-1,e=side>0?w:0,x=e+side*(7+8*Math.sin(Math.PI*u)),y=h+5-u*(h+20),a=asFade(u)*A;
    asShard(c,x,y,3.2+3*u,t*.48+j*.7,P,a);asStroke(c,[[x,y+8],[x,y+2]],P,a*.45,.7)}
   for(let j=0;j<7;j++){const u=(j-3)/3,x=cx+u*w*.30,y=-9-(1-Math.abs(u))*10-3*release;asShard(c,x,y,4+5*(1-Math.abs(u)),u*.55+t*.12,P,A*.92)}
   star(c,cx,-24,2.4,P,A,1);break
 }
 }
}
function paintAscendedOuter(c,w,h,pad,t,key,I=1){
 if(!ascensionProfiles[key])key='cyan';const P=ascPalette(key);c.save();c.translate(pad,pad);
 const pulse=.60+.40*Math.sin(t*.85+ascensionProfiles[key][2])**2;
 bloom(c,w*.50,h-1,w*.48,38,P.rgb,.21*I);
 bloom(c,w*.50,0,w*.51,45,P.rgb,.36*I*pulse);
 bloom(c,1,h*.52,36,h*.52,P.rgb,.18*I);bloom(c,w-1,h*.52,36,h*.52,P.rgb,.18*I);
 const u=fract(t/3.7+hash(ascensionProfiles[key][2])); const build=asFade(u);
 const lower=curve([w*.16,h+4],[w*.32,h+17+9*build],[w*.70,h+16+9*build],[w*.85,h+5]);
 silk(c,lower,5.9+4*build,P,.28*I*build,t*.85);
 ascensionUpflow(c,w,h,t,key,P,I);ascensionSignature(c,w,h,t,key,P,I);
 // At the final stage the streams lift above the card and attempt to coalesce.
 // The small gathering point never becomes a permanent divine halo.
 const seed=ascensionProfiles[key][2],phase=fract(t/5.6+hash(seed)),focus=Math.pow(Math.sin(Math.PI*phase),3);
 for(let j=0;j<8;j++){
  const s=fract(t*.34+hash(seed+j)),side=j%2?1:-1;
  const x=w*.50+side*w*.46*(1-s),y=-4-(17+5*focus)*Math.sin(s*Math.PI*.5);
  const a=asFade(s)*(.43+.51*focus)*I;
  if(key==='silver')asShard(c,x,y,1.9+s,t*.5+j,P,a);
  else if(key==='green'||key==='rose'||key==='lime')asLeaf(c,x,y,1.9+s,side*(1-s)*1.1,P,a);
  else if(key==='copper'||key==='cyan'||key==='crimson')asStroke(c,[[x+side*6,y+1],[x,y]],P,a,.85);
  else star(c,x,y,.9+s*.65,P,a,j%5===0?1:0);
 }
 const surge=Math.exp(-Math.pow((phase-.74)*11,2));bloom(c,w*.5,-18,26,15,P.light,.39*surge*I);
 if(surge>.05)star(c,w*.5,-20,2.0+3*surge,P,surge*.89*I,1);
 c.restore()
}
function paintAscendedInner(c,w,h,t,key,I=1){
 if(!ascensionProfiles[key])key='cyan';const P=ascPalette(key),seed=ascensionProfiles[key][2];c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 bloom(c,w*.49,h,w*.54,75,P.rgb,.18*I);bloom(c,w*.79,0,w*.60,115,P.rgb,.20*I);
 // Faint streaks travel upward under the border and content; no pulsing opacity on text.
 for(let j=0;j<5;j++){const q=fract(t*.26+hash(seed+j)),side=j%2?1:-1,x=side>0?w-4-j*2:4+j*2,y=h+20-q*(h+40);asStroke(c,[[x,y+18],[x+Math.sin(t+j)*2,y]],P,asFade(q)*.36*I,.65)}
 c.restore()
}

// Four saturated accents, with three independent visual languages per accent.
// Black uses a genuinely dark body with neutral backlighting, not a purple or grey recolor.
const extraAuraProfiles={
 black:{rgb:[11,11,14],light:[129,134,145],white:[232,235,239],seed:173},
 scarlet:{rgb:[255,0,0],light:[255,48,41],white:[255,206,169],seed:181},
 white:{rgb:[240,242,246],light:[255,255,255],white:[255,255,255],seed:191},
 orange:{rgb:[255,97,0],light:[255,157,27],white:[255,244,192],seed:203}
};
function isExtraAura(key){return Object.hasOwn(extraAuraProfiles,key)}
function extraDarkRibbon(c,fn,width,t,a,P){
 const pts=track(fn,34),l=[],r=[];
 for(let k=0;k<pts.length;k++){
  const s=k/(pts.length-1),p=pts[k],v0=pts[Math.max(0,k-1)],v1=pts[Math.min(pts.length-1,k+1)],dx=v1[0]-v0[0],dy=v1[1]-v0[1],len=Math.hypot(dx,dy)||1;
  const d=width*Math.pow(Math.sin(s*Math.PI),.72)*(.79+.21*Math.sin(s*19-t));
  l.push([p[0]-dy/len*d,p[1]+dx/len*d]);r.push([p[0]+dy/len*d,p[1]-dx/len*d])
 }
 c.save();c.beginPath();l.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));r.slice().reverse().forEach(p=>c.lineTo(...p));c.closePath();
 c.shadowColor=rgba(P.light,a*.40);c.shadowBlur=8;c.fillStyle=rgba([2,2,4],a*.98);c.fill();c.shadowBlur=0;
 filament(c,l,.8,P,a*.71,true);filament(c,r,.55,P,a*.44);c.restore()
}
function extraArc(c,x,y,rx,ry,angle,start,span,P,a,width){
 const co=Math.cos(angle),si=Math.sin(angle),fn=s=>{const p=start+s*span,X=rx*Math.cos(p),Y=ry*Math.sin(p);return[x+X*co-Y*si,y+X*si+Y*co]};
 filament(c,track(fn,40),width,P,a,true)
}
function extraFeather(c,x,y,size,angle,P,a){
 c.save();c.translate(x,y);c.rotate(angle);const g=c.createLinearGradient(0,0,0,-size);g.addColorStop(0,rgba(P.light,0));g.addColorStop(.53,rgba(P.light,a*.65));g.addColorStop(1,rgba(P.white,a));
 c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-size*.42,-size*.36,-size*.12,-size*.90,0,-size);
 c.bezierCurveTo(size*.31,-size*.78,size*.35,-size*.30,0,1);c.fillStyle=g;c.fill();
 c.strokeStyle=rgba(P.white,a*.55);c.lineWidth=.65;c.stroke();c.beginPath();c.moveTo(0,0);c.lineTo(0,-size*.85);c.stroke();c.restore()
}
function extraShard(c,x,y,r,angle,P,a,dark=false){
 c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(0,-r*1.45);c.lineTo(r*.66,-r*.28);c.lineTo(r*.27,r*.78);c.lineTo(-r*.57,r*.48);c.closePath();c.fillStyle=rgba(dark?[3,3,7]:P.rgb,a*.65);c.fill();c.strokeStyle=rgba(P.light,a*.8);c.lineWidth=.8;c.stroke();c.restore()
}
function extraParticles(c,w,h,t,P,I,mode='rise',n=26){
 for(let j=0;j<n;j++){
  const u=fract(t*(.22+hash(j+P.seed)*.25)+hash(j*2.8+P.seed)),a=Math.sin(Math.PI*u)*(.50+.5*hash(j))*I;
  if(mode==='fall'||mode==='rise'){
   const side=j%2?1:-1,e=side>0?w:0,x=e+side*(5+hash(j)*16+3*Math.sin(u*8+j)),y=mode==='rise'?h+8-u*(h+30):-18+u*(h+27);
   if(P.seed===173)extraShard(c,x,y,1.8+1.5*hash(j),t*.7+j,P,a,true);
   else if(mode==='fall'&&j%3===0)extraShard(c,x,y,2+hash(j)*2,j+t,P,a);
   else {star(c,x,y,.55+hash(j)*1.25,P,a,j%7===0?1:0);if(mode==='rise'&&j%3===0)asStroke(c,[[x,y+7],[x,y]],P,a*.73,.75)}
  }else{const theta=hash(j*7+P.seed)*TAU+t*.16,r=w*.48+17*hash(j),x=w*.5+r*Math.cos(theta),y=h*.5+(h*.55+12*hash(j))*Math.sin(theta);
   if(x>0&&x<w&&y>0&&y<h)continue;star(c,x,y,.6+hash(j)*1.4,P,a,j%5===0?1:0)
  }
 }
}
function extraDivine(c,w,h,t,key,P,I){
 const p=.72+.28*Math.sin(t*.85),cx=w*.5;
 if(key==='black'){
  // Absolute night: huge dark flowing mantle, with thin moonlight caught at its edges.
  const rim={...P,rgb:[82,87,95]};bloom(c,cx,-1,w*.47,37,rim.rgb,.35*I);
  for(let side of [-1,1]){
   const e=side>0?w:0;
   for(let j=0;j<2;j++){const fn=s=>[e+side*(8+6*j+9*Math.sin(s*9+t*.72+j)*Math.sin(Math.PI*s)),h+4-s*(h+12)];extraDarkRibbon(c,fn,10-2*j,t+j,.94*I,rim)}
   const path=curve([e+side*6,h*.35],[e+side*28,-15],[cx+side*w*.16,-33],[cx+side*4,-7]);extraDarkRibbon(c,path,10,t, .95*I,rim)
  }
  // Three moving, occult arcs, no chromatic tint.
  for(let j=0;j<3;j++)extraArc(c,cx,-1,25+j*7,15+j*4,.14*j,-Math.PI*.95+t*.34+j*.7,Math.PI*.81,rim,.76*I,.85);
  extraParticles(c,w,h,t,rim,I,'orbit',28);
 }else if(key==='scarlet'){
  // Royal thunder: thick scarlet lightning travels around the card, not crimson flames.
  bloom(c,w*.92,0,92,47,P.rgb,.42*I);bloom(c,0,h*.82,50,100,P.rgb,.35*I);
  for(let side of [-1,1]){
   const e=side>0?w:0;
   for(let j=0;j<3;j++){const q=fract(t*.39+j*.33),pts=track(s=>[e+side*(7+5*j+5*Math.sin(s*34+t*3.7+j)+5*Math.sin(s*12-j)),h+6-(h+14)*s],46);
    filament(c,pts,1.1+j*.2,P,(.34+.54*asFade(q))*I,j===2);
    const at=pts[Math.floor(q*38)],length=10+8*hash(j);asStroke(c,[at,[at[0]+side*length*.65,at[1]-7],[at[0]+side*length,at[1]-14]],P,.74*asFade(q)*I,1)
   }
  }
  // A blood-red corona of spear-like rays sweeps across the top.
  for(let j=0;j<9;j++){const a=Math.PI+(j/8)*Math.PI,rr=11+13*Math.pow(Math.sin(t*1.2-j*.55),2),x=cx+w*.43*Math.cos(a),y=4+rr*Math.sin(a);asStroke(c,[[x,2],[x+6*Math.cos(a),y]],P,.9*I,.95)}
  extraParticles(c,w,h,t,P,I,'orbit',28)
 }else if(key==='white'){
  // Halo of a seraph: individual feathers fan, fold and shed luminous snow.
  bloom(c,cx,-4,w*.50,51,P.white,.31*I);bloom(c,0,h*.6,55,90,P.light,.14*I);
  for(let side of [-1,1]){
   const e=side>0?w:0;
   for(let j=0;j<9;j++){const s=j/8,op=.69+.31*Math.sin(t*.92+s*2.2),x=e+side*(4+8*s),y=h*.76-s*h*.81;extraFeather(c,x,y,12+13*op,side*(.77+.49*s+.24*Math.sin(t+j*.32)),P,(.54+.36*s)*I)}
   const wing=curve([e,h*.41],[e+side*26,h*.05],[cx+side*w*.28,-31],[cx+side*5,-10]);silk(c,wing,10,P,.47*I,t*1.1)
  }
  extraArc(c,cx,-8,37,15,0,Math.PI*.92,Math.PI*1.16,P,.85*I,1.3);
  for(let j=0;j<16;j++){const u=fract(t*.19+j/16),x=w*(.10+.8*hash(j)),y=-28+u*31;star(c,x,y,1.1+hash(j),P,asFade(u)*I,j%5===0?1:0)}
  extraParticles(c,w,h,t,P,I,'orbit',22)
 }else{
  // Solar forge: fluid molten loops stretch like solar prominences.
  bloom(c,w*.85,-3,94,50,P.rgb,.41*I);bloom(c,0,h*.83,58,85,P.rgb,.28*I);
  for(let side of [-1,1]){
   const e=side>0?w:0;
   for(let j=0;j<4;j++){const start=h*(.14+j*.22),len=h*.26,phase=t*.92+j*1.35;
    const f=curve([e,start],[e+side*(14+12*p),start-len*.30],[e+side*(22+2*Math.sin(phase)),start-len*.80],[e,start-len]);
    silk(c,f,7.5+Math.sin(phase)*2,P,.62*I,phase);filament(c,track(f),1.1,P,.78*I,true)
   }
  }
  for(let j=0;j<5;j++){const f=curve([w*(.12+j*.17),2],[w*(.17+j*.17),-21-8*Math.sin(t+j)],[w*(.28+j*.13),-26],[w*(.31+j*.13),3]);silk(c,f,7.3,P,.55*I,t+j)}
  extraParticles(c,w,h,t,P,I,'rise',28)
 }
}
function extraCorrupted(c,w,h,t,key,P,I){
 const dark=key==='black',white=key==='white',cx=w*.5;
 const tint=dark?{...P,rgb:[28,28,33],light:[124,126,132],white:[185,187,194]}:white?{...P,rgb:[177,180,183],light:[221,224,226],white:[250,250,249]}:{...P,rgb:statusMix(P.rgb,[25,3,0],.42),light:statusMix(P.light,[185,43,32],.18)};
 bloom(c,w*.97,0,68,74,tint.rgb,.26*I);bloom(c,0,h*.65,54,100,tint.rgb,.28*I);
 if(dark){
  // Living black tar, uneven claws stretch and curl back into their host.
  for(let j=0;j<7;j++){const p=edgePoint((j+.36)/7,w,h),q=.35+.65*ease(cycle(t,4.6+j*.2,j*.17)),side=[-p.ny,p.nx],fn=s=>[p.x+p.nx*(34*q*s)+side[0]*Math.sin(s*10+t*.9+j)*12*Math.sin(s*Math.PI),p.y+p.ny*(34*q*s)+side[1]*Math.sin(s*10+t*.9+j)*12*Math.sin(s*Math.PI)];
   extraDarkRibbon(c,fn,11,t+j,.98*I,tint);let [x,y]=fn(.73);
   const branch=curve([x,y],[x+side[0]*8,y+side[1]*8],[x+p.nx*12,y+p.ny*12],[x+p.nx*18+side[0]*6,y+p.ny*18+side[1]*6]);extraDarkRibbon(c,branch,4.5,t+j,.88*I,tint)
  }
  for(let side of [-1,1]){const e=side>0?w:0,f=curve([e,h*.12],[e+side*23,h*.35],[e+side*4,h*.72],[e,h*.96]);extraDarkRibbon(c,f,11+3*Math.sin(t*.9+side),t,.98*I,tint);
   for(let j=1;j<5;j++){const [x,y]=f(j/5),branch=curve([x,y],[x+side*10,y+5],[x+side*17,y+11],[x+side*19,y+19]);extraDarkRibbon(c,branch,5,t+j,.93*I,tint)}
  }
  extraParticles(c,w,h,t,tint,I,'fall',24)
 }else if(white){
  // Porcelain plague: a brittle pale crust grows, dark fractures split it.
  for(let j=0;j<8;j++){const p=edgePoint((j+.25)/8,w,h),u=fract(t*.17+j*.13),n=[p.nx,p.ny],s=[-p.ny,p.nx],l=9+18*asFade(u);
   for(let k=0;k<3;k++){let x=p.x+n[0]*l*.65+s[0]*(k-1)*8,y=p.y+n[1]*l*.65+s[1]*(k-1)*8;extraShard(c,x,y,(4+k*2)*(0.5+asFade(u)),t*.27+j+k,tint,.84*I);let pts=[[p.x,p.y],[x+n[0]*3+s[0]*4,y+n[1]*3+s[1]*4],[x+n[0]*8,y+n[1]*8]];asStroke(c,pts,tint,.74*I,.85)}
  }
  for(let side of [-1,1]){const e=side>0?w:0;const f=s=>[e+side*(5+7*Math.sin(s*20+t*.5)),h*s];extraDarkRibbon(c,f,5,t,.85*I,tint)}
  extraParticles(c,w,h,t,tint,I,'fall',30)
 }else if(key==='scarlet'){
  // Red infection pumps through branching capillaries in rhythmic surges.
  for(let side of [-1,1]){
   const e=side>0?w:0;
   for(let j=0;j<4;j++){const root=[e,h*(.10+j*.25)];const progress=.30+.70*Math.pow(Math.sin(t*1.18+j*.7),2);growTendril(c,root,[side,0],29+11*hash(j),8.2,tint,181+j,t,progress,8)}
   const path=curve([e,h*.95],[e+side*24,h*.75],[e+side*3,h*.32],[e+side*9,0]);paintInkRibbon(c,track(path),11,tint,.93,t,.86)
  }
  for(let j=0;j<12;j++){const p=edgePoint(fract(t*.025+j*.083),w,h);const u=fract(t*.51+j*.084),r=2+6*asFade(u);pulseRing(c,p.x+p.nx*9,p.y+p.ny*9,r,tint,asFade(u)*.77*I,t,true)}
  extraParticles(c,w,h,t,tint,I,'fall',23)
 }else{
  // Carbonized lacerations carry molten orange light beneath cracked black crust.
  for(let j=0;j<8;j++){const p=edgePoint((j+.5)/8,w,h),a=.45+.55*Math.sin(t*.8+j)**2,s=[-p.ny,p.nx],fn=v=>[p.x+p.nx*(22+7*a)*v+s[0]*6*Math.sin(v*10+t+j),p.y+p.ny*(22+7*a)*v+s[1]*6*Math.sin(v*10+t+j)];
   paintInkRibbon(c,track(fn),10,tint,.94,t+j,.92);brokenPath(c,fn,tint,203+j,t,I*.9)
  }
  for(let side of [-1,1]){const e=side>0?w:0;const f=s=>[e+side*(7+4*Math.sin(s*23+t*1.2)+5*Math.sin(s*8-t)),h*(.06+.88*s)];
    paintInkRibbon(c,track(f),10+2*Math.sin(t+side),tint,.94,t,.86);brokenPath(c,f,tint,203+side,t,I*.85)
  }
  for(let j=0;j<15;j++){const u=fract(t*.39+j/15),p=edgePoint(hash(j+203),w,h);const x=p.x+p.nx*(5+u*22),y=p.y+p.ny*(5+u*22);extraShard(c,x,y,1.8+hash(j)*2.2,u*3+j,tint,asFade(u)*I,true);star(c,x+1,y-1,.9,tint,asFade(u)*I)}
 }
}
function extraEntity(c,w,h,t,key,P,I){
 const cx=w*.5,progress=fract(t/5.3+hash(P.seed)),a=asFade(progress);
 bloom(c,cx,h,w*.47,32,P.rgb,.27*I);bloom(c,cx,0,w*.48,42,key==='black'?P.light:P.rgb,.27*I*a);
 if(key==='black'){
  // Chains of shadow shed their weight, rise, and gather into an unfinished dark crown.
  const rim={...P,rgb:[75,78,85]};for(let side of [-1,1]){const e=side>0?w:0;
   for(let j=0;j<3;j++){const u=fract(t*.19+j*.33),f=s=>[e+side*(5+6*j+7*Math.sin(s*10-t*.91+j)),h+8-(h+27)*s];extraDarkRibbon(c,f,8-j,t,.91*I,rim);const [x,y]=f(u);extraShard(c,x,y,5,t*.7+j,rim,asFade(u)*I,true)}
   const crest=curve([e,-2],[e+side*15,-24],[cx+side*w*.16,-25],[cx+side*6,-15]);extraDarkRibbon(c,crest,8*a+3,t,.91*I,rim);
  }
  for(let j=0;j<7;j++){const u=fract(t*.28+j/7),x=cx+(j-3)*w*.106*(1-u),y=-2-u*24;extraShard(c,x,y,4+3*u,j+t*.34,rim,asFade(u)*I,true)}
  extraParticles(c,w,h,t,rim,I,'rise',24)
 }else if(key==='scarlet'){
  // Pressure breaks consecutive limits: expanding red shock-fronts race up the sides.
  for(let side of [-1,1]){const e=side>0?w:0;
   for(let j=0;j<6;j++){const u=fract(t*.48+j/6),y=h+7-u*(h+20),length=6+17*asFade(u),pts=[[e,y+4],[e+side*length*.62,y-2],[e+side*length,y-5],[e+side*length*.5,y-9],[e,y-13]];asStroke(c,pts,P,asFade(u)*I,1.4);
    bloom(c,e+side*length*.5,y,16,12,P.rgb,asFade(u)*.20*I)
   }
   const f=s=>[e+side*(8+7*Math.sin(s*18-t*2.6)),h+7-s*(h+19)];silk(c,f,8,P,.62*I,t*2)
  }
  for(let j=0;j<6;j++){const u=fract(t*.44+j*.166),x=cx+(j-2.5)*w*.14,y=-3-24*u;asStroke(c,[[x,y+10],[x+3*Math.sin(t+j),y],[x+6*Math.sin(t+j),y-5]],P,asFade(u)*I,1.15)}
  star(c,cx,-19,2.3+3*a,P,.85*I,1);extraParticles(c,w,h,t,P,I,'rise',32)
 }else if(key==='white'){
  // The unformed angel climbs on broken ascending steps; feathers only emerge at the summit.
  for(let side of [-1,1]){const e=side>0?w:0;
   for(let j=0;j<8;j++){const u=fract(t*.21+j/8),x=e+side*(5+11*u),y=h+4-u*(h+25),wide=4+10*u;asStroke(c,[[x-side*2,y+6],[x,y],[x+side*wide,y],[x+side*wide,y-4]],P,asFade(u)*I,.95);
    if(u>.72)extraFeather(c,x,y,11,side*.6,P,asFade(u)*I)
   }
   const beam=curve([e,h],[e+side*24,h*.77],[e+side*6,h*.20],[e,-17]);silk(c,beam,9,P,.47*I,t)
  }
  for(let j=0;j<7;j++){const u=fract(t*.23+j/7),x=cx+(j-3)*w*.12*(1-u),y=-1-u*26;extraFeather(c,x,y,7+5*u,(j-3)*.26,P,asFade(u)*I)}
  star(c,cx,-24,2+2*a,P,.88*I,1);extraParticles(c,w,h,t,P,I,'rise',26)
 }else{
  // Fire climbs as a pair of accelerating jets, condenses, then ignites a new stage.
  for(let side of [-1,1]){const e=side>0?w:0;
   for(let j=0;j<4;j++){const u=fract(t*.33+j*.25),y=h+7-u*(h+24),x=e+side*(6+j*4);const f=curve([x,y+32],[x+side*5,y+11],[x+side*10*Math.sin(t*2+j),y-7],[x,y-20]);silk(c,f,8.5-j,P,asFade(u)*.83*I,t+j);filament(c,track(f),1.1,P,asFade(u)*I,true)}
   const crest=curve([e,0],[e+side*9,-24],[cx+side*w*.18,-18],[cx+side*4,-23]);silk(c,crest,7.5,P,.62*I,t)
  }
  for(let j=0;j<9;j++){const u=fract(t*.52+j/9),x=cx+(j-4)*w*.083*(1-u),y=-1-27*u;asStroke(c,[[x,y+9],[x,y]],P,asFade(u)*I,1.1);star(c,x,y,1+hash(j)*1.1,P,asFade(u)*I,j%4===0?1:0)}
  star(c,cx,-22,2.5+2.5*a,P,.95*I,1);extraParticles(c,w,h,t,P,I,'rise',29)
 }
}
function paintExtraOuter(c,w,h,pad,t,key,status,I=1){
 const P=extraAuraProfiles[key];c.save();c.translate(pad,pad);
 if(status==='divindade')extraDivine(c,w,h,t,key,P,I);
 else if(status==='corrompido')extraCorrupted(c,w,h,t,key,P,I);
 else if(status==='entidade')extraEntity(c,w,h,t,key,P,I);
 c.restore()
}
function paintExtraInner(c,w,h,t,key,status,I=1){
 const P=extraAuraProfiles[key],black=key==='black';c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 const pulse=.65+.35*Math.sin(t*.83)**2;
 if(black){
  bloom(c,w*.90,0,w*.55,112,[0,0,0],.45*I);bloom(c,0,h,w*.5,67,P.light,.075*I*pulse);
 }else{
  bloom(c,w*.97,0,w*.57,110,P.rgb,(status==='corrompido'?.11:.18)*I*pulse);bloom(c,0,h,w*.48,66,P.light,.09*I)
 }
 if(status==='corrompido'){
  for(let j=0;j<3;j++){const f=curve([w+2,h*.19+j*25],[w-24,h*.21+j*25],[w-4,h*.32+j*25],[w-15,h*.37+j*25]);if(black)extraDarkRibbon(c,f,5,t+j,.79*I,P);else paintInkRibbon(c,track(f,24),4.3,P,.57,t+j,.58)}
 }else if(status==='entidade'){
  for(let j=0;j<4;j++){const u=fract(t*.31+j*.25),x=j%2?w-6:7,y=h+14-u*(h+28);asStroke(c,[[x,y+14],[x,y]],P,asFade(u)*.43*I,.7)}
 }else{
  const f=curve([w*.61,0],[w*.83,6],[w-6,29],[w+3,52]);filament(c,track(f),.8,P,.24*I,true)
 }
 c.restore()
}

export const divineAuraAccents = Object.freeze([...Object.keys(recipes),...Object.keys(extraAuraProfiles)]);
export const specialAuraAccents = Object.freeze([...Object.keys(conceptualProfiles),...Object.keys(extraAuraProfiles)]);
export const entityAuraAccents = Object.freeze([...Object.keys(ascensionProfiles),...Object.keys(extraAuraProfiles)]);

/** Keep the original divine recipes unchanged; the entity status uses the approved ascension animation. */
export function paintNpcOuter(ctx,width,height,pad,time,theme,status,intensity=1){
 if(isExtraAura(theme)){paintExtraOuter(ctx,width,height,pad,time,theme,status,intensity);return}
 if(status==="corrompido")paintCorruptedConcept(ctx,width,height,pad,time,theme,intensity);
 else if(status==="entidade")paintAscendedOuter(ctx,width,height,pad,time,theme,intensity);
 else if(status==="divindade")paintOuter(ctx,width,height,pad,time,theme,intensity);
}
export function paintNpcInner(ctx,width,height,time,theme,status,intensity=1){
 if(isExtraAura(theme)){paintExtraInner(ctx,width,height,time,theme,status,intensity);return}
 if(status==="corrompido")paintCorruptedInner(ctx,width,height,time,theme,intensity);
 else if(status==="entidade")paintAscendedInner(ctx,width,height,time,theme,intensity);
 else if(status==="divindade")paintInner(ctx,width,height,time,theme,intensity);
}
export { paintOuter, paintInner };
