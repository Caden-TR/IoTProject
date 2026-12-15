const LEVELS={junior:"AGES 8-11",mid:"AGES 12-14",senior:"AGES 15-18"};
const SHORT={junior:"8-11",mid:"12-14",senior:"15-18"};
let ROUND=10,TIME=15;   // set from Settings when a game starts
const $=id=>document.getElementById(id);
let level="junior",name="",qs=[],idx=0,score=0,streak=0,left=TIME,timer=null,locked=false,db=null,myLast=null,paused=false;
let lives=3,maxLives=3,missed=[];   // lives for the current game, and the questions answered wrongly
let right=0,bestStreak=0,lastSec=-1;   // results stats and low-time warning
let fiftyLeft=1,usedFifty=false;       // the 50/50 lifeline: one per game, and whether it was used on this question

function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let lastIn="kbm",nextT=null,nextFn=null;   // last input device used, and the pending "next question" timer
// slides a screen in. The class is removed again afterwards so it can never replay by accident (for example after a shake)
function enter(el){
 clearTimeout(el._et);el.classList.remove("enter");void el.offsetWidth;el.classList.add("enter");
 el._et=setTimeout(()=>el.classList.remove("enter"),700);
}
function show(id){["start","game","end"].forEach(s=>$(s).classList.toggle("hide",s!==id));enter($(id));updateLegend();focusMain(id)}
// puts the focus where the player needs it: name box (desktop, empty name) or PLAY on the start screen, PLAY AGAIN on results
function focusMain(id){
 if(oskOpen()||(ov&&!ov.hidden))return;
 if(id==="start"){
  if(!$("nm").value.trim()&&lastIn!=="pad"&&matchMedia("(hover:hover)").matches)$("nm").focus();
  else $("play").focus();
 }else if(id==="end"){
  // a short delay, so a Space key-release from skipping the last question can't also press PLAY AGAIN
  setTimeout(()=>{if(!$("end").classList.contains("hide")&&!oskOpen()&&!(ov&&!ov.hidden))$("again").focus()},500);
 }
 else if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();
}

// ================= CONTROL LEGENDS (the hint line on each screen) =================
// The hint switches between keyboard/mouse wording and controller wording depending on what was used last.
function setIn(m){if(lastIn===m)return;lastIn=m;document.body.classList.toggle("cs-usepad",m==="pad");updateLegend()}
function legendText(){
 const pad=lastIn==="pad",g=!$("game").classList.contains("hide"),e=!$("end").classList.contains("hide");
 if(pad){
  if(g)return "A/B/X/Y = 1ST/2ND/3RD/4TH ANSWER · D-PAD UP = 50/50 · START = SKIP THE WAIT · SELECT = SETTINGS (QUIT THERE) · LB/RB = SONG";
  if(e)return "START OR B = KEEP NAME & PLAY AGAIN · X = MAIN MENU · SELECT = SETTINGS · LB/RB = SONG";
  return "D-PAD = MOVE · A = PRESS · Y = TYPE YOUR NAME · START = PLAY · SELECT = SETTINGS · LB/RB = SONG";
 }
 if(g)return "CLICK OR KEYS 1-4 = ANSWER · 5 = 50/50 · SPACE OR TAP THE MESSAGE = SKIP THE WAIT · Q = MENU · ESC = SETTINGS";
 if(e)return "ENTER = KEEP NAME & PLAY AGAIN · R = MAIN MENU · ESC = SETTINGS";
 return "TYPE YOUR NAME OR CLICK ⌨ FOR A POP-UP KEYBOARD · 1-3 = LEVEL · ENTER = PLAY · ESC = SETTINGS";
}
function updateLegend(){const t=legendText();document.querySelectorAll(".legend").forEach(el=>{el.textContent=t});updateFifty()}

// remove accidental duplicate screens (keeps the first of each)
["start","game","end"].forEach(id=>document.querySelectorAll("#"+id).forEach((el,i)=>{if(i>0)el.remove()}));

// ================= SETTINGS DATA =================
const SKEY="cyberquiz-settings";
const DEF={
 music:true,
 musicVol:.5,
 sfx:true,
 sfxVol:.7,
 theme:"neon",
 big:false,
 fx:true,
 kbd:true,
 pad:true,
 rumble:true,
 time:15,
 round:10,
 lives:3,
 delay:1700,
 diff:"ramp"
};
let cfg=Object.assign({},DEF);
try{
 const o=JSON.parse(localStorage.getItem(SKEY)||"null");
 if(o)Object.assign(cfg,o);
}catch(e){}
let saveT=null;   // settings are saved 300ms after the last change, so dragging a slider doesn't hammer storage
function writeCfg(){clearTimeout(saveT);saveT=null;try{localStorage.setItem(SKEY,JSON.stringify(cfg))}catch(e){}}
function saveCfg(){clearTimeout(saveT);saveT=setTimeout(writeCfg,300)}
addEventListener("pagehide",()=>{if(saveT)writeCfg()});
const THEMES=[["neon","Neon Arcade"],["sunset","Sunset"],["ocean","Ocean"],["forest","Forest"],["candy","Candy"],["retro","Retro Green"],["light","Light"],["contrast","High Contrast"]];

