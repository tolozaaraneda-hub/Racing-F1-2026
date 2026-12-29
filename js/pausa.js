// Menú de pausa
function pausar(on){pausa=on;$('menu').hidden=!on;$('abrir').hidden=on;for(const i in k)k[i]=0;
if(au){on?au.c.suspend():au.c.resume();}if(on)$('seguir').focus?.();}
document.addEventListener('click',e=>e.target.closest?.('button')?.blur());
$('abrir').onclick=()=>pausar(true);
$('seguir').onclick=()=>pausar(false);
$('reiniciar').onclick=()=>{reset();pausar(false);};
$('sonido').onclick=()=>{iniciarAudio();mute=!mute;au.out.gain.value=mute?0:.5;au.c.suspend();$('sonido').textContent=mute?'Activar sonido':'Silenciar';};
$('reflejos').onclick=()=>setSSR(ssr&&!ssr.enabled);
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP')pausar(!pausa);});
addEventListener('blur',()=>pausar(true));
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)pausar(true);});
