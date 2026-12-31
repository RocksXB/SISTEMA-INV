// All twelve compositions share a 300 × 380 design space.
// Draw the interior first so the moving silhouettes can cross the edges.
export function paintExtraOuter(c, w, h, pad, t, key, status) {
  const s = {divindade: 0, corrompido: 1, entidade: 2}[status];
  c.save();
  c.translate(pad, pad);
  c.scale(w / 300, h / 380);
  interior(c, key, s, t);
  if ((s === 0 && key === "scarlet") || (s === 1 && key !== "white")) {
    paintPlasmaAndDecay(c, key, s, t);
  } else {
    [divina, corrupta, entidade][s](c, key, t, 300, 380);
  }
  c.restore();
}

function divina(c,k,t,w,h) {
  c.save();
  c.scale(w/300,h/380);
  const {sin:S,cos:C,PI,abs:A,pow:P}=Math;
  const black=k==='black', white=k==='white', red=k==='scarlet';
  const rgb=black?'195,216,235':white?'246,252,255':red?'255,5,0':'255,114,0';
  const color=(a,v=rgb)=>'rgba('+v+','+Math.max(0,Math.min(a,1))+')';
  const frac=x=>x-Math.floor(x);
  const glow=(x,y,w,h,a,v=rgb)=>{
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color(a,v));g.addColorStop(.36,color(.47*a,v));g.addColorStop(1,color(0,v));
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  const spark=(x,y,r,alpha,col=rgb)=>{
    c.fillStyle=color(alpha,col);c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();
  };
  const light=(x,y,r,a)=>{
    glow(x,y,r*1.9,r*1.9,a*.8);
    c.beginPath();c.moveTo(x,y-r*1.4);
    for(let j=1;j<=4;j++) {
      const an=j*PI*.5;
      c.quadraticCurveTo(x,y,x+S(an)*r,y-C(an)*r*1.4);
    }
    c.fillStyle=color(a,'255,255,255');c.fill();
  };
  function sheet(f,n,ink,trim,stroke=.72) {
    const arr=[];
    c.beginPath();
    for(let i=0;i<=n;i++){
      const [x,y,dx,dy]=f(i/n);
      arr.push(x-dx,y-dy);
      c.lineTo(x+dx,y+dy);
    }
    if(trim){ c.strokeStyle=trim;c.lineWidth=stroke;c.stroke() }
    for(let j=arr.length-2;j>=0;j-=2)c.lineTo(arr[j],arr[j+1]);
    c.closePath();c.fillStyle=ink;c.fill();
  }
  function side(j) {
    if(j){c.translate(300,0);c.scale(-1,1)}
  }
  const breath=S(t*1.7);
  glow(150,190,220,252,black?.075:.045);
  if(black) {
    const tide=5*S(.71*t);
    glow(150,7,151,61,.88);
    glow(150,380,154,54,.36);
    for(let j=0;j<2;j++){
      c.save();side(j);
      glow(2,180,52,232,.68);
      for(let b=0;b<7;b++){
        const z=b*1.51+j*.72;
        sheet(u=>{
          const q=u*PI*.5, top=P(u,4),phi=15*u-2.3*t+z+S(u*8-t)*.61;
          const y=388-381*S(q)+(6+10*top)*S(phi+1.4)+4*S(2*phi);
          const x=10+132*top+18*P(1-u,9)+(14+6*C(z))*C(phi)+7*S(7*u+t)+8*C(24*u-t*2.7);
          const width=(4+8*(1+C(2*phi))*.5)*S(PI*u)**.52;
          return [x,y,width*(1-top),width*top];
        },77,color(.54+.055*b,'0,0,0'),color(.28+.1*C(z+t)),1.4);
      }
      for(let i=0;i<32;i++){
        const u=frac(i*.618+t*(.12+.017*S(i*3)));
        const x=7+128*P(u,4)+25*S(16*u-1.9*t+i*57);
        const y=401-397*S(PI*.5*u)+9*C(i+u*22);
        spark(x,y,1.4+S(i*91)*.79,S(PI*u),'0,0,0');
        if(i%5===0)spark(x+1.2,y-1.1,.85,S(PI*u)*.8);
      }
      c.restore();
    }
    c.save();c.translate(150+tide,-14+breath*2);
    const R=20+2.2*S(t*1.4);
    glow(0,0,R*1.8,R*1.8,.96,'255,255,255');
    for(let layer=0;layer<7;layer++){
      const a=layer*.88-t*.89;
      sheet(u=>{
        const p=a+u*3.72,r=R+3+(1-u)**2*(58+16*S(t+layer));
        return [C(p)*r,S(p)*(R+3+u*3),S(PI*u)*C(p)*7,S(PI*u)*S(p)*4];
      },36,'#000',color(.68));
    }
    spark(0,0,R+1.4,.95,'250,253,255');
    spark(0,0,R,1,'0,0,0');
    c.rotate(-.14+.08*S(t));
    for(let i=0;i<4;i++)sheet(u=>{
      const x=(2*u-1)*122;
      const y=(12+i*1.4)*Math.exp(-x*x/2600)+S(u*10-t+i)*2.8;
      return [x,y,0,S(PI*u)*1.8];
    },52,color(.97,'0,0,0'),color(.57));
    light(R*C(t*.85),R*S(t*.85),5,.83);
    c.restore();
  } else if(white) {
    for(let j=0;j<2;j++){
      c.save();side(j);
      for(let i=0;i<4;i++)glow(5,52+i*98,57,108,.33+.08*S(t+i));
      // Primary and covert feathers bend sequentially from the same wing root.
      for(let layer=0;layer<2;layer++){
        for(let i=0;i<20;i++){
          const u=i/19, phase=t*1.58-u*5.4+layer*.54;
          const open=.5+.5*S(phase+.4*C(phase*1.7));
          const x=23+79*u**3+7*S(phase), y=129+260*u-8*open;
          const dx=-(51+15*open-12*layer-38*u**3);
          const dy=-(136+28*open-91*u-32*layer+9*C(i*3));
          const bow=11+14*S(phase+1.5);
          const g=c.createLinearGradient(x,y,x+dx,y+dy);
          g.addColorStop(0,color(.02));g.addColorStop(.43,color(.19+layer*.15));
          g.addColorStop(.83,color(.61+open*.19));g.addColorStop(1,'white');
          sheet(s=>{
            const b=S(PI*s), r=(7.8+5*open)*b**.76*(1-.48*s);
            return [x+dx*s-bow*b*.54+3*S(9*s+phase)*b,y+dy*s+b*9,r,-r*.19];
          },18,g,color(.52+.26*open),.85);
        }
      }
      for(let i=0;i<10;i++){
        const u=i/9,x=-16+u*142,a=t*1.9+u*3.4;
        sheet(s=>[x+(74-40*u)*s,41+5*C(a)-s*(55+17*S(a))+10*S(s*PI),0,S(s*PI)*7],20,color(.48),color(.9));
      }
      for(let i=0;i<28;i++){
        const u=frac(i*.618+t*.108),x=6+39*C(i*53+u*6),y=414-u*450;
        if(i%5===0)light(x,y,3+2*S(t*2+i),S(PI*u));
        else spark(x,y,1.4+.7*C(i),S(PI*u)*.94);
      }
      c.restore();
    }
    glow(150,0,142,48,.84);glow(150,379,158,39,.57);
    for(let i=0;i<24;i++){
      const a=(i/24)*PI*2+.08*t,l=23+14*S(i*3.2+t*1.4);
      sheet(u=>[150+l*1.9*C(a)*u,l*S(a)*u,2*S(a)*S(PI*u),-2*C(a)*S(PI*u)],8,color(.48));
    }
    light(150,0,25+4*breath,1);
  } else {
    // A convection front breaks up into tapered, moving solar prominences.
    for(let j=0;j<2;j++){
      c.save();side(j);
      const field=(y,phase)=>S(y*.052+2*t+phase+1.1*S(y*.021+t))+.53*S(y*.113+3.85*t)+.24*C(y*.232+6*t+phase);
      for(let i=0;i<5;i++)glow(4,24+i*87,54,96,.47+.23*S(t*2+i*1.4));
      for(let i=0;i<4;i++){
        const flame=(u)=>{
          const y=395-418*u, f=field(y,.29*i+j);
          return [1+9*f,y-1.8*f,(3+(4-i)*3.9*(.95+.55*field(y,2+i*.24)))*Math.min(1,u*14,(1-u)*14),2*f];
        };
        sheet(flame,180,color(.49+i*.08,['196,53,0','255,78,0','255,147,0','255,222,112'][i]));
      }
      for(let i=0;i<11;i++){
        const head=frac(i*.618+t*(.22+.03*S(i))),peak=S(PI*head), y=396-i*34+10*C(i+t);
        const R=(20+16*S(i*2.34+j)**2)*peak;
        for(let b=0;b<4;b++){
          const lobe=u=>{
            const a=PI*u,r=R*(1-.09*b),f=field(y+38*u,b*.33);
            const width=(2.5+2*f)*S(a);
            return [2-r*S(a)+4*f,y-r*(1-C(a))-16*S(a)+4*f,width*S(a),width*C(a)];
          };
          sheet(lobe,30,color(peak*.39),color(peak*.85,b===2?'255,202,54':rgb));
          if(b===2){const [x,Y]=lobe(head);glow(x,Y,14,14,peak*.74)}
        }
      }
      c.restore();
    }
    for(let j=0;j<2;j++){
      c.save();c.translate(0,j?380:0);c.scale(1,j?-1:1);
      glow(150,2,202,50,.7);
      for(let i=0;i<52;i++){
        const x=3+i*5.8, v=t*3+i*1.32+S(i+t);
        const l=(20+14*S(v)+11*C(i*.44-t*1.97))*(1-.32*j);
        const a=.6+.36*S(t*2+i);
        sheet(u=>[x+u*(11*C(v+u*4)+4*S(i+t)),12-l*u,8*(1-u**1.6),0],13,color(a,i%3?rgb:'255,191,40'));
        const z=frac(t*.47+i*.618);
        spark(x+8*S(v*.32),9-56*z,1.6*(1-z)+.4,S(PI*z),'255,173,34');
      }
      c.restore();
    }
  }
  c.restore();
}

