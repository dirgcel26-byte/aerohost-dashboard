(()=>{"use strict";
const KEY="aerohost_arcade_sound";
let ctx=null,muted=localStorage.getItem(KEY)==="off",last={};
function ensure(){
  if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();}
  if(ctx.state==="suspended")ctx.resume();
  return ctx;
}
function tone(freq,duration=.09,type="sine",volume=.045,delay=0){
  const c=ensure();if(!c||muted)return;
  const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.min(volume*3.4,.2),t+.008);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration+.02);
}
// A tiny filtered-noise transient plus a low resonant tap makes a wooden contact sound.
function wood(weight=.65,delay=0,bright=1){
  const c=ensure();if(!c||muted)return;
  const t=c.currentTime+delay,duration=.085+weight*.045;
  const length=Math.max(1,Math.floor(c.sampleRate*duration));
  const buffer=c.createBuffer(1,length,c.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
  const source=c.createBufferSource(),band=c.createBiquadFilter(),low=c.createBiquadFilter(),noiseGain=c.createGain();
  source.buffer=buffer;band.type="bandpass";band.frequency.value=850+bright*420;band.Q.value=0.8;
  low.type="lowpass";low.frequency.value=2600+bright*900;
  noiseGain.gain.setValueAtTime(.0001,t);
  noiseGain.gain.exponentialRampToValueAtTime(.055+weight*.075,t+.004);
  noiseGain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  source.connect(band);band.connect(low);low.connect(noiseGain);noiseGain.connect(c.destination);
  source.start(t);source.stop(t+duration);
  const body=c.createOscillator(),bodyGain=c.createGain();
  body.type="sine";body.frequency.setValueAtTime(145+weight*65,t);
  body.frequency.exponentialRampToValueAtTime(82+weight*25,t+.075);
  bodyGain.gain.setValueAtTime(.0001,t);
  bodyGain.gain.exponentialRampToValueAtTime(.038+weight*.045,t+.006);
  bodyGain.gain.exponentialRampToValueAtTime(.0001,t+.12+weight*.035);
  body.connect(bodyGain);bodyGain.connect(c.destination);body.start(t);body.stop(t+.17);
}
function play(kind){
  if(muted)return;
  const now=Date.now();if(last[kind]&&now-last[kind]<55)return;last[kind]=now;
  switch(kind){
    case"chess-move":wood(.72,0,.8);break;
    case"chess-capture":wood(1,0,.65);wood(.58,.075,1.25);break;
    case"chess-check":wood(.55,0,1.3);tone(790,.085,"sine",.035,.055);tone(1040,.1,"sine",.025,.15);break;
    case"chess-castle":wood(.62,0,.8);wood(.62,.105,.8);break;
    case"chess-promote":wood(.72,0,1);tone(520,.075,"sine",.035,.07);tone(700,.09,"sine",.035,.15);tone(930,.13,"sine",.04,.24);break;
    case"achievement":tone(784,.09,"sine",.05);tone(1046,.11,"sine",.055,.1);tone(1318,.18,"sine",.05,.22);break;
    case"rotate":tone(560,.045,"triangle",.025);break;
    case"drop":tone(190,.07,"triangle",.04);break;\n    case"chess-win":wood(.9,0,1);tone(523,.12,"sine",.045,.08);tone(659,.12,"sine",.045,.2);tone(784,.14,"sine",.045,.32);tone(1046,.2,"sine",.04,.46);break;
    case"move":tone(420,.07,"triangle",.035);break;
    case"capture":tone(260,.1,"square",.035);tone(180,.12,"triangle",.025,.06);break;
    case"check":tone(620,.08,"sawtooth",.025);tone(820,.12,"sawtooth",.025,.09);break;
    case"win":tone(523,.12);tone(659,.12,"sine",.045,.13);tone(784,.2,"sine",.05,.26);break;
    case"lose":tone(330,.18,"triangle");tone(247,.24,"triangle",.04,.16);break;
    case"eat":tone(620,.06,"sine",.04);tone(880,.09,"sine",.04,.06);break;
    case"flag":tone(350,.07,"square",.025);break;
    case"reveal":tone(500,.035,"sine",.018);break;
    case"brick":tone(240,.055,"square",.035);break;
    case"paddle":tone(160,.045,"triangle",.025);break;
    case"level":tone(440,.08);tone(660,.08,"sine",.04,.1);tone(880,.13,"sine",.04,.2);break;
  }
}
function setMuted(v){
  muted=!!v;localStorage.setItem(KEY,muted?"off":"on");
  document.querySelectorAll("[data-arcade-sound]").forEach(b=>{b.textContent=muted?"🔇 Sound off":"🔊 Sound on";b.setAttribute("aria-pressed",String(!muted));});
}
function mount(){
  document.querySelectorAll("[data-arcade-sound]").forEach(b=>{
    b.textContent=muted?"🔇 Sound off":"🔊 Sound on";b.setAttribute("aria-pressed",String(!muted));
    b.addEventListener("click",()=>{setMuted(!muted);if(!muted)wood(.62);});
  });
}
window.AeroHostArcadeAudio={play,mount,setMuted,isMuted:()=>muted};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();