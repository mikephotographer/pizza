// 3D-Kaffee. Braucht three.js r128 und texturen.js. Liefert {show(sorte, sofort)}.
window.makeKaffee=async function(calm){
const canvas=document.getElementById('gl'),R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.76;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,1,80),TAU=Math.PI*2;
const C=h=>new THREE.Color(h).convertSRGBToLinear(),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const img={};await Promise.all(Object.entries(TEX).map(([k,u])=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{img[k]=i;ok()};i.onerror=no;i.src=u})));
const tx=(k,color=true,rep)=>{const t=new THREE.Texture(img[k]);if(color)t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}t.needsUpdate=true;return t};
{const room=new THREE.Scene(),box=(w,h,d,x,y,z,r,g,b)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.material.color.setRGB(r,g,b);m.position.set(x,y,z);room.add(m)};
 box(30,16,30,0,3,0,.36,.28,.21);box(30,.2,30,0,-4,0,.42,.2,.16);for(const z of[-6.5,-.8,4.9])box(.2,5,4.6,-14,5,z,8.5,8.3,8);box(7,.2,3,2,10.6,-7,7,5.6,3.9);box(9,4,.2,6,4,14,1.5,1.2,.95);
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(room,.015).texture;pm.dispose()}
scene.background=C('#d9a29b');
const sun=new THREE.DirectionalLight(0xffddb0,2.3);sun.position.set(-6.2,7.6,-3.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:2,far:20});sun.shadow.bias=-.0006;sun.shadow.normalBias=.016;sun.shadow.radius=2.6;scene.add(sun);
const P=(c,o={})=>new THREE.MeshPhysicalMaterial({color:C(c),roughness:.5,...o}),grain=tx('grain',false,2);
const mesh=(g,m,p,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o};

/* Tisch */
{const g=new THREE.PlaneGeometry(40,40,90,90),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),k=sm(2.6,4,Math.hypot(x,y));p.setZ(i,k*(.06*Math.sin(x*1.1+y*.5)+.05*Math.sin(y*1.9-x*.7+1)-.06))}g.computeVertexNormals();
 const o=mesh(g,new THREE.MeshStandardMaterial({map:tx('cloth',true,28),bumpMap:tx('cloth',false,28),bumpScale:.006,roughness:.95,envMapIntensity:.85}),scene,false);o.rotation.set(-Math.PI/2,0,.5)}

/* Dreh-Koerper: Profil von innen nach aussen, weich gerundet */
function lathe(pts,seg=96,paint){const g=new THREE.LatheGeometry(pts,seg),I=g.index.array;for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}g.computeVertexNormals();
 const N=g.attributes.normal,n=pts.length,v=new THREE.Vector3(),w=new THREE.Vector3();for(let j=0;j<n;j++){v.fromBufferAttribute(N,j).add(w.fromBufferAttribute(N,seg*n+j)).normalize();N.setXYZ(j,v.x,v.y,v.z);N.setXYZ(seg*n+j,v.x,v.y,v.z)}
 if(paint){const c=[];for(let i=0;i<=seg;i++)for(let j=0;j<n;j++){const k=paint(j/(n-1),pts[j]);c.push(k.r,k.g,k.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}return g}
const curve=(a,n)=>new THREE.SplineCurve(a.map(p=>new THREE.Vector2(...p))).getPoints(n).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));
const WHITE=C('#f6f1e6'),GREEN=C('#0f4a30');
const glaze=()=>new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.2,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.95});
// r = Radius oben, h = Hoehe
function cup(r,h){const b=r*.5,w=.055,inn=[[0,.12],[b*.7,.125],[b*1.12,.2],[r*.78,h*.42],[r*.93-w*.4,h*.74],[r-w,h-.03]],out=[[r-w*.5,h],[r,h-.03],[r*.955,h*.74],[r*.82,h*.40],[b*1.2,.16],[b*1.02,.07],[b,.0],[b*.86,.0],[b*.8,.035],[0,.04]];
 const a=curve(inn,30),pts=[...a,...curve(out,44)],lip=a.length/(pts.length),g=new THREE.Group();
 mesh(lathe(pts,110,t=>t<lip+.03?WHITE:GREEN),glaze(),g);
 const y=h*.56,H=new THREE.CatmullRomCurve3([[r*.965,h*.82],[r+.14,h*.90],[r+.36*Math.min(1,h*.95),h*.74],[r+.33*Math.min(1,h*.95),h*.5],[r+.02,h*.36],[r*.77,h*.33]].map(p=>new THREE.Vector3(p[0],p[1],0)));
 const t=new THREE.TubeGeometry(H,48,.062,14,false),p=t.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*1.55);t.computeVertexNormals();mesh(t,P('#0f4a30',{roughness:.2,clearcoat:1,clearcoatRoughness:.05}),g);
 return{g,in:a}}