function corrupta(c,k,t,w,h) {
  const {sin,cos,abs,min,max,floor,PI}=Math, tau=2*PI;

  const seed=i=>{let n=sin(i*341.312+23)*32978.56;return n-floor(n)};
  const sat=x=>max(0,min(1,x)), fract=x=>x-floor(x);
  const T=t*.62;
  c.save();c.scale(w/300,h/380);c.globalCompositeOperation='source-over';
  const W=144,H=172;
  if(typeof document!=="undefined"){
  if(!corrupta.state) {
    const tile=document.createElement('canvas');tile.width=W;tile.height=H;
    const pen=tile.getContext('2d'), img=pen.createImageData(W,H);
    corrupta.state={tile,pen,img,grid:Float32Array.from({length:65536},(_,i)=>seed(i)*2-1)};
  }
  const {tile,pen,img,grid}=corrupta.state;
  if(corrupta.state.time!==t){
  function n(x,y) {
    let i=floor(x), j=floor(y), u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    let a=(i+j*256)&65535,b=(a+256)&65535;
    return (grid[a]*(1-u)+grid[(a+1)&65535]*u)*(1-v)+(grid[b]*(1-u)+grid[(b+1)&65535]*u)*v;
  }
  // Material advection. Each substance moves through the surface at a different rate.
  const pixels=img.data;
  for(let j=0;j<H;j++) {
    const y=488*(j+.5)/H-54,dy=min(y,380-y);

    for(let i=0;i<W;i++) {
      const x=408*(i+.5)/W-54,dx=min(x,300-x),d=min(dx,dy),p=(i+W*j)*4;
      if (d>67||d<-49){pixels[p+3]=0;continue}
      const a=n(x*.019+T*.38,y*.016+.55*T);
      const b=n(x*.031-.54*T+a,y*.034+.75*T+a*.72);
      const f=n(x*.073+a+.49*b,y*.064-T*.45+b*.61);
      const rim=sat((49+d)/15)*sat((67-d)/48);
      const outer=max(0,-d),inner=max(0,d);
      let r,g,bl,alpha;
        const spore=9+a*18+14*b+7*f-outer*.96-inner*.47;
        const lace=sat(1-abs(f+.33*b)*4);
        r=212+43*lace;g=223+32*lace;bl=241+14*lace;
        alpha=(.16+.55*lace+.16*f)*sat(.7+spore*.091)+.16*sat(1+spore*.038);
      pixels[p]=r;pixels[p+1]=g;pixels[p+2]=bl;
      pixels[p+3]=255*rim*sat(alpha)*(1-.65*sat((inner-1)/24));
    }
  }
  pen.putImageData(img,0,0);
  corrupta.state.time=t;
  }

  c.drawImage(tile,-54,-54,408,488);
  }
  c.lineCap='round';c.lineJoin='round';
  const rgb='246,252,255';
  function glow(x,y,r,v){
    const l=c.createRadialGradient(x,y,0,x,y,r);
    l.addColorStop(0,'rgba('+rgb+','+v+')');l.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=l;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function dot(x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
  }
  function stroke(col,size){
    c.strokeStyle=col;c.lineWidth=size;c.stroke();
  }
  for(let edge=0;edge<4;edge++){
    const L=edge%2?380:300;
    c.save();c.translate(edge===1||edge===2?300:0,edge>=2?380:0);c.rotate(edge*PI/2);
    for(let i=0;i<7;i++) {
      const id=edge*11+i+2, q=seed(id)*tau, x=(i+.25+.5*seed(id+47))*L/7;
      const ph=T*(.7+.45*seed(id+87))+q, dir=i%2?1:-1;
      const grow=.5+.5*sin(ph*1.15+q);
      c.save();c.translate(x,0);
        // A fan of fungal hyphae converges into a growing spore sac.
        const direction=(edge+i)%3===0?1:-1;
        const len=direction*(direction>0?51+31*grow:24+15*grow);
        const ex=dir*14+18*cos(ph),ey=len;
        for(let j=-5;j<=5;j++){
          const fj=j/5, r=sin(ph*2+fj);
          c.beginPath();c.moveTo(j*3.5,0);
          c.bezierCurveTo(fj*30+r*14,len*.36,ex-20*sin(ph)+fj*(17+8*r),len*.83,ex+fj*2,ey+fj*3);
          stroke('rgba(253,255,255,'+(.18+.32*(1-abs(fj)))+')',j===0?1.5:.72);
        }
        glow(ex,ey,13+5*grow,.48);dot(ex,ey,1.3+1.6*grow,'#fff');
        for(let j=0;j<5;j++){
          const u=fract(.32*t+seed(id*33+j)),a=seed(id*17+j)*tau;
          dot(ex+u*cos(a)*20,ey+u*sin(a)*10,1.8*sin(PI*u)*seed(id+j),'#fff');
        }
      c.restore();
    }
    c.restore();
  }
  c.restore();
}

function entidade(c,k,t,w,h) {
  const {sin,cos,PI,abs,pow}=Math, tau=PI*2, frac=x=>x-Math.floor(x), seed=i=>frac(sin(i*61.13+4.9)*9517.33)
  const dark=k==='black', snow=k==='white', red=k==='scarlet'
  const base=dark?'#000000':snow?'#f5fbff':red?'#ff0000':'#ff6600'
  const hot=dark?'#c1d2ea':snow?'#ffffff':red?'#ff7863':'#ffdc85'
  c.save()
  c.scale(w/300,h/380)
  const alpha=c.globalAlpha
  function glow(x,y,rx,ry,color,a){
    c.save();c.translate(x,y);c.scale(rx,ry)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(.46,color+'72');g.addColorStop(1,color+'00')
    c.globalAlpha=alpha*a;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function dot(x,y,r,color,a,ratio=1){
    c.globalAlpha=a*alpha;c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,tau);c.fill()
  }
  // Horizontal sections of a sheet of energy carried by a rising wave.
  function plume(points,color,a,scale=1,shift=0){
    c.beginPath()
    for(let j=0;j<points.length;j++){
      const [x,y,r]=points[j];c.lineTo(x+(shift-scale)*r,y)
    }
    for(let j=points.length-1;j>=0;j--){
      const [x,y,r]=points[j];c.lineTo(x+(shift+scale)*r,y)
    }
    c.closePath();c.globalAlpha=alpha*a;c.fillStyle=color;c.fill()
  }
  function drift(y,p){
    const u=y*.032+t*2.3+p
    return sin(u+sin(u*.63+t*.5))+.38*sin(2.51*u-t*.8)+.13*sin(u*5.1)
  }
  glow(150,390,234,109,base,.29)
  for(let side=0;side<2;side++){
    c.save()
    if(side){c.translate(300,0);c.scale(-1,1)}
    c.translate(-17,0)
    const p=side*2.73, beat=sin(t*1.46+p)
    glow(7,240-68*beat,64,222,dark?hot:base,dark?.2:.32)
    if(dark){
      // Inverted ink. Dense souls stretch until they break free from their wake.
      for(let i=0;i<7;i++){
        const f=frac(t*.118+i/7+side*.32), q=i*5.1+p
        const head=407-434*pow(f,1.19), len=72+130*(1-f)+29*cos(q+t)
        const env=sin(PI*f), path=[]
        for(let j=0;j<=38;j++){
          const u=j/38,y=head+u*len
          const x=10+(12+10*sin(q))*f+8*drift(y,p)+6*sin(u*5+q+t)
          const r=(5+6*cos(q)*cos(q))*pow(sin(PI*u),.54)*(1+.52*sin(8*u+q+t)+.24*drift(y,q))
          path.push([x,y,r])
        }
        const [x,y]=path[0], r=env*(4+4*seed(i))
        glow(x,y,35,55,hot,.23*env)
        plume(path,hot,env*.39,1.09);plume(path,base,.98*env)
        dot(x,y,r+.8,hot,env*.64,1.45);dot(x,y,r,base,env,1.46)
        for(let m=0;m<6;m++){
          const a=seed(i*7+m),dx=x+sin(q+m*4+t)*(6+14*a),dy=y-5-34*a
          dot(dx,dy,1.8*a+.6,hot,.48*env,1.34);dot(dx,dy,1.8*a+.18,base,env,1.38)
        }
      }
    }else if(red){
      // Braided scarlet currents accelerate and converge at changing heights.
      for(let i=0;i<5;i++){
        const q=p+i*tau/5,L=300+47*sin(t*1.3+q)+42*sin(t*.74+i)
        const path=[]
        for(let j=0;j<=78;j++){
          const u=j/78,y=390-u*L,v=y*.041+t*3.1+q+.6*sin(y*.021+t)
          const r=pow(sin(PI*u),.42)*(1+.68*cos(v))*(3.6+1.3*sin(y*.086+t*6+q))
          const x=19+6*drift(y,p)+sin(v)*(15+6*sin(8*u+t))+50*pow(1-u,9)
          path.push([x,y,r])
        }
        plume(path,base,.11,2.7);plume(path,base,.66);plume(path,hot,.6,.11,.66)
        const f=frac(t*.46+i*.21),[x,y,r]=path[Math.floor(f*78)]
        glow(x,y,14,30,base,.8);dot(x,y,Math.min(2,r*.36),hot,sin(f*PI),2.6)
      }
    }else if(snow){
      // A lifting fan of wings. Secondary shafts curl back into the updraft.
      for(let i=0;i<13;i++){
        const f=frac(t*.153+i/13+side*.36),q=i*2.7+p
        const y0=437-352*f, span=64+75*seed(i)+19*beat
        const path=[],a=sin(f*PI)
        for(let j=0;j<=28;j++){
          const u=j/28,y=y0-span*u
          const x=21+6*drift(y,p)-u*(19+26*seed(i)+9*beat)+u*sin(u*4+t*1.8+q)*12
          const r=pow(sin(PI*u),.85)*(2+5*seed(i+1))*(1-.44*u)
          path.push([x,y,r])
        }
        plume(path,base,a*.07,3);plume(path,base,a*.27)
        plume(path,hot,a*.82,.12,-.66);plume(path,hot,a*.42,.055,.55)
        const [x,y]=path[28]
        glow(x,y,12,21,base,a*.4);dot(x,y,1.22,hot,a,1.75)
      }
    }else{
      // Solar prominence. Successive arches unfold, shedding their tips as sparks.
      for(let i=0;i<6;i++){
        const f=frac(t*.198+i/6+side*.39),q=i*4.23+p
        const y0=419-254*f,span=45+f*(161+48*sin(q+t)),a=pow(sin(PI*f),.83)
        const amp=15+27*seed(i)+12*beat
        glow(14,y0-span*.74,55,81,base,a*.38)
        for(let m=0;m<5;m++){
          const path=[]
          for(let j=0;j<=48;j++){
            const u=j/48,theta=u*(4.4+1.1*f)
            const y=y0-span*(.57*u+.45*(1-cos(theta)))+m*2
            const x=12+amp*(1-m*.076)*sin(theta-.86)+.3*amp+6*drift(y,q+m*.13)
            path.push([x,y,pow(sin(PI*u),.61)*(m===0?5.6:.9)*(1+.34*drift(y,p))])
          }
          plume(path,m===2?hot:base,a*(m===0?.46:.82))
        }
      }
    }
    if(!dark)for(let i=0;i<57;i++){
      const a=seed(i+side*71),f=frac(t*(.11+.26*a)+seed(81+i)),y=388-f*402
      const x=13+9*drift(y,p)+a*a*(28+96*pow(1-f,3))+7*sin(i+t*2)
      const r=.24+1.24*seed(i+22),opacity=sin(f*PI)*(.68+.28*cos(t*5+i))
      dot(x,y,r,i%3?hot:base,opacity,snow?1:1+a*2)
      if(i%8===0)glow(x,y,8,14,base,opacity*.68)
    }
    c.restore()
  }
  c.restore()
}

function interior(c,k,s,t){
 const {sin,cos,PI}=Math,fr=x=>x-Math.floor(x),rnd=i=>fr(sin(i*231.7)*4539.6)
 const black=k==='black',red=k==='scarlet',pale=k==='white',fire=k==='orange'
 const ink=black?'#000000':red?'#ff0000':pale?'#ffffff':'#ff7100'
 const light=black?'#b5c9e1':red?'#ff2b14':pale?'#f6fbff':'#ffd17c'
 function fog(x,y,w,h,r,a){
 c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,r);g.addColorStop(1,r+'00');c.globalAlpha=a;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}
 c.save()
 if(s===2){
   const wave=sin(t*2.2), peak=150+sin(t*.91)*(red?23:9), py=-13-wave*6
   fog(peak,py,85,33,light,.32+.1*wave)
   for(let side of [-1,1]){
    for(let j=0;j<9;j++){
     let f=fr(t*(.16+.06*rnd(j))+j/9),a=sin(f*PI)
     let x=peak+side*(151*(1-f)+sin(f*9+t+j)*6), y=py+(1-f)**2*(92+42*rnd(j))+sin(f*7+j)*9*a
     c.globalAlpha=.65*a;c.lineWidth=(black?4:1.4)*a;c.strokeStyle=black?ink:light;c.beginPath();c.moveTo(x,y)
     c.quadraticCurveTo(x+side*(9+11*a),y-4,x+side*(19+7*wave),y+(1-f)*26);c.stroke()
     fog(x,y,7,7,light,a*.5)
    }
   }
   for(let j=0;j<40;j++){
    let f=fr(t*(.16+.14*rnd(j+1))+rnd(j)),x=peak+(rnd(j+7)-.5)*240*(1-f)+sin(f*9+j)*12,y=376-(376-py)*f
    c.globalAlpha=sin(PI*f)*.56;c.fillStyle=black?light:ink;c.fillRect(x,y,1.2,2+4*rnd(j))
   }
   fog(peak,py,14,17,light,.8);c.globalAlpha=1;c.fillStyle=black?ink:light;c.beginPath();c.ellipse(peak,py,3,5+wave*2,0,0,2*PI);c.fill()
 }else if(s===0){
   let a=sin(t*1.85)
   fog(150,0,194,340,light,.13+.05*a)
   for(let j=0;j<28;j++){
    let f=fr(t*.18+rnd(j)),ang=j*2.4+t*.25,r=black?1-f:f,x=150+sin(ang)*r*191,y=12+(1-cos(ang))*r*203
    fog(x,y,6,8,light,sin(f*PI)*.22)
    c.globalAlpha=.6*sin(f*PI);c.fillStyle=light;c.beginPath();c.arc(x,y,rnd(j+9)*1.5+.4,0,2*PI);c.fill()
   }
   for(let j=0;j<16;j++){
    let x=150+(j-7.5)*30+sin(j+t)*19
    let g=c.createLinearGradient(150,0,x,355);g.addColorStop(0,light);g.addColorStop(1,light+'00')
    c.fillStyle=g;c.globalAlpha=.028+.024*cos(j*3+t);c.beginPath();c.moveTo(150,-15);c.lineTo(x,374);c.lineTo(x+12+10*sin(j+t),374);c.fill()
   }
 }else{
   for(let j=0;j<12;j++){
    let a=fr(rnd(j)+t*(red?.14:.07)),x=j%2?300:0,y=30+320*rnd(j+1),d=j%2?-1:1
    fog(x+d*a*80,y,68,39,black?ink:light,.14*sin(a*PI))
    c.beginPath();c.moveTo(x,y)
    for(let i=0;i<28;i++){let f=i/27;c.lineTo(x+d*f*(45+80*a),y+sin(f*10+j+t)*9+sin(i*1.8+j+t)*3+f*(rnd(j+4)-.5)*120)}
    c.strokeStyle=black?light:ink;c.globalAlpha=.24*sin(a*PI);c.lineWidth=fire?1.8:.85;c.stroke()
   }
 }
 c.restore()
}

