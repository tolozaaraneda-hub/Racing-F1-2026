const T=THREE,W=()=>innerWidth,H=()=>innerHeight,rnd=(a,b)=>a+Math.random()*(b-a);
const ren=new T.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio,1.5));ren.setSize(W(),H());
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;document.body.appendChild(ren.domElement);
const sc=new T.Scene();sc.fog=new T.Fog(0xb9c9da,90,380);
const cam=new T.PerspectiveCamera(70,W()/H(),.05,900);cam.position.set(0,1.05,0);cam.rotation.x=-.06;
/* cielo con nubes volumétricas (raymarching) */
const sky=new T.Mesh(new T.SphereGeometry(600,32,16),new T.ShaderMaterial({side:T.BackSide,fog:false,depthWrite:false,uniforms:{t:{value:0}},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 d;uniform float t;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
void main(){vec3 r=normalize(d);vec3 c=mix(vec3(.75,.68,.6),vec3(.1,.27,.55),pow(max(r.y,0.),.5));float a=0.;vec3 cl=vec3(0);
if(r.y>.03){for(int i=0;i<20;i++){float y=1.+float(i)*.04;vec3 p=r*(y/r.y)*1.3+vec3(t*.02,0,0);
float q=n(p)*.6+n(p*2.7)*.3+n(p*7.)*.1;float s=clamp((q-.55)*1.6,0.,1.)*.3;
cl+=(1.-a)*s*mix(vec3(.55,.58,.68),vec3(1.,.95,.88),float(i)/20.);a+=(1.-a)*s;}}
float f=smoothstep(.03,.2,r.y);gl_FragColor=vec4(c*(1.-a*f)+cl*f,1.);}`}));sc.add(sky);
/* iluminación ambiental desde el cielo y sol con sombras */
const pm=new T.PMREMGenerator(ren),es=new T.Scene();es.add(sky.clone());sc.environment=pm.fromScene(es,0,.1,900).texture;
sc.add(new T.HemisphereLight(0xbcd4ff,0x4a5a30,.45));
const sun=new T.DirectionalLight(0xffe2b8,2);sun.position.set(-8,14,4);sun.target.position.set(0,0,-10);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:60});sun.shadow.bias=-.0005;sc.add(sun,sun.target);
/* texturas procedurales y normal maps */
function tex(n,fn,rx,ry){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);
for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=fn(x,y),i=(y*n+x)*4;im.data.set([v[0],v[1],v[2],255],i);}g.putImageData(im,0,0);
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t;}
const grain=()=>{const v=rnd(45,75);return[v,v,v+4]},bump=()=>[128+rnd(-40,40),128+rnd(-40,40),230];
const asT=tex(256,grain,6,200),asN=tex(256,bump,6,200);
const cbT=tex(64,(x,y)=>{const v=((x>>3)+(y>>3))&1?38:18;return[v,v,v+3]},6,6),cbN=tex(64,(x,y)=>((x>>3)+(y>>3))&1?[180,128,230]:[128,180,230],6,6);
const M=(color,roughness=.5,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const carbon=M(0xffffff,.35,.5,{map:cbT,normalMap:cbN}),red=new T.MeshPhysicalMaterial({color:0xc3121f,roughness:.28,metalness:.45,clearcoat:1,clearcoatRoughness:.08,normalMap:cbN,normalScale:new T.Vector2(.12,.12)}),black=M(0x08080a,.7),metal=M(0xaab0ba,.25,.9);
function mesh(g,m,x=0,y=0,z=0,p=sc){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
const box=(w,h,d,m,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
const tube=(pts,r,m,p)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),40,r,10),m,0,0,0,p);
/* pista que se curva */
const bend=[];
function strip(w,x,y,m){const g=new T.PlaneGeometry(w,420,2,120);g.rotateX(-Math.PI/2);g.translate(x,y,-200);const o=mesh(g,m);o.castShadow=false;o.frustumCulled=false;bend.push({o,base:g.attributes.position.array.slice()});return o;}
const road=strip(12,0,0,M(0xffffff,.32,.15,{map:asT,normalMap:asN}));
strip(90,0,-.03,M(0x3f6b2a,1));strip(.18,-5.7,.006,M(0xeeeeee,.6));strip(.18,5.7,.006,M(0xeeeeee,.6));
for(const x of[-10,10])strip(.15,x,.8,metal);
/* instancing */
const sets=[],dum=new T.Object3D(),col=new T.Color();
function inst(g,m,n,len,place,color){const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=true;const d=[];
for(let i=0;i<n;i++){d.push(place(i));if(color)o.setColorAt(i,col.set(color(i)));}sc.add(o);sets.push({o,d,len});}
inst(new T.BoxGeometry(.8,.05,2),M(0xffffff,.6),200,200,i=>[i%2?6.4:-6.4,.01,(i>>1)*2],i=>(i>>1)%2?0xffffff:0xcc1020);
inst(new T.BoxGeometry(.2,.9,.2),metal,160,400,i=>[i%2?10:-10,.45,(i>>1)*5]);
inst(new T.ConeGeometry(1.8,5,8),M(0x1f4a24,.9),240,400,i=>[(i%2?1:-1)*rnd(19,40),2.5,rnd(0,400)]);
inst(new T.BoxGeometry(4,.7,18),M(0x777c88,.8),64,400,i=>{const k=i>>3;return[(k%2?1:-1)*(12+(i%4)*1.2),.35+(i%4)*.8,(k>>1)*100+Math.floor((i%8)/4)*20]});
inst(new T.SphereGeometry(.22,6,4),M(0xffffff,.8),1600,400,i=>{const row=i%4;return[(i&4?1:-1)*(12+row*1.2),.95+row*.8,(i>>3&3)*100+rnd(-9,29)]},()=>new T.Color().setHSL(Math.random(),.8,.55));
/* cockpit */
const car=new T.Group();sc.add(car);
const nose=mesh(new T.CylinderGeometry(.12,.34,2.6,8),red,0,.45,-2.1,car);nose.rotation.x=-Math.PI/2;nose.scale.z=.55;
box(1.9,.05,.45,carbon,0,.18,-3.4,car);for(const s of[-1,1]){
box(.06,.3,.5,red,s*.95,.28,-3.4,car);
tube([[s*.42,.72,.2],[s*.46,.74,-.5],[s*.3,.66,-1.1],[s*.14,.55,-1.5]],.09,red,car);
box(.3,.45,1.4,carbon,s*.62,.38,-.3,car);
box(.26,.11,.1,red,s*.72,.87,-.95,car);box(.22,.08,.01,M(0x99aacc,.03,1),s*.72,.87,-.895,car);
tube([[s*.5,.72,-.9],[s*.64,.84,-.95]],.015,black,car);
tube([[s*.25,.55,-1.7],[s*.85,.36,-2.2]],.025,black,car);
tube([[s*.66,1.02,.25],[s*.55,1.27,-.4],[s*.25,1.33,-.82],[0,1.31,-.95]],.04,black,car);}
tube([[0,.62,-1.35],[0,1.31,-.95]],.022,black,car);
box(.9,.04,1.1,carbon,0,.3,-.4,car);
const wheels=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.95,.36,-2.2);car.add(g);
const ty=mesh(new T.CylinderGeometry(.36,.36,.38,28),black,0,0,0,g);ty.rotation.z=Math.PI/2;
for(const a of[0,1])box(.4,.4,.05,metal,0,0,0,g).rotation.x=a*Math.PI/2;return g;});
/* volante y guantes */
const vol=new T.Group();vol.position.set(0,.72,-.68);car.add(vol);
const sh=new T.Shape();[[-.2,.09],[-.11,.11],[.11,.11],[.2,.09],[.21,-.09],[.13,-.12],[-.13,-.12],[-.21,-.09]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));
mesh(new T.ExtrudeGeometry(sh,{depth:.035,bevelSize:.012,bevelThickness:.012}),M(0x22242a,.35,.6,{normalMap:cbN}),0,0,-.04,vol);
const cv=document.createElement('canvas');cv.width=256;cv.height=150;const cx=cv.getContext('2d'),scr=new T.CanvasTexture(cv);
mesh(new T.PlaneGeometry(.2,.117),new T.MeshBasicMaterial({map:scr,toneMapped:false}),0,.02,.012,vol);
[0xff2233,0xffcc00,0x22dd55,0x3377ff,0xffffff,0xaa44ff].forEach((c,i)=>mesh(new T.SphereGeometry(.012),M(c,.3,0,{emissive:c,emissiveIntensity:.4}),(i<3?-1:1)*.135,.055-(i%3)*.04,.01,vol));
for(let i=-1.5;i<2;i++)mesh(new T.CylinderGeometry(.017,.017,.025,12),metal,i*.055,-.075,.012,vol).rotation.x=Math.PI/2;
const leds=[];for(let i=0;i<12;i++)leds.push(mesh(new T.SphereGeometry(.006),M(0x222222,.4),-.077+i*.014,.095,.012,vol));
const glove=M(0xb5151f,.75,0,{normalMap:asN});
for(const s of[-1,1]){tube([[s*.215,.06,0],[s*.235,-.02,.02],[s*.22,-.09,.03]],.038,glove,vol);
for(let k=0;k<4;k++)tube([[s*.245,.055-k*.038,.015],[s*.21,.055-k*.038,.048],[s*.175,.05-k*.038,.025]],.016,black,vol);
tube([[s*.21,-.08,.04],[s*.16,-.045,.04],[s*.13,-.03,.02]],.018,glove,vol);
tube([[s*.22,-.09,.03],[s*.3,-.2,.16],[s*.4,-.27,.4]],.042,black,vol);}
/* rivales */
const L=1500,LAPS=3;
const rivals=[0x1144cc,0xff7700,0x00aa99,0xeeeeee,0xffd000,0x8822cc,0x11aa33,0xff3388,0x222a55].map((c,i)=>{const g=new T.Group(),m=new T.MeshPhysicalMaterial({color:c,roughness:.3,metalness:.45,clearcoat:1,normalMap:cbN,normalScale:new T.Vector2(.1,.1)});sc.add(g);
box(.55,.3,2.6,m,0,.45,0,g);for(const s of[-1,1])box(.4,.3,1.3,m,s*.45,.4,.3,g);
mesh(new T.ConeGeometry(.24,1.1,8),m,0,.42,-1.8,g).rotation.x=-Math.PI/2;
box(1.5,.1,.45,m,0,.95,1.55,g);box(.08,.5,.4,carbon,0,.7,1.55,g);box(1.8,.07,.4,carbon,0,.2,-2.1,g);
mesh(new T.SphereGeometry(.16,12,8),M(c,.2,.3),0,.72,0,g);
mesh(new T.TorusGeometry(.3,.035,6,16,Math.PI),black,0,.72,-.1,g);
box(.16,.09,.04,M(0xff0000,.4,0,{emissive:0xff0000,emissiveIntensity:3}),0,.42,1.34,g);
for(const x of[-.85,.85])for(const z of[-1.2,1.15])mesh(new T.CylinderGeometry(.34,.34,.36,20),black,x,.34,z,g).rotation.z=Math.PI/2;
return{g,i};});
const fin=new T.Group();sc.add(fin);
const chk=tex(64,(x,y)=>((x>>3)+(y>>3))&1?[240,240,240]:[10,10,10],6,1);
box(12,.02,2,M(0xffffff,.5,0,{map:chk}),0,.02,0,fin);box(13,1,.3,M(0xffffff,.5,0,{map:chk}),0,5,0,fin);
for(const s of[-1,1])box(.3,5,.3,metal,s*6.4,2.5,0,fin);
/* partículas */
const N=300,pp=new Float32Array(N*3).fill(-9),pv=[...Array(N)].map(()=>({l:0,v:[0,0,0]})),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
const pmat=new T.PointsMaterial({size:.035,color:new T.Color(6,2.5,.5),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),pts=new T.Points(pg,pmat);pts.frustumCulled=false;sc.add(pts);
/* postproceso: SSR + bloom */
const comp=new T.EffectComposer(ren),base=new T.RenderPass(sc,cam);comp.addPass(base);
let ssr;try{ssr=new T.SSRPass({renderer:ren,scene:sc,camera:cam,width:W(),height:H(),groundReflector:null,selects:[road]});
ssr.opacity=.25;ssr.maxDistance=8;ssr.thickness=.05;ssr.resolutionScale=.5;ssr.selects=[road,nose];comp.addPass(ssr);}catch(e){console.warn(e)}
comp.addPass(new T.UnrealBloomPass(new T.Vector2(W(),H()),.35,.4,.92));comp.addPass(new T.ShaderPass(T.GammaCorrectionShader));
function setSSR(on){if(!ssr)return;ssr.enabled=on;base.enabled=!on;}
setSSR(true);
/* controles */
const k={};const map={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'s'};
addEventListener('keydown',e=>{if(map[e.code]){k[map[e.code]]=1;e.preventDefault();}if(e.code==='KeyR')setSSR(ssr&&!ssr.enabled);if(e.code==='Enter'&&!pausa)reset();});
addEventListener('keyup',e=>{k[map[e.code]]=0});addEventListener('blur',()=>{for(const i in k)k[i]=0});
for(const id of['u','d','l','r','s']){const b=document.getElementById(id);b.onpointerdown=()=>k[id]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>k[id]=0;}
addEventListener('resize',()=>{cam.aspect=W()/H();cam.updateProjectionMatrix();ren.setSize(W(),H());comp.setSize(W(),H());});
/* bucle */
let v=0,x=0,dist=0,steer=0,lap=0,best=0,wait=0,result=0,last=performance.now(),time=0;
const CUR=[0,0,1,1,0,-1,-1,-1,0,1.4,0,-1.4,0,.8,.8,0],tab=new Float32Array(240);
const kur=s=>{const p=((s%L)+L)%L/L*16,i=Math.floor(p),f=p-i,u=f*f*(3-2*f);return .0045*(CUR[i]*(1-u)+CUR[(i+1)%16]*u)};
const off=z=>tab[Math.max(0,Math.min(239,Math.round(-z/2)))];
reset();
document.getElementById('info').onclick=()=>{if(result)reset()};
function loop(now){const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;if(pausa){comp.render();requestAnimationFrame(loop);return;}time+=dt;if(wait<=0)lap+=dt;
const grass=Math.abs(x)>6.2;wait-=dt;v+=((k.u?38:0)-(k.d?70:0)-v*v*(drs?.0037:.0045)-(grass?v*.9:2))*dt;v=Math.max(0,Math.min(92,v));
let hd=0,o=0;for(let i=0;i<240;i++){tab[i]=o;hd+=kur(dist+i*2)*2;o+=hd*2;}
steer+=(((k.r?1:0)-(k.l?1:0))-steer)*Math.min(1,dt*6);
x+=(steer*9*Math.min(1,v/25)-kur(dist)*v*v*(.3+.25*skid))*dt;x=Math.max(-9,Math.min(9,x));
const before=Math.floor(dist/L);dist+=v*dt;if(Math.floor(dist/L)>before){best=best?Math.min(best,lap):lap;lap=0;}
for(const b of bend){const a=b.o.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setX(i,b.base[i*3]+off(b.base[i*3+2])-x);a.needsUpdate=true;}
asT.offset.y=asN.offset.y=(dist*200/420)%1;
for(const s of sets){s.d.forEach((p,i)=>{const z=10-((((p[2]-dist)%s.len)+s.len)%s.len);dum.position.set(p[0]+off(z)-x,p[1],z);dum.updateMatrix();s.o.setMatrixAt(i,dum.matrix);});s.o.instanceMatrix.needsUpdate=true;}
update(dt);
vol.rotation.z=-steer*.9;wheels.forEach(w=>{w.rotation.y=-steer*.25;w.children.forEach((c,i)=>{if(i)c.rotation.x+=v*dt*2})});
const j=v*.00004;cam.position.set(rnd(-j,j),1.05+rnd(-j,j)+(grass?rnd(-.01,.01)*v/30:0),0);
pv.forEach((p,i)=>{p.l-=dt;const a=i*3;if(p.l<=0&&(v>65||grass&&v>8)&&Math.random()<.08){p.l=rnd(.2,.6);pp.set([rnd(-.9,.9),.1,-2.3],a);p.v=[rnd(-1,1),rnd(.3,2),rnd(3,12)];}
if(p.l>0){p.v[1]-=6*dt;for(let c=0;c<3;c++)pp[a+c]+=p.v[c]*dt;}else pp[a+1]=-9;});
pg.attributes.position.needsUpdate=true;pmat.color.setRGB(...(grass?[.4,.3,.15]:[6,2.5,.5]));
const kmh=Math.round(v*3.6),g=Math.min(8,1+Math.floor(kmh/42));
cx.fillStyle='#000';cx.fillRect(0,0,256,150);cx.textAlign='center';cx.fillStyle='#fff';cx.font='bold 76px system-ui';cx.fillText(kmh?g:'N',128,72);
cx.font='bold 30px system-ui';cx.fillStyle='#3f8';cx.fillText(kmh+' km/h',128,105);cx.font='20px system-ui';cx.fillStyle='#fc3';cx.fillText(lap.toFixed(1)+' s   récord '+(best?best.toFixed(1):'--'),128,136);scr.needsUpdate=true;
const rpm=(kmh%42)/42;leds.forEach((l,i)=>l.material.emissive.setHex(i/12<rpm?(i<4?0x00ff44:i<8?0xff1111:0x2266ff):0));
sky.material.uniforms.t.value=time;comp.render();requestAnimationFrame(loop);}
addEventListener('load',()=>{last=performance.now();requestAnimationFrame(loop);});
