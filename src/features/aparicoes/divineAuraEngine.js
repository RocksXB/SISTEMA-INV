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
function paintOuter(c,w,h,pad,t,theme,I=1){const key=recipes[theme]?theme:'cyan',P=themes[key];c.save();c.translate(pad,pad);recipes[key](c,w,h,t,P,I);c.restore()}
function paintInner(c,w,h,t,theme,I=1){
 if(theme==='gold'||theme==='violet'||theme==='crimson'){inside(c,w,h,t,theme==='crimson'?'red':theme,I);return}
 const P=themes[theme]||themes.cyan,pulse=.75+.25*Math.sin(t*.9);c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 bloom(c,w*.98,3,w*.65,112,P.rgb,.13*I*pulse);bloom(c,w*.03,h*.9,w*.4,80,P.light,.075*I);
 const f=curve([w*.40,0],[w*.69,10+Math.sin(t*.9)*5],[w+8,20],[w+3,60]);filament(c,track(f),.7,P,.22*I,true);
 for(let i=0;i<8;i++){let q=fract(t*.14+hash(i*3)),x=w*(.87+hash(i*2)*.12),y=h*(.06+hash(i*5)*.18)-q*9;star(c,x,y,.55,P,Math.sin(q*Math.PI)*.3*I)}
 c.restore()
}

export const divineAuraAccents = Object.freeze(Object.keys(recipes));
export { paintOuter, paintInner };
