// Sonido sintetizado con Web Audio (sin grabaciones)
let au=null,mute=false,lastGear=1;
function iniciarAudio(){if(au){if(!pausa)au.c.resume();return;}
const c=new AudioContext(),out=c.createGain();out.gain.value=.5;out.connect(c.destination);
const buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const filtro=(type,f,q)=>Object.assign(c.createBiquadFilter(),{type}),ruido=(type,f,q)=>{const s=c.createBufferSource(),b=filtro(type),g=c.createGain();s.buffer=buf;s.loop=true;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out);s.start();return g;};
const lp=filtro('lowpass'),eg=c.createGain();eg.gain.value=0;lp.connect(eg).connect(out);
const osc=[['sawtooth',1],['square',.5],['sawtooth',2.01]].map(([type,m])=>{const o=c.createOscillator(),g=c.createGain();o.type=type;g.gain.value=m===1?.5:.22;o.connect(g).connect(lp);o.start();return{o,m};});
au={c,out,lp,eg,osc,freno:ruido('highpass',2500,.7),goma:ruido('bandpass',1100,9),publico:ruido('bandpass',650,.6),viento:ruido('lowpass',500,.5)};}
function pitido(f,dur,vol=.3){if(!au)return;const{c,out}=au,o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.setValueAtTime(vol,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);o.connect(g).connect(out);o.start();o.stop(c.currentTime+dur);}
function sonar(rpm,gas,freno,derrape,vel,marcha,t){if(!au)return;const n=au.c.currentTime,set=(p,val,k=.04)=>p.setTargetAtTime(val,n,k),f=rpm/60*1.5;
for(const{o,m}of au.osc)set(o.frequency,f*m,.025);
set(au.lp.frequency,600+rpm*(gas?.42:.16));set(au.eg.gain,gas?.32:.16);
if(marcha!==lastGear){au.eg.gain.cancelScheduledValues(n);au.eg.gain.setValueAtTime(.04,n);pitido(marcha>lastGear?90:150,.09,.35);lastGear=marcha;}
set(au.freno.gain,freno&&vel>12?.12:0);set(au.goma.gain,derrape*.7);
set(au.publico.gain,.05+.02*Math.sin(t*.7)+.015*Math.sin(t*2.3),.3);set(au.viento.gain,vel/92*.22);}
addEventListener('keydown',e=>{iniciarAudio();if(e.code==='KeyM'&&au){mute=!mute;au.out.gain.value=mute?0:.5;}});
addEventListener('pointerdown',iniciarAudio);