function saucer(R0){const a=curve([[0,.05],[R0*.3,.05],[R0*.36,.075],[R0*.42,.07],[R0*.7,.11],[R0*.93,.2],[R0,.235],[R0*.995,.205],[R0*.9,.15],[R0*.62,.05],[R0*.45,.0],[0,.0]],90),g=new THREE.Group();mesh(lathe(a,120,(t,p)=>p.x>R0*.9?GREEN:WHITE),glaze(),g);return g}
const radius=(prof,y)=>{for(let i=1;i<prof.length;i++)if(prof[i].y>=y){const a=prof[i-1],b=prof[i],t=(y-a.y)/((b.y-a.y)||1);return a.x+(b.x-a.x)*Math.max(0,t)}return prof[prof.length-1].x};
function spoon(){const g=new THREE.Group(),m=new THREE.MeshPhysicalMaterial({color:C('#dfe1e3'),metalness:1,roughness:.17}),L=1.75,geo=new THREE.PlaneGeometry(1,1,70,12),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i)*2,bowl=u<.27?Math.sqrt(Math.max(0,1-((u-.135)/.135)**2)):0,w=Math.max(bowl*.155,(.028+.045*sm(.5,1,u))*sm(.2,.28,u)*(u>.97?Math.sqrt(Math.max(0,1-((u-.97)/.03)**2)):1));p.setXYZ(i,(u-.4)*L,.045+.11*sm(.24,.42,u)-.05*sm(.55,1,u)-(bowl?.055*bowl*(1-v*v):0)+.008*(1-v*v),v*w)}
 geo.computeVertexNormals();m.side=THREE.DoubleSide;mesh(geo,m,g);return g}
function bean(){const g=new THREE.SphereGeometry(.105,22,16),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);x*=1.32;y*=y>0?.62:.42;if(y>0)y-=.05*Math.exp(-(((z-.012*Math.sin(x*22))/.013)**2));p.setXYZ(i,x,y+.045,z*.95)}g.computeVertexNormals();return g}
const beanG=bean(),beanM=P('#3a1c0d',{roughness:.36,clearcoat:.35,clearcoatRoughness:.35,bumpMap:grain,bumpScale:.004});
for(const[x,z,a]of[[-1.95,1.25,.4],[-2.2,1.02,1.9],[-1.72,1.55,2.6],[2.15,-1.15,.9],[2.42,-.9,2.4],[1.98,1.6,1.3]]){const o=mesh(beanG,beanM,scene);o.position.set(x,.005,z);o.rotation.set(0,a,0)}