function paintPlasmaAndDecay(c,k,s,t){
 const {sin:S,cos:C,PI,abs,min,max,pow}=Math,fr=x=>x-Math.floor(x),r=i=>fr(S(i*73.417+7)*19477.21),sat=x=>max(0,min(x,1))
 const black=k==='black',red=k==='scarlet',fire=k==='orange',god=s===0
 const hue=black?'#b9cada':red?'#ff0000':'#ff6500'
 c.save();c.lineJoin=c.lineCap='round'
 function glow(x,y,w,h,col,a){
   c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=sat(a)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,col);g.addColorStop(.37,col+'80');g.addColorStop(1,col+'00')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function dot(x,y,w,h,col,a){
   c.globalAlpha=sat(a);c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill()
 }
 function trace(n,f){const p=[];for(let i=0;i<=n;i++)p.push(f(i/n));return p}
 function stroke(p,col,a,width=1){
   c.beginPath();for(const q of p)c.lineTo(q[0],q[1]);c.strokeStyle=col;c.lineWidth=width;c.globalAlpha=sat(a);c.stroke()
 }
 function skin(p,col,a,scale=1,offset=0){
   c.beginPath()
   for(let side=1;side>=-1;side-=2)for(let j=0;j<p.length;j++){
     const i=side===1?j:p.length-1-j,q=p[i],prev=p[max(0,i-1)],next=p[min(p.length-1,i+1)]
     const dx=next[0]-prev[0],dy=next[1]-prev[1],d=(side*scale+offset)*q[2]/(Math.sqrt(dx*dx+dy*dy)||1)
     c.lineTo(q[0]-dy*d,q[1]+dx*d)
   }
   c.closePath();c.globalAlpha=sat(a);c.fillStyle=col;c.fill()
 }
 const sides=fn=>{for(let j=0;j<2;j++){c.save();if(j){c.translate(300,0);c.scale(-1,1)}fn(j);c.restore()}}
 if(god){
   // A radiant pressure wave travels up each flank, peeling away into flame.
   const surge=pow(.5+.5*C(2.31*t),4),cx=150+3*S(t),cy=-12-3*surge
   glow(cx,cy,194,172,hue,.44+.21*surge)
   glow(150,375,198,95,hue,.41)
   sides(j=>{
     for(let b=0;b<6;b++)glow(3,36+b*63,49+6*S(t*3+b),113,hue,.34+.13*C(t*3+b))
     for(let i=0;i<23;i++){
       const seed=i+32*j,f=fr(i*.618+t*(.19+r(seed)*.10)),a=pow(S(f*PI),.74)
       const y0=450-f*444,span=69+95*r(seed+1)+32*surge
       const arc=6+19*r(seed+2),phase=seed*3+t*2.5
       const p=trace(36,u=>{
         const y=y0-u*span,x=7+7*S(.035*y+2.8*t+j)+4*C(.07*y+5*t)
         return [x-u*arc+u*(10*S(6*u+phase)+6*S(13*u-t*4+seed)),y,
           (3+10*r(seed+4))*S(PI*u)**.65*(1-u)*a*(1+.28*C(13*u+phase))]
       })
       skin(p,'#ff0000',a*.21,2.5);skin(p,i%3?'#ff0000':'#970000',a*.91)
       skin(p,i%4?'#ff4c28':'#ffb091',a*.94,.16,.53)
       if(i%3===0)skin(p,'#ffe7ca',a*.81,.052,.58)
     }
     for(let i=0;i<14;i++){
       const f=fr(i/14+t*.41),a=S(PI*f),x0=j?300-cx:cx
       const p=trace(45,u=>{
         const x=x0-(137+f*57)*u
         return [x,cy+u*(27-52*f)+S(PI*u)*(14*S(4*u+t*2.8+f*5)+7*C(11*u-t*3+f*8)),a*5*S(PI*u)**.65*(1.3-u)]
       })
       skin(p,hue,.36*a,2.2);skin(p,'#ff0a00',.88*a);skin(p,'#ffad87',.85*a,.11,.65)
     }
     for(let i=0;i<55;i++){
       let f=fr(t*(.23+r(i)*.29)+r(i+101)),y=392-f*436,x=6+(r(i+9)-.5)*65+7*S(i+f*8),a=S(PI*f)
       if(i%4===0)glow(x,y,6,9,hue,a)
       dot(x,y,.4+r(i+7),1+r(i+2)*2.4,i%4?hue:'#ffd4b8',a)
     }
   })
   c.globalCompositeOperation='lighter'
   glow(cx,cy,74,42,hue,.95);glow(cx,cy,30,23,'#ff4622',.95)
   glow(cx,cy,136,2+2*surge,'#ff7459',1)
   for(let i=0;i<22;i++){
     let q=i*PI/11+.15*S(t),len=(13+24*r(i))*(.8+.2*C(i*3+t*4)+.4*surge)
     skin(trace(10,u=>[cx+C(q)*u*len*1.4,cy+S(q)*u*len,(1-u)**2*3]),'#ff704a',.92)
   }
   glow(cx,cy,8,12,'#fff9d9',1)
   c.globalCompositeOperation='source-over'
   for(let i=0;i<10;i++){
     let f=fr(t*.33+i*.1),a=S(PI*f)
     const p=trace(80,u=>[314*u-7,379+(f-.5)*28+S(u*PI)*(10*S(u*12+t*3+f*3)+6*C(u*18-t*2+f*4)),a*4*S(PI*u)])
     skin(p,hue,.09,5);skin(p,hue,.68*a);skin(p,'#ff916a',a*.8,.09,.5)
     glow(...p[Math.round(80*f)].slice(0,2),19,7,hue,a)
   }
 }else if(black){
   // Dense ink wells up and rolls back in long, light-catching curls.
   glow(150,380,222,52,hue,.42)
   sides(j=>{
     const flow=(y)=>7*S(y*.033+t*1.8+j*3)+4*C(y*.052+t*2.6)
     for(let i=0;i<5;i++)glow(0,65+i*75,54,145,'#9eb4c7',.43+.12*C(t*1.9+i))
     for(let l=0;l<3;l++){
       const p=trace(99,u=>{
         let y=419-422*u,amp=S(PI*u)**.59
         return [flow(y)+5*l+9*S(y*.026+2*t+l*2),y,amp*(9+6*C(y*.055+t*3+l)+5*amp)]
       })
       skin(p,'#adbfcf',.22,1.4);skin(p,'#000000',.96,1)
     }
     for(let i=0;i<10;i++){
       const f=fr(i*.1+t*.115+j*.34),a=S(PI*f),y0=440-348*f,d=i%3===0?1:-1
       const len=90+55*r(i+9),rad=10+11*r(i),spin=3.2+1.8*S(t*1.5+i)
       let p=trace(62,u=>{
         let v=sat((u-.56)/.44),angle=v*spin,fl=1-v*.72,y=y0-len*min(u,.56)-rad*S(angle)*fl
         let x=flow(y)+d*(4+16*S(u*2.7)+rad*(C(angle)*fl-1))+8*S(t*1.5+u*5+i)
         return [x,y,a*sat(u*8)*(1-u)**1.35*(11+8*S(PI*u))]
       })
       skin(p,'#bbccde',.47*a,1.09);skin(p,'#000000',sat(a*4));skin(p,'#6d7b8b',.45*a,.045,.82)
       skin(p,'#2f3946',.42*a,.08,-.65)
     }
     glow(57,0,113,38,'#a7bdd8',.28)
     for(let i=0;i<8;i++){
       const f=fr(t*.15+i/8+j*.34),a=S(PI*f)
       const p=trace(45,u=>{
         let bend=pow(u,2), angle=4*u+t*1.9+f*5
         return [6+u*(73+104*f)+12*S(angle*2),70*(1-u)**6-13*S(PI*u)+10*C(angle)+8*S(2*angle+t),a*S(u*PI)*(9+3*C(angle*3))]
       })
       skin(p,'#97b2cd',.31*a,1.1);skin(p,'#000000',sat(3*a));skin(p,'#7992a8',a*.52,.035,.81)
     }
     for(let i=0;i<50;i++){
       let f=fr(r(i)+t*(.07+.08*r(i+1))),y=420-f*410,x=flow(y)-33*r(i+3)+5*S(f*13+i)
       dot(x,y,1.1*r(i)+.4,1.1*r(i)+.6,'#000000',S(f*PI))
     }
   })
   for(let i=0;i<6;i++){
     const p=trace(64,u=>[310*u-5,376+9*S(u*9+i*1.5+t)+8*C(15*u+t*2+i*.6),S(PI*u)*(5+3*S(u*23+t*2+i))])
     skin(p,'#000',.88);skin(p,'#a6c0db',.38,.07,.8)
   }
 }else if(red){
   // A migrating pulse feeds clusters of branching capillaries.
   const pulse=x=>pow(.5+.5*C(t*4.3-x*.037),9)
   function vessel(x,y,theta,L,width,seed,depth,off){
     const wiggle=.18*S(t*1.7+seed),a=theta+wiggle
     const p=trace(19,u=>{
       const v=u*L,e=u*7+seed,Sv=S(e+t)*.068+S(e*2.25-t*1.4)*.026,dx=v*Sv
       return [x+v*C(a)-dx*S(a),y+v*S(a)+dx*C(a),width*(1-u*.91)*(.82+.34*pulse(off+v)+.14*S(e*1.9+t))]
     })
     skin(p,'#cd0000',.13,3.2);skin(p,'#ff0000',.74,1.2);skin(p,'#320003',.97,.86)
     skin(p,'#ff0800',.95,.22,.48)
     if(depth)for(let b=0;b<3;b++){
       const i=6+b*5,q=p[i],d=(b%2?1:-1)*(seed%2?1:-1),n=seed*4+b
       vessel(q[0],q[1],a+d*(.38+.79*r(n)),L*(.2+.24*r(n+33)),width*.43,n,depth-1,off+i/19*L)
     }
     const spot=fr(t*4.3/(2*PI)-off*.037/(2*PI))*2*PI/.037
     if(spot<L){let u=spot/L,q=p[Math.round(u*19)],f=S(u*PI)
       glow(q[0],q[1],width*4,width*4,hue,.84*f);dot(q[0],q[1],.48*width,.48*width,'#ff7656',.92*f)}
   }
   for(let j=0;j<2;j++){
     c.save();if(j){c.translate(300,380);c.rotate(PI)}
     const beat=pulse(0)
     glow(5,14,98,143,hue,.56+beat*.28)
     for(let i=0;i<5;i++)glow(0,40+68*i,45,89,hue,.15+.34*pulse(i*69))
     for(let i=0;i<7;i++){
       let n=12+i+j*17,x=-7+9*S(t+i),y=17+i*47,th=i%2?1.4:1.86
       vessel(x,y,th,104+34*S(i+t*.92),4+3*r(i),n,2,i*47)
       vessel(x,y,.45+.59*S(i+2),42+59*r(i+6),2.7,n+6,1,i*47)
     }
     vessel(-4,1,.08,167,5,j+5,2,0)
     vessel(5,7,-.16,110,4,j+9,2,0)
     for(let i=0;i<23;i++){
       let f=fr(t*.25+r(i)),y=f*377,x=5-31*r(i+5)+7*S(i+t*2),a=S(PI*f)
       glow(x,y,5,7,hue,.65*a);dot(x,y,1.3,1.8,'#ff1000',a)
     }
     c.restore()
   }
 }else{
   // A molten seam opens through the crust. Hot strands stretch and break into falling drops.
   sides(j=>{
     for(let i=0;i<6;i++)glow(3,43+61*i,54,102,hue,.23+.18*C(i+t*2))
     for(let i=0;i<12;i++){
       let seed=i+15*j,f=fr(t*(.13+.12*r(seed))+r(seed+32)),y=456*f-45
       let x=6+16*S(y*.027+j)+11*C(y*.044-2*t+i),a=S(f*PI)
       let p=trace(42,u=>{
         let dy=115*u,dx=9*S(u*6+t*2+seed)+5*S(u*14+t+seed)
         return [x+dx,y-dy,a*(1-u)**1.3*(7+4*S(u*13+t+i))]
       })
       skin(p,'#ff5800',a*.36,2);skin(p,'#ff7800',a);skin(p,'#331203',a,.87)
       skin(p,'#ffb128',a,.10,.7)
       const X=p[0][0]
       glow(X,y,18,24,hue,.9*a);dot(X,y,2.3,4.1,'#ffc04c',a)
     }
     for(let i=0;i<70;i++){
       const f=fr(t*(.2+.24*r(i+3))+r(i)),x=5+32*S(i+f*4)+7*C(t+i),y=408-445*f
       dot(x,y,.5+r(i),1+1.3*r(i),i%3?'#ff7800':'#ffe092',S(PI*f))
     }
   })
   glow(145,0,204,48,hue,.45);glow(155,380,206,52,hue,.61)
   for(let j=0;j<2;j++)for(let i=0;i<5;i++){
     let p=trace(100,u=>{const a=u*13+i*.32+t*(j?1:-1)+1.9*C(u*9+t*1.1)
       return [u*322-11,380*j+4*S(a)+3*C(a*2.2+t)+5*C(a*3+i*.5)+i*3-7,S(PI*u)**.5*(4+2*C(a*3-t))]})
     skin(p,'#ff4800',.09,3);skin(p,'#ff6600',.67);skin(p,'#ffcd60',.8,.10,.58)
   }
   for(let i=0;i<90;i++){
     let f=fr(t*(.45+.36*r(i))+r(i+9)),x=300*r(i+50)+8*S(i+t*2),y=380-f*(12+r(i+6)*50)
     dot(x,y,.5+1.4*r(i+7),1+2*r(i),i%4?'#ff7200':'#ffbf46',S(f*PI))
   }
   for(let i=0;i<13;i++){
     const f=fr(t*(.12+.09*r(i))+r(i+8)),x=3+24*i+7*S(i*12),len=(32+89*r(i+3)),u=min(f/.72,1),y=6+len*u*u
     const a=sat(f*7)*sat((.8-f)*12)
     skin(trace(20,v=>[x+3*S(v*3+i+t),7+(y-7)*v,1+6*(1-v)**6+2*v**8]),'#ff7200',a*.84)
     const drop=y+120*sat((f-.72)/.28)**2,X=x+3*S(3+i+t),b=sat(f*7)*sat((1-f)*5)
     glow(X,drop,9,15,hue,.86*b);dot(X,drop,2.4,3.4,'#ffba41',b)
   }
 }
 c.restore()
}