// ================= AUDIO ENGINE (sound effects) =================
let ac=null;
function ctx(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();}if(ac.state==="suspended")ac.resume();return ac}
function beep(f,d=.12,at=0){
 if(!cfg.sfx||cfg.sfxVol<=0)return;
 try{ctx();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type="square";o.frequency.value=f;
  g.gain.setValueAtTime(Math.max(.0002,.12*cfg.sfxVol),t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}
}
const jingle=a=>a.forEach((f,i)=>beep(f,.14,i*.13));
function buzz(){
 try{if(cfg.rumble&&cfg.pad&&padRef&&padRef.vibrationActuator)padRef.vibrationActuator.playEffect("dual-rumble",{duration:200,strongMagnitude:.7,weakMagnitude:.3}).catch(()=>{})}catch(e){}
 try{if(cfg.rumble&&navigator.vibrate)navigator.vibrate(120)}catch(e){}   // phones and tablets buzz too
}

// sound effects and music need the audio woken up by a click, key press or controller button
function unlock(){try{ctx()}catch(e){}unmute()}

// ================= BACKGROUND SOUNDTRACK (playlist) =================
// TO ADD A SONG: put the .mp3 in the same folder as index.html (or in a "Soundtrack" folder)
// and add one line below. A plain filename is enough, the title is worked out from the name
// ("Cool-Song_Name.mp3" shows as "Cool Song Name").
// If you want your own title, use {title:"My Title",file:"file.mp3"} instead.
// Songs play one after another and loop back to the first when the last one ends.
const SONGS=[
 "Soviet Connection.mp3",
 "Welcome-to-Los-Santos.mp3"
 // "Your-Next-Song.mp3",
 // {title:"Custom Title",file:"another-song.mp3"},
];
const PLAYLIST=SONGS.map(s=>typeof s==="string"
 ?{title:s.split("/").pop().replace(/\.[^.]+$/,"").replace(/[-_]+/g," ").trim(),file:s}
 :s);
const SHUFFLE_SONGS=false;   // set to true to play them in random order

let plOrder=PLAYLIST.map((_,i)=>i),pos=0,failed=0,blocked=false;
if(SHUFFLE_SONGS)plOrder=shuffle(plOrder);

const music=new Audio();
music.preload="auto";
music.autoplay=true;              // ask the browser to start as soon as the file is ready
music.volume=cfg.musicVol;
music.loop=PLAYLIST.length===1;   // a single song just repeats itself

const pre=new Audio();            // quietly downloads the next song so the switch is instant
pre.preload="auto";pre.muted=true;

function songTitle(){return PLAYLIST[plOrder[pos]].title}
function updateTitle(){
 const t=$("cs-mt");if(t)t.value=plOrder[pos];
 if("mediaSession" in navigator&&window.MediaMetadata){
  try{navigator.mediaSession.metadata=new MediaMetadata({title:songTitle(),artist:"CyberQuiz"})}catch(e){}
 }
}

// Small hint inside the music player while the browser is blocking sound.
// IMPORTANT: this never covers the page, so it can never block the PLAY button.
function hint(on){
 blocked=on;const el=$("cs-hint");if(el)el.hidden=!on;
}

// paths tried in order for each song, in case the folder layout is slightly different
function candidates(f){
 const base=f.split("/").pop();
 return [f,"Soundtrack/"+base,base,"./"+f].filter((v,i,a)=>a.indexOf(v)===i);
}
let tryN=0;
function loadSong(){
 tryN=0;
 music.src=candidates(PLAYLIST[plOrder[pos]].file)[0];
 if(PLAYLIST.length>1)pre.src=PLAYLIST[plOrder[(pos+1)%plOrder.length]].file;
 updateTitle();
}
let fadeT=null,fading=false;   // fading = the volume is easing up after the first unmute, so nothing else should touch it
let dead=false;   // true when every song failed to load: stop retrying (and stop re-showing the hint) until the player asks

// AUTOPLAY, STEP 1: try to play with sound. If the browser refuses, start SILENTLY instead
// (muted playback is always allowed) and show the small hint in the player.
function playNow(){
 if(dead)return;
 if(!fading)music.volume=cfg.musicVol;
 const p=music.play();
 if(p&&p.catch)p.catch(e=>{if(e&&e.name==="NotAllowedError")muteStart()});
}
function muteStart(){
 hint(true);
 if(music.muted&&!music.paused)return;
 music.muted=true;
 const p=music.play();if(p&&p.catch)p.catch(()=>{});
}
function fadeIn(){   // eases the volume up over about a second instead of jumping
 clearInterval(fadeT);let v=0;fading=true;music.volume=0;
 fadeT=setInterval(()=>{
  v+=.05;
  if(v>=cfg.musicVol){music.volume=cfg.musicVol;clearInterval(fadeT);fading=false}
  else music.volume=v;
 },60);
}
// AUTOPLAY, STEP 2: runs on the first real click, tap, key press or controller button and turns the sound on.
// It only listens: it never cancels or stops the event, so PLAY (and every other button) still gets its click.
function unmute(){
 if(!cfg.music)return;
 if(dead)return;   // nothing to unmute: every song failed to load
 const wasMuted=music.muted;
 if(wasMuted){fading=true;music.volume=0}
 else if(!fading)music.volume=cfg.musicVol;
 music.muted=false;
 const p=music.play();
 if(p&&p.then)p.then(()=>{hint(false);stopGestureWatch();if(wasMuted)fadeIn()}).catch(e=>{
  fading=false;
  if(e&&e.name==="NotAllowedError"){music.muted=true;muteStart()}   // the browser really is blocking sound
  else{music.volume=cfg.musicVol;hint(false)}                         // missing / broken file: never bring the hint back
 });
}
function goSong(d,byPlayer){   // d = 1 for next, -1 for previous. byPlayer = the player pressed it (so try again even if all songs failed before)
 if(byPlayer){dead=false;failed=0}
 pos+=d;
 if(pos>=plOrder.length){pos=0;if(SHUFFLE_SONGS)plOrder=shuffle(plOrder)}
 if(pos<0)pos=plOrder.length-1;
 loadSong();
 if(cfg.music)playNow();
}
function pickSong(i){   // jump straight to a song from the dropdown
 dead=false;failed=0;
 pos=Math.max(0,plOrder.indexOf(i));
 loadSong();cfg.music=true;commit();
 playNow();
}

music.addEventListener("ended",()=>{failed=0;goSong(1)});   // song finished: play the next one
music.addEventListener("playing",()=>{
 const t=$("cs-mt"),o=t&&t.options[plOrder[pos]];
 if(o)o.textContent=PLAYLIST[plOrder[pos]].title;
 if(music.muted)return;   // silent start: keep the hint and the gesture listeners until the sound is really on
 failed=0;stopGestureWatch();hint(false);
});
// a missing or broken file: try the other likely locations, then mark it in the menu and skip to the next song
music.addEventListener("error",()=>{
 const song=PLAYLIST[plOrder[pos]],list=candidates(song.file);
 tryN++;
 if(tryN<list.length){   // try the next possible location for this same song
  music.src=list[tryN];
  if(cfg.music)playNow();
  return;
 }
 const c=music.error?music.error.code:0;
 const why=c===4?"not found / unsupported":c===2?"network error":c===3?"decode error":"error";
 console.warn("Music failed ("+why+"). Last address tried:",music.src);
 hint(false);   // never leave the music hint up when the music file can't load
 const t=$("cs-mt"),o=t&&t.options[plOrder[pos]];
 if(o)o.textContent="ERROR: "+song.title+" ("+why+")";
 failed++;
 if(failed>=PLAYLIST.length){dead=true;return}   // every song failed: give up quietly
 if(PLAYLIST.length>1)goSong(1);
});

// safe to call at any time (no click needed): starts, or stops, the music to match the Music setting
function startMusic(){
 if(!fading)music.volume=cfg.musicVol;
 if(!cfg.music){music.pause();music.muted=false;fading=false;hint(false);dead=false;failed=0;return}   // turning music off also clears "all songs failed", so turning it on retries
 if(music.paused)playNow();
}

// AUTOPLAY, STEP 3: the gesture watch.
// Passive + capture listeners: they run first, but only to unmute. They never call preventDefault or
// stopPropagation, so the click or key press still reaches whatever the player pressed (like PLAY).
const GESTURES=["pointerdown","mousedown","pointerup","touchstart","touchend","keydown","click"];
const MODS=["Shift","Control","Alt","Meta","CapsLock","Tab"];   // pressing only these doesn't count as a real gesture
const gestureHandler=e=>{if(e.type==="keydown"&&MODS.includes(e.key))return;unmute()};
const GOPT={capture:true,passive:true};
function stopGestureWatch(){GESTURES.forEach(ev=>removeEventListener(ev,gestureHandler,GOPT))}
GESTURES.forEach(ev=>addEventListener(ev,gestureHandler,GOPT));
// retry whenever the page could have been blocked or paused: tab comes back, page fully loaded, back/forward cache
document.addEventListener("visibilitychange",()=>{if(!document.hidden)startMusic()});
addEventListener("load",startMusic);
addEventListener("pageshow",startMusic);
addEventListener("DOMContentLoaded",startMusic);
music.addEventListener("canplay",()=>{if(cfg.music&&music.paused)playNow()});   // start the moment the file is ready

// song name + media keys in the operating system's media controls
if("mediaSession" in navigator){
 const set=(a,f)=>{try{navigator.mediaSession.setActionHandler(a,f)}catch(e){}};
 set("play",()=>{cfg.music=true;commit()});
 set("pause",()=>{cfg.music=false;commit()});
 if(PLAYLIST.length>1){set("nexttrack",()=>goSong(1,true));set("previoustrack",()=>goSong(-1,true))}
}

loadSong();
startMusic();   // try to start the moment the game opens

// ================= SETTINGS PANEL (built by script) =================
const rowsRefresh=[];
let gear=null,ov=null,padTag=null,mp=null,osk=null,padLast=null,padBox=null;
function h(t,p,...k){
 const e=document.createElement(t);
 if(p)Object.keys(p).forEach(n=>{if(n==="role"||n.indexOf("aria-")===0)e.setAttribute(n,p[n]);else e[n]=p[n]});
 k.flat().forEach(c=>e.append(c));return e;
}
function commit(){saveCfg();apply()}
function apply(){
 document.documentElement.dataset.theme=cfg.theme;
 document.documentElement.dataset.fx=cfg.fx?"on":"off";
 document.documentElement.style.setProperty("--fs",cfg.big?"15px":"");
 startMusic();
 if(padBox)padBox.hidden=!cfg.pad;   // controller options only show while controller support is on
 startPoll();rowsRefresh.forEach(f=>f());
}

function tog(label,key){
 const b=h("button",{className:"cs-btn",onclick:()=>{cfg[key]=!cfg[key];commit()}});
 rowsRefresh.push(()=>{b.textContent=cfg[key]?"ON":"OFF";b.classList.toggle("on",!!cfg[key]);b.setAttribute("aria-pressed",!!cfg[key])});
 return h("div",{className:"cs-r"},h("span",{textContent:label}),b);
}
function sld(label,key,test){
 const i=h("input",{type:"range",min:0,max:1,step:.05,value:cfg[key],oninput:()=>{cfg[key]=+i.value;commit()},onchange:()=>test&&test()});
 i.setAttribute("aria-label",label);rowsRefresh.push(()=>{i.value=cfg[key]});
 return h("div",{className:"cs-r"},h("span",{textContent:label}),i);
}
function sel(label,key,opts){
 const s=h("select",{onchange:()=>{cfg[key]=typeof DEF[key]==="number"?+s.value:s.value;commit()}});
 opts.forEach(o=>s.append(h("option",{value:o[0],textContent:o[1]})));
 s.setAttribute("aria-label",label);rowsRefresh.push(()=>{s.value=cfg[key]});
 return h("div",{className:"cs-r"},h("span",{textContent:label}),s);
}
const sec=t=>h("h3",{textContent:t});
// keyboard / mouse controls and controller controls are listed separately: [what it does, how]
const KB_CONTROLS=[
 ["Move between buttons","Arrow keys"],
 ["Press the highlighted button","Enter"],
 ["Answer a question","1 2 3 4"],
 ["50/50 lifeline (once per game)","5"],
 ["Skip the wait after an answer","Space, Enter or tap the message"],
 ["Back to menu (during a quiz)","Q"],
 ["Start the game","Enter (name box or anywhere on the start screen)"],
 ["Choose level","1 2 3 (start screen)"],
 ["Keep name & play again / Main Menu","Enter / R (results screen)"],
 ["Pop-up keyboard","Type · Backspace · Enter = done · Esc = cancel"],
 ["Change a slider or list","Left / Right"],
 ["Open / close settings","Esc or S"],
 ["Music on / off","M"],
 ["Next / previous song","N / P"],
 ["Music volume","+ / -"]
];
const PAD_CONTROLS=[
 ["Move between buttons","D-pad or left stick"],
 ["Press the highlighted button","A"],
 ["Answer a question","A B X Y"],
 ["50/50 lifeline (once per game)","D-pad up (in the quiz)"],
 ["Skip the wait after an answer","Start"],
 ["Quit quiz to menu","Select (settings), then QUIT QUIZ"],
 ["Start the game","Start"],
 ["Type your name","Y (or A on the box) opens the pop-up keyboard"],
 ["Pop-up keyboard: type / delete / space","A / B or LB (hold to repeat) / Y or RB"],
 ["Pop-up keyboard: finish / cancel","Start / Select"],
 ["Change a slider or list","D-pad left / right"],
 ["Keep name & play again (results)","Start or B"],
 ["Main Menu (results)","X"],
 ["Open settings","Select"],
 ["Close settings","B, Start or Select"],
 ["Next / previous song","RB / LB"],
 ["Music volume (hold to repeat)","RT / LT"]
];
function ctlTable(rows,heads){
 return h("table",{className:"cs-t"},
  h("thead",null,h("tr",null,heads.map(x=>h("th",{textContent:x})))),
  h("tbody",null,rows.map(r=>h("tr",null,r.map(x=>h("td",{textContent:x}))))));
}
function confirmBtn(label,action){
 const b=h("button",{className:"cs-btn",textContent:label});let sure=false,tm=null;
 b.onclick=()=>{
  if(sure){clearTimeout(tm);sure=false;b.textContent=label;action();return}
  sure=true;b.textContent="SURE? PRESS AGAIN";tm=setTimeout(()=>{sure=false;b.textContent=label},3000);
 };
 return h("div",{className:"cs-r"},b);
}
const STYLE=`
#cs-gear{position:fixed;top:10px;right:10px;z-index:50;font-size:1.3em;padding:8px 12px;text-align:center}
#cs-pad{position:fixed;top:12px;left:10px;z-index:50;font-size:.9em;color:var(--good,#39ff88)}
#cs-mp{position:fixed;left:10px;bottom:10px;z-index:50;display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:calc(100vw - 20px);background:var(--panel,#170a3d);border:3px solid var(--a,#22f0ff);border-radius:var(--r,0);padding:6px 8px;color:var(--ink,#f4f0ff);font-size:.8em}
#cs-mp .cs-btn{min-height:30px;min-width:30px;padding:2px 8px;font-size:1em;border-width:2px}
#cs-mt{flex:1 1 210px;min-width:170px;max-width:320px;font:inherit;font-size:1.15em;background:var(--input,#000);color:var(--c,#ffe600);border:2px solid var(--b,#ff2ec4);border-radius:var(--r,0);padding:5px 6px;text-overflow:ellipsis}
#cs-mv{width:120px;min-width:80px;height:28px;accent-color:var(--b,#ff2ec4);cursor:pointer}
#cs-vp{min-width:3.2em;text-align:right;color:var(--c,#ffe600)}
.cs-d summary{cursor:pointer;color:var(--b,#ff2ec4);margin:18px 0 6px;border-bottom:2px dashed var(--b,#ff2ec4);padding-bottom:4px}
.cs-d summary:focus-visible,.cs-d summary:focus{outline:4px solid var(--c,#ffe600);outline-offset:3px}
.cs-cd{border:3px solid var(--a,#22f0ff);border-radius:var(--r,0);padding:0 10px 10px;margin-top:18px}
.cs-cd>summary{margin:10px 0 6px}
.cs-pb[hidden]{display:none}
.cs-r[hidden]{display:none}
#cs-hint{flex:1 1 100%;color:var(--c,#ffe600);font-size:.9em;line-height:1.5}
#cs-hint[hidden]{display:none}
@keyframes csp{50%{opacity:.35}}
#cs-hint:not([hidden]){animation:csp 1.2s infinite}
#cs-ov{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.85);overflow:auto;padding:14px}
#cs-ov[hidden]{display:none}
#cs-pn{max-width:540px;margin:0 auto;background:var(--panel,#170a3d);border:var(--bw,4px) solid var(--a,#22f0ff);border-radius:var(--r,0);padding:16px;color:var(--ink,#f4f0ff);line-height:1.7}
@keyframes cspin{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}
#cs-ov:not([hidden]) #cs-pn,#cs-osk:not([hidden]) #osk-pn{animation:cspin .25s backwards}
#cs-pn h2{font-size:1.3em;color:var(--c,#ffe600);margin:0 0 8px}
#cs-pn h3{font-size:1em;color:var(--b,#ff2ec4);margin:18px 0 6px;border-bottom:2px dashed var(--b,#ff2ec4);padding-bottom:4px}
#cs-pn p{font-size:.85em;margin:6px 0;opacity:.85}
.cs-r{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;flex-wrap:wrap;font-size:.9em}
.cs-r select,.cs-r input[type=range]{font:inherit;font-size:.9em;max-width:55%;min-width:130px;background:var(--input,#000);color:var(--good,#39ff88);border:3px solid var(--b,#ff2ec4);border-radius:var(--r,0);padding:6px}
.cs-r input[type=range]{padding:0;accent-color:var(--b,#ff2ec4)}
.cs-btn{font:inherit;font-size:.9em;color:var(--ink,#f4f0ff);background:var(--btn,#2b1270);border:3px solid var(--a,#22f0ff);border-radius:var(--r,0);padding:8px 12px;min-height:40px;cursor:pointer;text-align:center}
.cs-btn:hover{background:var(--b,#ff2ec4);color:var(--onb,#fff)}
.cs-btn.on{background:var(--c,#ffe600);color:var(--onc,#000);border-color:var(--c,#ffe600)}
.cs-close{display:block;width:100%;margin-top:16px;background:var(--good,#39ff88);color:var(--ong,#000);border-color:var(--good,#39ff88);font-size:1.1em}
.osk-ok{background:var(--good,#39ff88);color:var(--ong,#000);border-color:var(--good,#39ff88)}
.cs-t{font-size:.72em;line-height:1.6}
.cs-t th{padding:4px}
.cs-t td{padding:6px 4px;vertical-align:top}
.cs-pt{color:var(--c,#ffe600);font-size:.8em}
#cs-osk{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.9);overflow:auto;padding:14px;display:flex;align-items:center;justify-content:center}
#cs-osk[hidden]{display:none}
#osk-pn{width:100%;max-width:620px;background:var(--panel,#170a3d);border:var(--bw,4px) solid var(--a,#22f0ff);border-radius:var(--r,0);padding:16px;color:var(--ink,#f4f0ff)}
#osk-pn h2{font-size:1.2em;color:var(--c,#ffe600);margin:0 0 10px;text-align:center}
#osk-d{font-size:1.6em;min-height:1.9em;text-align:center;color:var(--good,#39ff88);background:var(--input,#000);border:3px solid var(--b,#ff2ec4);border-radius:var(--r,0);padding:8px;margin-bottom:12px;letter-spacing:.1em;overflow:hidden}
.osk-r{display:flex;gap:6px;justify-content:center;margin-bottom:6px}
.osk-r .cs-btn{flex:1 1 0;min-width:0;padding:8px 0;font-size:1.1em;min-height:48px}
.osk-r .osk-k{flex:0 0 calc((100% - 54px)/10)}
.osk-r .osk-f{flex:1 1 0;font-size:.8em;padding:8px 4px}
#osk-c{text-align:right;font-size:.7em;opacity:.8;margin:-6px 0 10px}
#osk-pn button:focus{transform:scale(1.1);position:relative;z-index:1}
@media (max-width:520px){.osk-r{gap:4px}.osk-r .osk-k{flex-basis:calc((100% - 36px)/10);font-size:.95em}}
#osk-l{font-size:.7em;line-height:1.9;margin:10px 0 0;text-align:center;color:var(--a,#22f0ff)}
.cs-btn:focus-visible,#cs-pn select:focus-visible,#osk-pn button:focus,#cs-pn input:focus-visible,#cs-mt:focus-visible,#cs-mv:focus-visible,body.cs-padmode button:focus,body.cs-padmode select:focus,body.cs-padmode input:focus{outline:4px solid var(--c,#ffe600);outline-offset:3px}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;
function openSettings(){
 paused=!$("game").classList.contains("hide");
 ov.hidden=false;apply();ov.scrollTop=0;ov.querySelector(".cs-btn").focus();
}
// during a quiz the focus is released, so Space/Enter can't reopen settings by accident
function closeSettings(){ov.hidden=true;paused=false;if($("game").classList.contains("hide"))gear.focus();else if(document.activeElement)document.activeElement.blur()}

// mini music player, bottom left of the screen (visible on home, quiz and results)
let lastVol=.5;   // volume to return to when un-muting
function buildPlayer(){
 const prev=h("button",{className:"cs-btn",textContent:"⏮",title:"Previous song (P)","aria-label":"Previous song",onclick:()=>goSong(-1,true)});
 const play=h("button",{className:"cs-btn",title:"Play / pause music (M)",onclick:()=>{cfg.music=!cfg.music;commit()}});
 const next=h("button",{className:"cs-btn",textContent:"⏭",title:"Next song (N)","aria-label":"Next song",onclick:()=>goSong(1,true)});
 const mute=h("button",{className:"cs-btn",title:"Mute / unmute","aria-label":"Mute or unmute music",onclick:()=>{cfg.musicVol=cfg.musicVol>0?0:(lastVol||.5);commit()}});
 const ttl=h("select",{id:"cs-mt",title:"Choose song",onchange:()=>{pickSong(+ttl.value);ttl.blur()}});   // blur so keys 1-4 keep working in the quiz
 PLAYLIST.forEach((s,i)=>ttl.append(h("option",{value:i,textContent:s.title})));
 ttl.setAttribute("aria-label","Choose song");
 const vol=h("input",{id:"cs-mv",type:"range",min:0,max:1,step:.05,value:cfg.musicVol,title:"Music volume (+ / -)",oninput:()=>{cfg.musicVol=+vol.value;commit()},onchange:()=>vol.blur()});
 vol.setAttribute("aria-label","Music volume");
 const pct=h("span",{id:"cs-vp"});
 const tip=h("span",{id:"cs-hint",textContent:"CLICK OR PRESS ANY KEY TO START THE MUSIC",hidden:true});
 rowsRefresh.push(()=>{
  play.textContent=cfg.music?"⏸":"▶";play.setAttribute("aria-label",cfg.music?"Pause music":"Play music");
  if(cfg.musicVol>0)lastVol=cfg.musicVol;
  vol.value=cfg.musicVol;pct.textContent=Math.round(cfg.musicVol*100)+"%";
  mute.textContent=cfg.musicVol===0?"🔇":cfg.musicVol<.5?"🔉":"🔊";
 });
 mp=h("div",{id:"cs-mp",role:"group","aria-label":"Music player"},
  PLAYLIST.length>1?[prev,play,next]:[play],ttl,mute,vol,pct,tip);
 document.body.append(mp);
 updateTitle();hint(blocked);
}

// ================= POP-UP KEYBOARD (for typing the player name) =================
let oskVal="",oskGo=false,oskDone=null,oskDisp=null,oskLegend=null,oskCnt=null,oskBtn={};
const OSK_ROWS=["1234567890","QWERTYUIOP","ASDFGHJKL","ZXCVBNM"];
function oskOpen(){return !!osk&&!osk.hidden}
function oskRender(){oskDisp.textContent=oskVal+"_";oskCnt.textContent=oskVal.length+"/10"}
function oskAdd(ch){if(oskVal.length>=10){beep(160,.08);return}oskVal+=ch;oskRender();beep(440,.04)}
function oskDel(){if(oskVal){oskVal=oskVal.slice(0,-1);oskRender();beep(300,.05)}}
function openOSK(thenPlay){
 oskVal=$("nm").value.toUpperCase().slice(0,10);oskGo=!!thenPlay;
 const pad=lastIn==="pad";   // controller players see which button does what
 oskBtn.space.textContent=pad?"SPACE (Y)":"SPACE";
 oskBtn.del.textContent=pad?"⌫ DEL (B)":"⌫ DEL";
 oskBtn.clear.textContent="CLEAR";
 oskBtn.done.textContent=pad?"✔ DONE (START)":"✔ DONE";
 oskBtn.cancel.textContent=pad?"✖ CANCEL (SELECT)":"✖ CANCEL";
 oskLegend.textContent=pad
  ?"D-PAD OR STICK = MOVE (WRAPS AROUND) · A = TYPE · B OR LB = DELETE (HOLD TO REPEAT) · Y OR RB = SPACE · START = DONE · SELECT = CANCEL"
  :"CLICK OR TAP THE KEYS, OR TYPE ON YOUR KEYBOARD · BACKSPACE = DELETE · ENTER = DONE · ESC = CANCEL";
 oskRender();osk.hidden=false;
 oskRows()[2][0].focus();   // start on the A key
}
// keyboard layout as rows of buttons, so the d-pad can move around it (and wrap at the edges)
function oskRows(){return [...osk.querySelectorAll(".osk-r")].map(r=>[...r.children])}
function oskMove(dir){
 const rows=oskRows(),cur=document.activeElement,r=rows.findIndex(row=>row.includes(cur));
 if(r<0){rows[2][0].focus();return}
 let target;
 if(dir==="left"||dir==="right"){
  const row=rows[r],n=row.length,c=row.indexOf(cur);
  target=row[(c+(dir==="right"?1:-1)+n)%n];
 }else{   // up/down: go to the key in the next row that sits closest to where we are
  const b=cur.getBoundingClientRect(),mid=b.left+b.width/2;
  const nr=rows[(r+(dir==="down"?1:-1)+rows.length)%rows.length];
  target=nr.reduce((best,e)=>{const q=e.getBoundingClientRect(),d=Math.abs(q.left+q.width/2-mid);return !best||d<best.d?{e,d}:best},null).e;
 }
 target.focus();beep(300,.04);
}
function closeOSK(save){
 if(!oskOpen())return;
 osk.hidden=true;
 const nm=oskVal.trim();
 if(save){$("nm").value=nm;$("smsg").textContent=""}
 const go=save&&oskGo&&nm;
 if(save&&oskGo&&!nm)$("smsg").textContent="TYPE YOUR NAME FIRST!";
 oskGo=false;
 if(go){$("play").click();return}
 (save&&nm?$("play"):$("kb")).focus();
}
function buildOSK(){
 oskDisp=h("div",{id:"osk-d","aria-live":"polite"});
 oskCnt=h("div",{id:"osk-c"});
 const fn=(key,label,cls,act)=>oskBtn[key]=h("button",{type:"button",className:"cs-btn osk-f "+cls,textContent:label,onclick:act});
 const rows=OSK_ROWS.map(r=>h("div",{className:"osk-r"},[...r].map(ch=>h("button",{type:"button",className:"cs-btn osk-k",textContent:ch,onclick:()=>oskAdd(ch)}))));
 rows.push(h("div",{className:"osk-r"},fn("space","SPACE","",()=>oskAdd(" ")),fn("del","⌫ DEL","",oskDel),fn("clear","CLEAR","",()=>{oskVal="";oskRender()})));
 rows.push(h("div",{className:"osk-r"},fn("done","✔ DONE","osk-ok",()=>closeOSK(true)),fn("cancel","✖ CANCEL","",()=>closeOSK(false))));
 oskDone=oskBtn.done;
 oskLegend=h("p",{id:"osk-l"});
 osk=h("div",{id:"cs-osk",hidden:true},
  h("div",{id:"osk-pn",role:"dialog","aria-modal":"true","aria-label":"Pop-up keyboard"},
   h("h2",{textContent:"ENTER YOUR NAME"}),oskDisp,oskCnt,rows,oskLegend));
 document.body.append(osk);
 osk.onclick=e=>{if(e.target===osk)closeOSK(false)};   // click outside the pop-up keyboard = cancel
}

function buildSettings(){
 document.head.append(h("style",{textContent:STYLE}));
 gear=h("button",{id:"cs-gear",className:"cs-btn",textContent:"⚙",title:"Settings (Esc)","aria-label":"Settings",onclick:openSettings});
 padTag=h("span",{id:"cs-pad",textContent:"🎮 CONTROLLER",hidden:true});
 // quit-to-menu row: only visible while a quiz is running, and needs a second press to confirm
 const quitRow=confirmBtn("✖ QUIT QUIZ TO MENU",()=>{closeSettings();quitGame()});
 rowsRefresh.push(()=>{quitRow.hidden=$("game").classList.contains("hide")});
 const pn=h("div",{id:"cs-pn",role:"dialog","aria-modal":"true","aria-label":"Settings"},
  h("h2",{textContent:"⚙ SETTINGS"}),
  quitRow,
  sec("🔊 SOUND"),
  tog("Music","music"),
  sld("Music volume","musicVol"),
  tog("Sound effects","sfx"),
  sld("Effects volume","sfxVol",()=>jingle([660,880])),
  h("div",{className:"cs-r"},h("button",{className:"cs-btn",textContent:"TEST SOUND",onclick:()=>jingle([523,659,784])})),
  sec("🎨 LOOK"),
  sel("Colour theme","theme",THEMES),
  tog("Animations & effects","fx"),
  tog("Big text","big"),
  sec("⌨ KEYBOARD & MOUSE"),
  tog("Keyboard shortcuts","kbd"),
  ctlTable(KB_CONTROLS,["WHAT","KEYS"]),
  h("p",{textContent:"MOUSE / TOUCH: click or tap anything. Tap the ⌨ button beside the name box for a pop-up keyboard."}),
  // controller settings live in their own optional dropdown, closed by default
  h("details",{className:"cs-d cs-cd"},
   h("summary",{textContent:"🎮 CONTROLLER (OPTIONAL) - OPEN"}),
   tog("Controller controls","pad"),
   padBox=h("div",{className:"cs-pb"},
    tog("Controller vibration","rumble"),
    h("div",{className:"cs-r"},h("button",{className:"cs-btn",textContent:"TEST VIBRATION",onclick:()=>buzz()}),padLast=h("span",{className:"cs-pt",textContent:"NONE FOUND - PRESS A BUTTON"})),
    h("details",{className:"cs-d"},
     h("summary",{textContent:"BUTTON GUIDE"}),
     ctlTable(PAD_CONTROLS,["WHAT","BUTTON"]),
     h("p",{textContent:"BUTTONS: A = bottom (✕ on PlayStation), B = right (○), X = left (□), Y = top (△). In the quiz the four answers are matched to A, B, X, Y in the order they appear."})))),
  sec("🕹 GAMEPLAY (next game)"),
  sel("Difficulty","diff",[["ramp","RAMP UP"],[1,"EASY"],[2,"MEDIUM"],[3,"HARD"]]),
  sel("Seconds per question","time",[[10,"10"],[15,"15"],[20,"20"],[30,"30"]]),
  sel("Questions per round","round",[[5,"5"],[8,"8"],[10,"10"],[12,"12"]]),
  sel("Lives per game","lives",[[1,"1"],[3,"3"],[5,"5"],[10,"10"]]),
  sel("Pause between questions","delay",[[1200,"SHORT"],[1700,"NORMAL"],[3000,"LONG"]]),
  sec("🗑 DATA"),
  confirmBtn("RESET MY SCORES",()=>{
   try{Object.keys(localStorage).forEach(k=>{if(k===LKEY||k.indexOf("cyberquiz-seen-")===0||k.indexOf("cyberquiz-best-")===0)localStorage.removeItem(k)})}catch(e){}
   render(localScores(),"SCORES SAVED ON THIS DEVICE")}),
  confirmBtn("RESET SETTINGS",()=>{cfg=Object.assign({},DEF);commit()}),
  h("button",{className:"cs-btn cs-close",textContent:"✔ CLOSE",onclick:closeSettings}));
 ov=h("div",{id:"cs-ov",hidden:true,onclick:e=>{if(e.target===ov)closeSettings()}},pn);
 document.body.append(gear,padTag,ov);
 buildPlayer();
 buildOSK();
 apply();
}

// ================= KEYBOARD =================
const DIRS=["up","down","left","right"];
function visible(e){return !e.disabled&&!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)}
function move(dir){
 if(oskOpen())return oskMove(dir);
 const scope=ov&&!ov.hidden?ov:document;
 const items=[...scope.querySelectorAll("button,input,select,summary")].filter(visible);   // summary = the dropdown headers
 const cur=document.activeElement;
 if(!items.includes(cur)){
  // nothing focused yet: start on the main button of the current screen (PLAY / PLAY AGAIN)
  const pref=scope===document?[$("play"),$("again")].find(visible):null;
  const f=pref||items.find(e=>e.tagName==="BUTTON")||items[0];
  if(f)f.focus();return;
 }
 const c=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},[cx,cy]=c(cur);
 const vert=dir==="up"||dir==="down";let best=null,bs=1e9;
 items.forEach(e=>{if(e===cur)return;const[x,y]=c(e),dx=x-cx,dy=y-cy;
  const f=dir==="down"?dy:dir==="up"?-dy:dir==="right"?dx:-dx,o=vert?Math.abs(dx):Math.abs(dy);
  if(f>4&&f+o*2<bs){bs=f+o*2;best=e}});
 if(best){best.focus();best.scrollIntoView({block:"nearest"});beep(300,.04)}
}
addEventListener("pointerdown",()=>setIn("kbm"),true);
// Space on a button fires its click on key RELEASE in some browsers: while the pop-up keyboard is open, a Space key-up must never press DONE
addEventListener("keyup",e=>{if(oskOpen()&&e.key===" ")e.preventDefault()},true);
addEventListener("keydown",e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 setIn("kbm");
 if(e.repeat&&(e.key==="Enter"||e.key===" ")){e.preventDefault();return}   // holding Enter can no longer chain through screens
 if(oskOpen()){   // pop-up keyboard is open: it gets every key
  const k=e.key,d={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[k];
  if(k==="Escape"){e.preventDefault();closeOSK(false);return}
  if(k==="Tab"){e.preventDefault();const all=[...osk.querySelectorAll("button")],n=all.length;all[(all.indexOf(document.activeElement)+(e.shiftKey?-1:1)+n)%n].focus();return}
  if(d){e.preventDefault();move(d);return}
  if(k==="Backspace"){e.preventDefault();oskDel();return}
  if(k===" "){e.preventDefault();oskAdd(" ");oskDone.focus();return}
  if(/^[a-z0-9]$/i.test(k)){e.preventDefault();oskAdd(k.toUpperCase());oskDone.focus();return}   // typing moves focus to DONE so Enter finishes
  return;   // Enter presses whichever key is highlighted
 }
 const open=!!ov&&!ov.hidden;
 if(e.key==="Escape"){e.preventDefault();open?closeSettings():openSettings();return}
 if(!cfg.kbd)return;
 const t=e.target,tag=t.tagName,typing=(tag==="INPUT"&&t.type!=="range")||tag==="TEXTAREA";
 if(typing||tag==="SELECT")return;
 const k=e.key.toLowerCase();
 if(k==="m"){cfg.music=!cfg.music;commit();return}
 if(k==="n"){goSong(1,true);return}
 if(k==="p"){goSong(-1,true);return}
 if(k==="+"||k==="="){cfg.musicVol=Math.min(1,+(cfg.musicVol+.1).toFixed(2));commit();return}
 if(k==="-"){cfg.musicVol=Math.max(0,+(cfg.musicVol-.1).toFixed(2));commit();return}
 if(k==="s"&&!open){openSettings();return}
 const d={arrowup:"up",arrowdown:"down",arrowleft:"left",arrowright:"right"}[k];
 if(d&&(tag==="BUTTON"||tag==="BODY"||tag==="SUMMARY")){e.preventDefault();move(d);return}
 if(open)return;
 if(!$("start").classList.contains("hide")){
  const n=+e.key;
  if(n>=1&&n<=3){$("ages").children[n-1].click();return}                 // 1-3 = choose level
  if(e.key==="Enter"&&tag==="BODY"){e.preventDefault();$("play").click();return}
 }
 if(!$("end").classList.contains("hide")){
  if(k==="r"){$("newname").click();return}                                 // R = Main Menu
  if((e.key==="Enter"||e.key===" ")&&tag==="BODY"){e.preventDefault();$("again").click();return}
 }
 if(!$("game").classList.contains("hide")){
  if(k==="q"){quitGame();return}                                           // Q = back to menu
  const n=+e.key;
  if(n>=1&&n<=4&&!locked&&$("ans").children[n-1])$("ans").children[n-1].click();
  if(n===5){useFifty();return}                                             // 5 = 50/50 lifeline
  if((e.key===" "||e.key==="Enter")&&locked){e.preventDefault();skipWait()}   // skip the pause after an answer
 }
});

// ================= CONTROLLER =================
const PADMAP={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,select:8,start:9,up:12,down:13,left:14,right:15};
let prevPad={},holdPad={},padRef=null,polling=false;
// A button: press a button, open/close a dropdown header, step a drop-down list to its next option, otherwise move on
function padA(a){
 if(a&&(a.tagName==="BUTTON"||a.tagName==="SUMMARY")){a.click();return}
 if(a&&a.tagName==="SELECT"){a.selectedIndex=(a.selectedIndex+1)%a.options.length;a.dispatchEvent(new Event("change",{bubbles:true}));return}
 move("down");
}
function press(k){
 if(!cfg.pad)return;
 const a=document.activeElement;
 if(oskOpen()){   // pop-up keyboard: A type, B/LB delete, Y/RB space, Start done, Select cancel
  if(k==="a")return padA(a);
  if(k==="b"||k==="lb")return oskDel();
  if(k==="y"||k==="rb")return oskAdd(" ");
  if(k==="start")return closeOSK(true);
  if(k==="select")return closeOSK(false);
  if(DIRS.includes(k))move(k);
  return;
 }
 if(k==="lt"||k==="rt"){cfg.musicVol=Math.min(1,Math.max(0,+(cfg.musicVol+(k==="rt"?.1:-.1)).toFixed(2)));commit();return}   // triggers = music volume
 if(k==="lb")return goSong(-1,true);   // shoulder buttons change song on any other screen
 if(k==="rb")return goSong(1,true);
 const open=!!ov&&!ov.hidden;
 if(k==="select")return open?closeSettings():openSettings();
 if(open){
  if(k==="b"||k==="start")return closeSettings();
  if(k==="left"||k==="right"){
   const d=k==="left"?-1:1;
   if(a&&a.type==="range"){a.value=(+a.value+d*(+a.step||1)).toFixed(2);a.dispatchEvent(new Event("input",{bubbles:true}));a.dispatchEvent(new Event("change",{bubbles:true}));return}
   if(a&&a.tagName==="SELECT"){const n=a.selectedIndex+d;if(n>=0&&n<a.options.length){a.selectedIndex=n;a.dispatchEvent(new Event("change",{bubbles:true}))}return}
  }
  if(k==="a")return padA(a);
  if(DIRS.includes(k))move(k);
  return;
 }
 const inGame=!$("game").classList.contains("hide"),inEnd=!$("end").classList.contains("hide");
 if(inGame){
  if(k==="start")return skipWait();   // skip the pause after an answer
  if(k==="up")return useFifty();      // D-pad up = 50/50 lifeline
  const i={a:0,b:1,x:2,y:3}[k],b=i!==undefined?$("ans").children[i]:null;
  if(b&&!locked)b.click();
  return;
 }
 if(k==="start")return(inEnd?$("again"):$("play")).click();
 if(k==="b"&&inEnd)return $("again").click();
 if(k==="x"&&inEnd)return $("newname").click();
 if(!inEnd&&(k==="y"||(k==="a"&&a===$("nm"))))return openOSK(false);   // Y, or A on the name box, opens the pop-up keyboard
 if(k==="a")return padA(a);
 if(DIRS.includes(k))move(k);
}
function startPoll(){if(polling||!cfg.pad)return;polling=true;requestAnimationFrame(poll)}
function poll(){   // only runs while a controller is connected
 const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(g=>g&&g.connected):[];
 const gp=pads.find(g=>g.mapping==="standard")||pads[0]||null;   // prefer a standard-layout pad
 if(!gp||!cfg.pad){
  padRef=null;prevPad={};if(padTag)padTag.hidden=true;document.body.classList.remove("cs-padmode");polling=false;
  if(padLast&&padLast.dataset.s!=="off"){padLast.textContent=cfg.pad?"NONE FOUND - PRESS A BUTTON":"CONTROLLER CONTROLS ARE OFF";padLast.dataset.s="off"}
  setIn("kbm");return;
 }
 padRef=gp;if(padTag)padTag.hidden=false;document.body.classList.add("cs-padmode");
 if(padLast&&padLast.dataset.s!=="on"){padLast.textContent=gp.mapping==="standard"?"CONNECTED - PRESS A BUTTON":"CONNECTED (UNUSUAL LAYOUT, BUTTONS MAY DIFFER)";padLast.dataset.s="on"}
 const ax=gp.axes||[],cur={},now=performance.now();
 for(const k in PADMAP)cur[k]=!!(gp.buttons[PADMAP[k]]&&gp.buttons[PADMAP[k]].pressed);
 const sx=ax[0]||0,sy=ax[1]||0,horiz=Math.abs(sx)>=Math.abs(sy);   // stick: only the stronger direction counts, so diagonals don't double-move
 cur.left=cur.left||(horiz&&sx<-.6);cur.right=cur.right||(horiz&&sx>.6);cur.up=cur.up||(!horiz&&sy<-.6);cur.down=cur.down||(!horiz&&sy>.6);
 for(const k in cur){
  if(!cur[k])continue;
  if(!prevPad[k]){unlock();setIn("pad");if(padLast)padLast.textContent="LAST BUTTON: "+k.toUpperCase();press(k);holdPad[k]=now+350}
  else if((DIRS.includes(k)||k==="lt"||k==="rt"||(oskOpen()&&(k==="b"||k==="lb")))&&now>=holdPad[k]){press(k);holdPad[k]=now+140}   // hold a direction, a trigger (or delete in the pop-up keyboard) to repeat
 }
 prevPad=cur;
 requestAnimationFrame(poll);
}

// ================= SECRET NAMES (easter eggs) =================
// Type the code as the player name, then press PLAY. Add more codes here.
const EGGS={"V":{msg:"★ SECRET MODE: WELCOME, V ★"}};
let subText="";
function eggStart(code){
 eggStop();const e=EGGS[code];if(!e)return;
 document.documentElement.dataset.egg="1";
 const sub=document.querySelector(".sub");subText=sub.textContent;sub.textContent=e.msg;
}
function eggStop(){
 if(document.documentElement.dataset.egg){delete document.documentElement.dataset.egg;document.querySelector(".sub").textContent=subText}
}

// ================= REMEMBER LAST LEVEL (names are NOT stored) =================
const VKEY="cyberquiz-level";
try{
 localStorage.removeItem("cyberquiz-name");   // names are no longer stored between visits
 const v=localStorage.getItem(VKEY);if(v&&LEVELS[v])level=v;
}catch(e){}
$("nm").value="";   // a refresh always starts with an empty name box
addEventListener("pageshow",e=>{if(e.persisted)$("nm").value=""});   // same for back/forward cache

// ================= LEVEL BUTTONS =================
Object.keys(LEVELS).forEach(k=>{const b=document.createElement("button");b.textContent=LEVELS[k];b.dataset.k=k;
 b.onclick=()=>{level=k;[...$("ages").children].forEach(c=>c.classList.toggle("on",c===b));replay(b,"popin");try{localStorage.setItem(VKEY,k)}catch(e){}};
 if(k===level)b.classList.add("on");$("ages").appendChild(b)});

$("nm").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("play").click()}});   // Enter in the name box = PLAY
$("play").onclick=()=>{
 name=$("nm").value.trim().toUpperCase();
 if(!name){   // no name yet: controller players get the pop-up keyboard, everyone else a prompt
  if(lastIn==="pad"){$("smsg").textContent="";openOSK(true);return}
  $("smsg").textContent="TYPE YOUR NAME FIRST! (OR CLICK ⌨ FOR THE POP-UP KEYBOARD)";$("nm").focus();return;
 }
 eggStart(name);
 $("smsg").textContent="";jingle([523,659,784]);start();   // start sound
};
$("again").onclick=()=>{eggStop();show("start")};   // keep name: the box still holds it
$("newname").onclick=()=>{eggStop();$("nm").value="";$("smsg").textContent="";show("start")};
$("kb").onclick=()=>openOSK(false);
$("gmsg").onclick=()=>skipWait();   // tap the message to skip the pause after an answer
$("fifty").onclick=()=>useFifty();

// leave the quiz and go back to the start screen (the unfinished game is not scored)
function quitGame(){
 clearInterval(timer);clearTimeout(nextT);nextT=null;nextFn=null;
 locked=false;paused=false;
 eggStop();show("start");
}
// BACK TO MENU button on the quiz screen
$("quit").onclick=quitGame;

// ================= VISUAL EFFECTS (confetti, floating points, count-up) =================
const RM=matchMedia("(prefers-reduced-motion:reduce)");
const fxOn=()=>cfg.fx&&!RM.matches;
// restarts a CSS animation by removing and re-adding its class
function replay(el,cls){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
let fxCv=null,fxCtx=null,parts=[],fxRun=false;
function fxInit(){
 if(fxCv)return;
 fxCv=document.createElement("canvas");fxCv.id="fx";fxCv.setAttribute("aria-hidden","true");
 document.body.append(fxCv);fxCtx=fxCv.getContext("2d");
}
function fxColors(){
 const s=getComputedStyle(document.documentElement);
 return["--a","--b","--c","--good"].map(v=>s.getPropertyValue(v).trim()||"#ffffff");
}
function fxStart(){
 if(fxRun)return;fxRun=true;requestAnimationFrame(fxLoop);
}
function fxLoop(){
 if(fxCv.width!==innerWidth||fxCv.height!==innerHeight){fxCv.width=innerWidth;fxCv.height=innerHeight}
 fxCtx.clearRect(0,0,fxCv.width,fxCv.height);
 parts=parts.filter(p=>p.life>0&&p.y<fxCv.height+30);
 parts.forEach(p=>{
  p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.vx*=.99;p.r+=p.vr;p.life--;
  fxCtx.save();fxCtx.globalAlpha=Math.min(1,p.life/20);fxCtx.translate(p.x,p.y);fxCtx.rotate(p.r);
  fxCtx.fillStyle=p.c;fxCtx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);fxCtx.restore();
 });
 if(parts.length)requestAnimationFrame(fxLoop);
 else{fxRun=false;fxCtx.clearRect(0,0,fxCv.width,fxCv.height)}
}
// a small burst of confetti from a point (used when you answer correctly)
function burst(x,y,n){
 if(!fxOn())return;
 fxInit();const cols=fxColors();
 for(let i=0;i<n;i++){
  const ang=Math.random()*Math.PI*2,sp=2+Math.random()*5;
  parts.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp-3,g:.18,s:5+Math.random()*5,c:cols[i%cols.length],r:Math.random()*6,vr:(Math.random()-.5)*.4,life:50+Math.random()*30});
 }
 fxStart();
}
// confetti falling from the top of the screen (used on the results screen)
function rain(n){
 if(!fxOn())return;
 fxInit();const cols=fxColors();
 for(let i=0;i<n;i++){
  parts.push({x:Math.random()*innerWidth,y:-10-Math.random()*innerHeight*.5,vx:(Math.random()-.5)*2,vy:1+Math.random()*3,g:.06,s:6+Math.random()*6,c:cols[i%cols.length],r:Math.random()*6,vr:(Math.random()-.5)*.3,life:220+Math.random()*120});
 }
 fxStart();
}
// "+150" style text that floats up from a point and fades
function floatText(txt,x,y,cls){
 if(!fxOn())return;
 const d=document.createElement("div");d.className="fl"+(cls?" "+cls:"");d.textContent=txt;
 d.style.left=x+"px";d.style.top=y+"px";document.body.append(d);
 setTimeout(()=>d.remove(),1200);
}
// the final score counts up instead of just appearing
let cuT=0;
function countUp(el,to,ms){
 const id=++cuT;
 if(!fxOn()||to<=0){el.textContent=to;return}
 const t0=performance.now();
 (function f(t){
  if(id!==cuT)return;
  const p=Math.min(1,(t-t0)/ms);
  el.textContent=Math.round(to*(1-Math.pow(1-p,3)));
  if(p<1)requestAnimationFrame(f);
 })(t0);
 setTimeout(()=>{if(id===cuT)el.textContent=to},ms+150);   // safety net, in case the tab was in the background
}

// ================= GAME =================
function seenGet(){try{return JSON.parse(localStorage.getItem("cyberquiz-seen-"+level)||"[]")}catch(e){return[]}}
function seenSet(v){try{localStorage.setItem("cyberquiz-seen-"+level,JSON.stringify(v))}catch(e){}}
function showLives(){
 const n=Math.max(0,lives);
 $("lv").textContent=maxLives<=5?"♥".repeat(n)+"♡".repeat(maxLives-n):"♥ x"+n;
}
function showCombo(){
 const c=$("combo");
 if(streak>=2){c.textContent=(streak>=5?"⚡ ":"🔥 ")+"STREAK x"+streak;replay(c,"bump")}
 else c.textContent="";
}
function setMsg(t){const m=$("gmsg");m.textContent=t;replay(m,"qin")}
// 50/50 lifeline: once per game, removes two wrong answers, and halves the points for that question
function updateFifty(){
 const f=$("fifty");if(!f)return;
 f.disabled=fiftyLeft<=0||locked;
 f.textContent=fiftyLeft>0?"✂ 50/50 "+(lastIn==="pad"?"(↑)":"[5]"):"✂ USED";
}
function useFifty(){
 if(locked||fiftyLeft<=0||$("game").classList.contains("hide")||(ov&&!ov.hidden))return;
 const x=qs[idx];if(!x)return;
 const wrong=[...$("ans").children].filter(b=>b.textContent!==x.c&&!b.disabled);
 if(wrong.length<2)return;
 fiftyLeft--;usedFifty=true;
 shuffle(wrong).slice(0,2).forEach(b=>{b.disabled=true;b.classList.add("gone")});
 beep(520,.06);beep(390,.08,.06);
 updateFifty();$("fifty").blur();
}
// the short pause after each answer: it can be skipped, and it waits while settings are open
function runNext(){clearTimeout(nextT);nextT=null;const f=nextFn;nextFn=null;if(f)f()}
function schedNext(ms){nextT=setTimeout(()=>{if(ov&&!ov.hidden)schedNext(250);else runNext()},ms)}
function skipWait(){if(!nextT||(ov&&!ov.hidden))return;runNext()}
// picks a round by difficulty: RAMP UP = ~40% easy, 35% medium, 25% hard, in that order
function pickRound(pool){
 const seen=new Set(seenGet().filter(i=>i<pool.length)),by=[[],[],[]];
 pool.forEach((r,i)=>by[r[0]-1].push(i));
 const n=Math.min(cfg.round,pool.length),used=new Set(),need=[0,0,0],picks=[];
 if(cfg.diff==="ramp"){need[0]=Math.round(n*.4);need[2]=Math.round(n*.25);need[1]=n-need[0]-need[2]}
 else need[+cfg.diff-1]=n;
 [0,1,2].forEach(t=>{
  if(!need[t])return;
  // this tier first (unseen before seen), then borrow from the nearest tiers if it runs short
  const order=[t,...[0,1,2].filter(x=>x!==t).sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))];
  const list=[];
  order.forEach(o=>{const s=shuffle(by[o]);list.push(...s.filter(i=>!seen.has(i)),...s.filter(i=>seen.has(i)))});
  list.filter(i=>!used.has(i)).slice(0,need[t]).forEach(i=>{used.add(i);picks.push(i)});
 });
 let s=[...seen,...picks];if(s.length>=pool.length)s=picks.slice();
 seenSet(s);
 return picks;
}
function start(){
 // if questions.js is broken or missing, say so on screen instead of silently doing nothing
 if(typeof BANK==="undefined"||!BANK[level]||!BANK[level].length){$("smsg").textContent="QUESTIONS FAILED TO LOAD - CHECK QUESTIONS.JS";return}
 clearInterval(timer);clearTimeout(nextT);nextT=null;nextFn=null;
 const pool=BANK[level];
 TIME=cfg.time;ROUND=cfg.round;paused=false;
 const pick=pickRound(pool);
 // each row is [difficulty, question, correct, wrong, wrong, wrong, explanation]
 qs=pick.map(i=>{const r=pool[i];return{q:r[1],c:r[2],opts:shuffle(r.slice(2,6)),e:r[6]||"",d:r[0]}});
 maxLives=lives=cfg.lives;missed=[];right=0;bestStreak=0;fiftyLeft=1;usedFifty=false;
 idx=0;score=0;streak=0;myLast=null;locked=false;show("game");next();
}
function next(){
 if(idx>=qs.length)return finish(false);
 const x=qs[idx];locked=false;usedFifty=false;left=TIME;lastSec=-1;
 $("qn").textContent="Q "+(idx+1)+"/"+qs.length+" "+"★".repeat(x.d)+"☆".repeat(3-x.d);$("sc").textContent="SCORE "+score;showLives();
 $("q").textContent=x.q;replay($("q"),"qin");
 $("gmsg").textContent="";$("ans").replaceChildren();
 x.opts.forEach((o,i)=>{const b=document.createElement("button");b.textContent=o;b.onclick=()=>answer(b,o);
  b.dataset.k="["+(i+1)+"] ";b.dataset.p="("+"ABXY"[i]+") ";   // shown in front of each answer: key number, or controller button
  b.style.setProperty("--i",i);                                 // used to stagger the slide-in
  $("ans").appendChild(b)});
 showCombo();updateFifty();
 tick();clearInterval(timer);
 timer=setInterval(()=>{if(paused||document.hidden)return;left-=0.25;tick();if(left<=0)answer(null,null)},250);
}
function tick(){
 const sec=Math.max(0,Math.ceil(left)),low=sec>0&&sec<=5;
 $("tm").textContent="TIME "+sec;$("fill").style.width=Math.max(0,left/TIME*100)+"%";
 $("tm").classList.toggle("low",low);$("fill").classList.toggle("low",low);   // turns red in the last 5 seconds
 if(low&&sec<=3&&sec!==lastSec&&!locked)beep(880,.05);                       // soft tick in the last 3
 lastSec=sec;
}
function answer(btn,val){
 if(locked)return;locked=true;clearInterval(timer);
 const x=qs[idx],ok=val===x.c;
 [...$("ans").children].forEach(b=>{b.disabled=true;if(b.textContent===x.c)b.classList.add("right")});
 updateFifty();
 if(btn){btn.classList.add("pop");if(!ok)btn.classList.add("wrong")}
 let cx=innerWidth/2,cy=innerHeight/3;   // where the effects appear: on the answer pressed, or the middle if time ran out
 if(btn){const r=btn.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2}
 if(ok){streak++;right++;if(streak>bestStreak)bestStreak=streak;
  let pts=Math.round((100+Math.round(Math.max(0,left)/TIME*50)+(streak-1)*10)*[1,1.5,2][x.d-1]);
  if(usedFifty)pts=Math.round(pts/2);
  score+=pts;
  setMsg("CORRECT! +"+pts+(usedFifty?" (50/50: HALF POINTS)":"")+(streak>1?"  ("+streak+" IN A ROW!)":"")+(x.e?"  "+x.e:""));
  beep(660,.1);beep(880,.14,.1);if(streak>=3)beep(1047,.14,.22);
  floatText("+"+pts,cx,cy);burst(cx,cy,streak>=3?40:20);
  replay($("sc"),"bump")}
 else{streak=0;lives--;missed.push({q:x.q,c:x.c,you:val,e:x.e});
  setMsg((val===null?"TIME UP! ":"WRONG! ")+(x.e||"THE ANSWER IS GREEN."));
  buzz();beep(160,.3);
  floatText(val===null?"TIME UP!":"-1 ♥",cx,cy,"bad");replay($("lv"),"bump");
  const g=$("game");g.classList.add("shake");setTimeout(()=>g.classList.remove("shake"),400)}
 $("sc").textContent="SCORE "+score;showLives();showCombo();
 idx++;
 nextFn=lives<=0?()=>finish(idx<qs.length):next;   // out of lives ends the game
 schedNext(cfg.delay);                              // the pause can be skipped early (Space / Start / tap the message)
}

// end-of-quiz feedback on the questions answered wrongly
function buildReview(){
 const box=$("review");box.replaceChildren();
 const t=document.createElement("h3");box.append(t);
 if(!missed.length){t.textContent="★ PERFECT! NO MISTAKES ★";return}
 t.textContent="REVIEW: "+missed.length+(missed.length===1?" QUESTION":" QUESTIONS")+" TO LEARN FROM";
 missed.forEach((m,i)=>{
  const d=document.createElement("div");d.className="rv";d.style.setProperty("--i",i);
  const add=(c,txt)=>{const p=document.createElement("p");p.className=c;p.textContent=txt;d.append(p)};
  add("rq",m.q);
  add("ry","✗ "+(m.you===null?"No answer (time up)":"You said: "+m.you));
  add("rc","✓ Correct: "+m.c);
  if(m.e)add("re","💡 "+m.e);
  box.append(d);
 });
}
// rank title from the share of the round answered correctly
const RANKS=[[95,"★ CYBER LEGEND ★"],[80,"SECURITY PRO"],[60,"CYBER DEFENDER"],[40,"APPRENTICE"],[0,"ROOKIE - KEEP TRAINING!"]];
async function finish(out){
 show("end");
 $("endh").textContent=out?"OUT OF LIVES!":"GAME OVER";
 countUp($("final"),score,1000);
 $("keepq").textContent="PLAYING AS "+name+" - KEEP THIS NAME?";
 $("stats").textContent="CORRECT "+right+" OF "+idx+"  ·  BEST STREAK "+bestStreak;
 jingle(out?[392,330,262,196]:[523,659,784,1047]);   // game-over sound
 const pct=qs.length?Math.round(right/qs.length*100):0;
 const rk=RANKS.find(r=>pct>=r[0])||RANKS[RANKS.length-1];
 $("rank").textContent=rk[1];replay($("rank"),"go2");
 // personal best for this level (kept on this device)
 let prev=0;const bk="cyberquiz-best-"+level;
 try{prev=+localStorage.getItem(bk)||0}catch(e){}
 const isBest=score>0&&score>prev;
 if(isBest){try{localStorage.setItem(bk,String(score))}catch(e){}}
 const pb=$("pb");pb.className="pb";
 pb.textContent=isBest?(prev?"★ NEW PERSONAL BEST! (OLD: "+prev+") ★":"★ FIRST SCORE SET! ★"):"PERSONAL BEST: "+prev;
 if(isBest){void pb.offsetWidth;pb.classList.add("new")}
 if(isBest||pct>=60)rain(pct>=80?160:100);
 eggStop();buildReview();
 $("emsg").textContent="SAVING SCORE...";
 const ok=await saveScore();
 $("emsg").textContent=ok==="db"?"SCORE SAVED TO LEADERBOARD!":ok==="local"?"SAVED ON THIS DEVICE ONLY":"COULD NOT SAVE SCORE";
 loadBoard();
}

// ---------- leaderboard ----------
const LKEY="cyberquiz-scores";
function localScores(){try{return JSON.parse(localStorage.getItem(LKEY)||"[]")}catch(e){return[]}}
async function saveScore(){
 const rec={name,score,level,at:Date.now()};myLast=rec;
 if(db){   // online leaderboard, but never wait more than 8 seconds for it: fall back to saving on this device
  try{await Promise.race([db.collection("scores").add(rec),new Promise((_,no)=>setTimeout(()=>no(new Error("timeout")),8000))]);return"db"}catch(e){}
 }
 try{const l=localScores();l.push(rec);l.sort((a,b)=>b.score-a.score);localStorage.setItem(LKEY,JSON.stringify(l.slice(0,20)));return"local"}catch(e){return null}
}
function render(list,note){
 const tb=$("lb");tb.replaceChildren();
 if(!list.length){const r=tb.insertRow(),c=r.insertCell();c.colSpan=4;c.textContent="NO SCORES YET - BE THE FIRST!";}
 list.slice(0,10).forEach((s,i)=>{const r=tb.insertRow();
  r.style.setProperty("--i",i);
  if(myLast&&s.name===myLast.name&&s.score===myLast.score&&s.at===myLast.at)r.className="me";
  [i+1,s.name,SHORT[s.level]||"",s.score].forEach(v=>{r.insertCell().textContent=v})});
 $("lbnote").textContent=note;
}
let unsub=null;
function loadBoard(){
 if(db){
  if(unsub)return;
  const t=setTimeout(()=>render(localScores(),"SHOWING THIS DEVICE ONLY"),10000);
  unsub=db.collection("scores").orderBy("score","desc").limit(10).onSnapshot(
   s=>{clearTimeout(t);render(s.docs.map(d=>d.data()),"SHARED ONLINE LEADERBOARD")},
   ()=>{clearTimeout(t);unsub=null;render(localScores(),"SHOWING THIS DEVICE ONLY")});
 }else render(localScores(),"SCORES SAVED ON THIS DEVICE");
}

// ---------- start-up (keep at the very bottom) ----------
buildSettings();
updateLegend();   // fill in the control hints on every screen
enter($("start"));
focusMain("start");
if(typeof BANK==="undefined")$("smsg").textContent="QUESTIONS FAILED TO LOAD - CHECK QUESTIONS.JS";   // warn straight away if questions.js is broken
startPoll();addEventListener("gamepadconnected",startPoll);
render(localScores(),"LOADING...");
// the shared online leaderboard only exists when the page runs inside Claude; anywhere else (a normal repo/site) it stays on this device.
(async()=>{
 try{
  if(typeof claude!=="undefined"&&claude&&typeof claude.use==="function")
   db=await Promise.race([claude.use("db"),new Promise((_,no)=>setTimeout(()=>no(new Error("timeout")),5000))]);
 }catch(e){db=null}
 loadBoard();
})();