/* Sorten: r Radius, h Hoehe, k Kaffeestand, f Endstand, Oberflaechen, n Strahlen */
const SORT={
 espresso:{r:.72,h:.88,k:.60,f:.60,a:'espresso',n:1},
 doppio:{r:.8,h:.96,k:.80,f:.80,a:'espresso',n:2},
 verlaengerter:{r:1.04,h:1.05,k:.84,f:.84,a:'lungo',n:1},
 cappuccino:{r:1.28,h:1.12,k:.42,f:.95,a:'espresso',b:'herz',n:1},
 cappuccinodoppio:{r:1.28,h:1.12,k:.58,f:.95,a:'espresso',b:'rosetta',n:2},
 littlecappuccino:{r:.92,h:.92,k:.48,f:.94,a:'espresso',b:'tulpe',n:1},
 kakao:{r:1.28,h:1.12,k:.62,f:.95,a:'kakao',b:'haube',n:1,c:'#5d2f1a'},
 babyccino:{r:.76,h:.84,k:.60,f:.94,a:'kakao',b:'gesicht',n:1,c:'#5d2f1a'},
 carajillo:{glass:1,r:.6,h:1.3,k:.74,f:.86,a:'schaum',n:1}
};
const surf={};for(const k of['espresso','lungo','herz','rosetta','tulpe','schaum','kakao','haube','gesicht'])surf[k]=tx(k);
const top=(k,foam)=>new THREE.MeshPhysicalMaterial({map:surf[k],roughness:foam?.52:.3,clearcoat:foam?.18:.65,clearcoatRoughness:foam?.4:.14,bumpMap:grain,bumpScale:foam?.0035:.002,transparent:true});
function dome(b){const g=new THREE.CircleGeometry(1,72);const G=new THREE.RingGeometry(.0001,1,72,14),p=G.attributes.position,uv=G.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y);uv.setXY(i,x*.5+.5,y*.5+.5);p.setXYZ(i,x,b*(1-r*r)+.022*sm(.93,1,r),-y)}
 G.computeVertexNormals();g.dispose();return G}
function make(id){const s=SORT[id],o=new THREE.Group(),u={s,id};let prof,base;
 if(s.glass){const r=s.r,h=s.h,b=r*.76,i=curve([[0,.14],[b*.8,.145],[b,.2],[r*.86,h*.5],[r-.045,h-.02]],30),x=curve([[r-.022,h],[r,h-.02],[r*.92,h*.5],[b+.06,.12],[b+.05,.02],[b*.9,0],[0,.02]],36);prof=i;u.g=new THREE.Group();
  const m=new THREE.MeshPhysicalMaterial({color:C('#f4fbf8'),roughness:.03,transparent:true,opacity:.3,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.5,side:THREE.DoubleSide,depthWrite:false});const gl=mesh(lathe([...i,...x],90),m,u.g,false);gl.renderOrder=5;
  // Fluessigkeit als Koerper: unten Likoer, oben Kaffee
  const L=i.filter(p=>p.y<=h*s.f).map(p=>new THREE.Vector2(Math.max(0,p.x-.006),p.y)),yl=h*s.f;L.push(new THREE.Vector2(radius(i,yl)-.006,yl));u.body=lathe(L,80,(t,p)=>{const y=p.y/h;return C('#d98a1c').lerp(C('#2b1006'),sm(.26,.42,y)).lerp(C('#d2a065'),sm(.735,.765,y))});{const I=u.body.index.array;for(let k=0;k<I.length;k+=3){const q=I[k];I[k]=I[k+1];I[k+1]=q}u.body.computeVertexNormals()}
  u.clip=new THREE.Plane(new THREE.Vector3(0,-1,0),0);R.localClippingEnabled=true;mesh(u.body,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.25,clearcoat:.6,clippingPlanes:[u.clip],side:THREE.DoubleSide,emissive:C('#5a2604'),emissiveIntensity:.18}),u.g,true);
  base=saucer(1.24)}
 else{const c=cup(s.r,s.h);u.g=c.g;prof=c.in;base=saucer(s.r*1.62+.28)}
 u.R=s.glass?1.24:s.r*1.62+.28;o.add(base);u.g.position.y=.05;if(!s.glass)u.g.rotation.y=-.42;o.add(u.g);
 const sp=spoon();sp.position.set(.1,.115+.02*u.R,u.R*.70);sp.rotation.set(0,.16,0);sp.scale.setScalar(.8+.16*u.R);o.add(sp);
 u.prof=prof;u.liq=new THREE.Group();u.g.add(u.liq);u.g.updateMatrixWorld();
 u.A=mesh(dome(.004),top(s.a,s.a==='schaum'),u.liq,false);u.B=null;if(s.b){u.B=mesh(dome(.05*s.r),top(s.b,true),u.liq,false);u.B.position.y=.004;u.B.material.opacity=0}
 u.liq.rotation.y=.42+(s.glass?-.42:0);
 if(s.glass){u.deko=new THREE.Group();for(const[x,z,a]of[[-.13,.05,.5],[.1,.13,1.8],[.05,-.14,3]]){const q=mesh(beanG,beanM,u.deko);q.position.set(x,.01,z);q.rotation.y=a;q.scale.setScalar(.78)}
  const pts=[];for(let k=0;k<=22;k++){const t=k/22;pts.push(new THREE.Vector3(Math.cos(t*5.2)*(.13+.03*t),.25-t*.42,Math.sin(t*5.2)*.13))}const tg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),50,.034,8,false),pp=tg.attributes.position;tg.computeVertexNormals();
  const z=mesh(tg,P('#f2c21a',{roughness:.45,clearcoat:.3,bumpMap:grain,bumpScale:.01}),u.g);z.position.set(s.r*.98,s.h+.02,0);u.zest=z;u.g.add(u.deko)}
 // Strahlen
 u.st=[];for(let k=0;k<s.n;k++){const m=mesh(new THREE.CylinderGeometry(.03,.022,1,12,1,true),P(s.c||'#3b1a0a',{roughness:.15,clearcoat:1,clearcoatRoughness:.05}),o,true);m.visible=false;m.userData.x=s.n>1?(k?.11:-.11):0;u.st.push(m)}
 if(s.b){u.milk=mesh(new THREE.CylinderGeometry(.075,.05,1,16,1,true),P('#fffaf0',{roughness:.25,clearcoat:.8}),o,true);u.milk.visible=false}
 o.userData=u;level(u,.0);return o}
