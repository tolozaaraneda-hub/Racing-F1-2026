// Parrilla, IA de rivales, salida, clasificación y panel
const PILOTOS=[['R. Vidal','Cóndor'],['M. Keller','Nordwind'],['L. Moretti','Aurelia'],['K. Tanaka','Hayate'],['J. Duarte','Cóndor'],['E. Novak','Nordwind'],['S. Laurent','Aurelia'],['A. Okafor','Hayate'],['P. Lindqvist','Boreal']];
const YO={nombre:'Tú',equipo:'Boreal',yo:true};
let raceT=0,hitos=[],luces=0,salida=false,anticipada=false,drs=false,skid=0,aviso=0,hudT=0;
const $=id=>document.getElementById(id),azar=(a,b)=>a+Math.random()*(b-a),lim=(n,a,b)=>Math.max(a,Math.min(b,n));
function reset(){rivals.forEach(r=>Object.assign(r,{nombre:PILOTOS[r.i][0],equipo:PILOTOS[r.i][1],s:9+r.i*7,x:r.i%2?2.6:-2.6,tx:r.i%2?2.6:-2.6,v:0,top:azar(75,87),fr:azar(26,33),reac:azar(.15,.55),err:0,def:0,fin:0}));
Object.assign(YO,{fin:0});v=x=dist=lap=best=result=raceT=0;hitos=[];luces=0;salida=anticipada=drs=false;wait=6+azar(.4,2);}
function ia(r,dt,todos){
let meta=r.top+Math.sin(raceT*.3+r.i*2)*3;
for(let d=0;d<=140;d+=20){const c=Math.abs(kur(r.s+d));if(c>.0004)meta=Math.min(meta,Math.sqrt(r.fr/c+2*r.fr*d));} // frena antes de la curva
r.err-=dt;r.def-=dt;
if(r.err<-4&&Math.random()<dt*.035){r.err=azar(.5,1.3);r.tx=lim(r.x+azar(-2,2),-4.8,4.8);}
if(r.err>0)meta*=.86;
let delante=null,detras=null;
for(const q of todos){if(q===r)continue;const d=q.s-r.s;if(d>0&&d<28&&(!delante||q.s<delante.s))delante=q;if(d<0&&d>-18&&(!detras||q.s>detras.s))detras=q;}
if(delante&&Math.abs(delante.x-r.x)<2.3){ // busca el lado con más espacio
const libre=l=>Math.abs(l)<=4.8&&!todos.some(q=>q!==r&&Math.abs(q.s-r.s)<14&&Math.abs(q.x-l)<2);
const lado=[delante.x-2.8,delante.x+2.8].sort((a,b)=>Math.abs(a-r.x)-Math.abs(b-r.x)).find(libre);
if(lado!==undefined){r.tx=lado;if(Math.abs(kur(r.s))<.001)meta+=4;}
if(delante.s-r.s<8&&Math.abs(delante.x-r.x)<2)meta=Math.min(meta,delante.v-1);
}else if(detras&&r.def<0&&detras.v>r.v){r.tx=lim(r.x+(detras.x-r.x)*.7,-4.5,4.5);r.def=5;} // defiende
else if(r.err<0&&Math.abs(kur(r.s+50))>.001&&r.def<0)r.tx=Math.sign(kur(r.s+50))*3;
r.v+=lim(meta-r.v,-34*dt,(26-r.v*.18)*dt);
const nx=r.x+lim(r.tx-r.x,-3.5*dt,3.5*dt);
if(!todos.some(q=>q!==r&&Math.abs(q.s-r.s)<4.8&&Math.abs(q.x-nx)<1.9&&Math.abs(q.x-nx)<Math.abs(q.x-r.x)))r.x=nx;
r.s+=r.v*dt;
for(const q of todos)if(q!==r&&q.s>r.s&&q.s-r.s<4.8&&Math.abs(q.x-r.x)<1.9){r.s=q.s-4.8;r.v=Math.min(r.v,q.v);r.tx=lim(q.x+(r.x>=q.x?2.4:-2.4),-4.8,4.8);}}
const orden=()=>[...rivals,YO].sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.s-a.s);
function update(dt){
const enc=wait>0?lim(Math.floor(6-(wait-1)),0,5):0;
if(!salida){if(enc>luces){luces=enc;pitido(520,.18);}
if(wait>0&&dist>.3&&!anticipada){anticipada=true;aviso=3;}
if(wait<=0){salida=true;pitido(1040,.6,.45);}}
[...$('luces').children].forEach((l,i)=>l.className=!salida&&i<luces?'on':'');$('luces').hidden=salida;
Object.assign(YO,{s:dist,x,v});
if(salida){raceT+=dt;const todos=[...rivals,YO];for(const r of rivals)if(raceT>r.reac)ia(r,dt,todos);}
for(const r of rivals){const d=r.s-dist;r.g.visible=d>-12&&d<420;r.g.position.set(r.x+off(-d)-x,0,-d);r.g.rotation.y=-Math.atan((off(-d-6)-off(-d))/6);
if(d<4.6&&d>0&&Math.abs(r.x-x)<1.9){dist=Math.max(0,r.s-4.6);v=Math.min(v,r.v*.95);x+=x>r.x?.1:-.1;}}
YO.s=dist;
for(const p of[...rivals,YO]){if(p.s>0){const h=Math.floor(p.s/10);while(hitos.length<=h)hitos.push(raceT);}
if(!p.fin&&p.s>=L*LAPS){p.fin=raceT+(p.yo&&anticipada?5:0);if(p.yo)result=1;}}
const lista=orden(),puesto=lista.indexOf(YO)+1;
const delante=lista[puesto-2];
const puedeDrs=salida&&dist>L&&delante&&delante.s-dist<v&&Math.abs(kur(dist))<.0009;
if(!puedeDrs||k.d)drs=false;else if(k.s)drs=true;
skid=salida?lim((Math.abs(kur(dist))*v*v-28)/18+(k.d&&Math.abs(steer)>.6&&v>35?.6:0),0,1):0;
const kmh=Math.round(v*3.6),marcha=kmh<2?0:Math.min(8,1+Math.floor(kmh/42));
const rpm=kmh<2?4000+(k.u?6000:0):Math.min(12500,6500+(kmh-(marcha-1)*42)/42*5500);
sonar(rpm,k.u,k.d,skid,v,marcha||1,raceT);
const f=(L-dist%L)%L,m=f>L-10?f-L:f;fin.visible=m<420;fin.position.set(off(-m)-x,0,-m);
aviso-=dt;hudT-=dt;if(hudT>0)return;hudT=.1;
const lider=lista[0];
$('tabla').innerHTML=lista.map((p,i)=>{let dif='—';
if(i&&salida){if(p.fin)dif='+'+(p.fin-lider.fin).toFixed(1);else dif='+'+Math.max(0,raceT-(hitos[Math.floor(p.s/10)]??raceT)).toFixed(1);}
else if(!i)dif='Líder';
return `<tr class="${p.yo?'yo':''}"><td>P${i+1}</td><td>${p.nombre}</td><td>${p.equipo}</td><td>${dif}</td></tr>`}).join('');
$('panel').innerHTML=`<b>${kmh}</b> km/h<br>Marcha <b>${marcha||'N'}</b><br>${Math.round(rpm)} RPM<br>Vuelta ${lim(Math.floor(dist/L)+1,1,LAPS)}/${LAPS}<br>Tiempo ${lap.toFixed(1)} s<br>Mejor ${best?best.toFixed(1)+' s':'—'}<br>Posición P${puesto}/${lista.length}<br><span class="${drs?'on':''}">DRS ${drs?'abierto':puedeDrs?'disponible':'no disponible'}</span>`;
$('info').textContent=YO.fin?`Bandera a cuadros: P${puesto}${anticipada?' (con 5 s de penalización)':''}. Toca aquí o pulsa Enter.`:aviso>0?'Salida anticipada: 5 s de penalización':!salida?'Espera a que se apaguen las luces. M silencia.':'Flechas o WASD. Espacio: DRS. M: sonido. R: reflejos.';}