function level(u,f){// f = Fuellhoehe 0..1 relativ zur Tassenhoehe
 const y=Math.max(.16,f*u.s.h),r=radius(u.prof,y);u.liq.visible=f>.02;u.liq.position.y=y;u.liq.scale.set(r+.006,1,r+.006);u.y=y+.05;if(u.deko){u.deko.position.y=y}}

/* Dampf */
const steam=[],st=tx('dampf');for(let i=0;i<9;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:st,transparent:true,opacity:0,depthWrite:false,color:0xffffff}));m.userData={t:i/9,x:rnd(-1,1),z:rnd(-1,1),s:rnd(.8,1.25)};m.renderOrder=9;scene.add(m);steam.push(m)}
let cur=null,old=null,T=0,hot=0,zoom=1,want=1;
const TK=1.5,TM=1.7,T0=.75;
function pose(o,t,quick){const u=o.userData,s=u.s;
 // Landen
 const d=Math.max(0,1-t/.5);o.position.y=quick?0:4.6*d*d+(t>.5&&t<.72?.07*Math.sin((t-.5)/.22*Math.PI):0);
 const a=sm(0,1,(t-T0)/TK),b=s.b?sm(0,1,(t-T0-TK-.25)/TM):0,end=T0+TK+(s.b?.25+TM:0);
 const f=(s.k)*(.0+a)+(s.f-s.k)*b*(s.b?1:0);level(u,s.glass?s.f*a:f);
 if(u.B){u.B.material.opacity=sm(.35,.95,b);u.B.visible=b>.3}
 if(u.clip)u.clip.constant=o.position.y+u.y+.001;if(u.deko){u.deko.visible=t>end;const q=Math.min(1,(t-end)/.3);u.deko.position.y=u.y-.05+(1-q)*(1-q)*1.6;u.deko.traverse(m=>m.visible=t>end)}
 const beam=(m,on,x,z)=>{m.visible=on;if(on){const top=6,h=top-u.y;m.scale.set(1+.12*Math.sin(t*31),h,1+.12*Math.cos(t*27));m.position.set(x+.006*Math.sin(t*23),u.y+h/2,z)}};
 for(const m of u.st)beam(m,!quick&&t>T0&&t<T0+TK,m.userData.x,0);if(u.milk)beam(u.milk,!quick&&t>T0+TK+.25&&t<end-.1,.12*Math.sin(t*5)*s.r,.2*s.r*Math.cos(t*2.5));
 hot=sm(T0+.4,end+.3,t);return end}
let settled=0;
function show(id,quick){if(!SORT[id])return;if(cur&&cur.userData.id===id&&!quick)return;if(old){scene.remove(old);old=null}
 if(cur){if(quick)scene.remove(cur);else{old=cur;old.userData.v=0;for(const m of[...old.userData.st,old.userData.milk])if(m)m.visible=false}}
 cur=make(id);scene.add(cur);cur.rotation.y=rot;T=quick?99:0;want=.62+.38*(cur.userData.R/2.35);if(quick)zoom=want;settled=pose(cur,T,quick);size()}
let D=10,rot=0;
function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;const v=Math.tan(cam.fov*Math.PI/360);D=Math.max(2.62/(v*cam.aspect),2.3/v);place();kick()}
function place(){const d=D*zoom;cam.position.set(0,d*.69+.3,d*.724);cam.lookAt(0,.42,0);cam.updateProjectionMatrix()}
let vel=0,drag=null,last=0,raf=0,seen=true,slow=0,ratio=R.getPixelRatio(),clock=0;
canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag===null)return;const d=(e.clientX-drag)*.009;drag=e.clientX;rot+=d;vel=d*50;kick()});
for(const t of['pointerup','pointercancel'])canvas.addEventListener(t,()=>{drag=null;kick()});
function step(dt){clock+=dt;if(drag===null){rot+=vel*dt;vel*=Math.exp(-2.5*dt);if(Math.abs(vel)<.01)vel=0}
 if(cur){cur.rotation.y=rot+(calm?0:.16*Math.sin(clock*.35));if(T<settled+1){T+=dt;settled=pose(cur,T)}}
 if(old){const u=old.userData;u.v+=26*dt;old.position.x+=u.v*dt;if(old.position.x>9){scene.remove(old);old=null}}
 if(Math.abs(want-zoom)>.001){zoom+=(want-zoom)*(1-Math.exp(-4*dt));place()}
 const y=cur?cur.userData.y:0,r=cur?cur.userData.s.r:1;for(const m of steam){const u=m.userData;u.t=(u.t+dt*.16)%1;const t=u.t,a=clock*.5+u.x*9;m.position.set((u.x*.32+.16*Math.sin(a+t*4))*r,y+.12+t*2.1,(u.z*.32+.12*Math.cos(a*1.2+t*3))*r);const k=(.55+1.3*t)*u.s*(.6+.4*r);m.scale.set(k*.75,k*1.3,1);m.material.rotation=u.x*2+t*.8;m.material.opacity=hot*.3*Math.sin(Math.PI*Math.min(1,t*1.05))}}
function frame(t){raf=0;const raw=(t-last)/1000||.016;last=t;step(Math.min(.034,raw));if(raw>.045&&raw<.5){if(++slow>25&&ratio>1){ratio=Math.max(1,ratio-.5);R.setPixelRatio(ratio);slow=0;size()}}else if(slow)slow--;R.render(scene,cam);if(!calm||vel||old||T<settled+1)kick()}
function kick(){if(!raf&&seen&&!document.hidden&&!window.HOLD)raf=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',kick);const io=new IntersectionObserver(x=>{seen=x[0].isIntersecting;kick()});io.observe(canvas);const ro=new ResizeObserver(size);ro.observe(canvas);size();
return{show(id,q){show(id,q);kick()},shot(n=0,dt=.03){for(let i=0;i<n;i++)step(dt);R.render(scene,cam)}};
};
