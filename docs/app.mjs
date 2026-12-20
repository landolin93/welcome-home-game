import {STREETS,ROUNDS,ACTIONS,PLANS,LOTS,newBoard,makeDeck,makePlans,legal,legalNumbers,hasMove,placeAddress,actionTargets,estateList,applyMove,score,cleanName,location as lotLocation} from './engine.mjs';
import {firebaseConfig,region,useEmulators} from './config.js';

const app=document.querySelector('#app'),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const storeKey='alder-avenue-v3';

/* ---------- Icons (original line icons, 24×24) ---------- */
const ICON={
 house:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 pool:'<path d="M2 16c2 0 2-1.5 4-1.5S8 16 10 16s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M2 20.5c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M8 13V6a2 2 0 0 1 4 0M15 13V6a2 2 0 0 1 4 0"/><path d="M8 9h7"/>',
 tree:'<path d="M12 22v-5"/><path d="M12 2.5 5.5 11H9l-4 6h14l-4-6h3.5z"/>',
 fence:'<path d="M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14"/><path d="M3 10h18M3 16h18"/>',
 tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
 hat:'<path d="M2 18h20"/><path d="M4 18v-2a8 8 0 0 1 16 0v2"/><path d="M10 8.5V5h4v3.5"/>',
 copy:'<path d="M2 12 7 7.5l5 4.5v8H2z"/><path d="M12 12l5-4.5 5 4.5v8H12"/><path d="M6 20v-3h2v3M16 20v-3h2v3"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
 trophy:'<path d="M6 9H4a2 2 0 0 1 0-4h2M18 9h2a2 2 0 0 0 0-4h-2"/><path d="M6 3h12v6a6 6 0 0 1-12 0z"/><path d="M12 15v4M8 21h8"/>',
 play:'<path d="m7 4 13 8-13 8z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 next:'<path d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
 tv:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 skip:'<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 flag:'<path d="M5 22V4"/><path d="M5 4h13l-2.5 4.5L18 13H5"/>',
 chev:'<path d="m6 9 6 6 6-6"/>',
 spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
 miss:'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'
};
const ic=(name,cls='')=>'<svg class="ic '+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+ICON[name]+'</svg>';
const ACTION_ICON={pool:'pool',park:'tree',fence:'fence',value:'tag',worker:'hat',bis:'copy'};
const aic=a=>ic(ACTION_ICON[a]||'spark');
const HINT={
 pool:'Place it on a lot with a blue pool marker to build a pool there.',
 park:'Plants a tree in the park on whichever street you build.',
 fence:'After you place it, add a fence anywhere to close off an estate.',
 value:'After you place it, raise what completed estates of one size are worth.',
 worker:'Nudge the number up or down by up to 2 before you place it.',
 bis:'After you place it, copy a neighboring address into an empty lot (−2 points).'
};
const PROMPT={
 pool:'Build the pool on the lot you just numbered.',
 park:'Plant a tree in this street’s park.',
 fence:'Tap a fence slot under any street to split it into estates.',
 value:'Pick an estate size to make it worth more.',
 worker:'Hire the worker to lock in your number.',
 bis:'Tap a highlighted lot to copy its neighbor’s address.'
};
const NO_TARGET={
 pool:'This lot has no pool marker, so there is no pool to build. Confirm to keep your address.',
 park:'This street’s park is already full. Confirm to keep your address.',
 fence:'There is nowhere left to place a fence. Confirm to keep your address.',
 value:'Every estate size is already at maximum value. Confirm to keep your address.',
 worker:'Confirm to keep your address.',
 bis:'No empty lot sits next to an address you could copy. Confirm to keep your address.'
};

/* ---------- State ---------- */
let room=null,solo=null,code=null,project=0,n=null,index=null,ability=false,target=null,error='',busy=false,polling=false,epoch=0,hostScreen=false,clockOffset=0,poll=null,call=null,qrLoaded=null,toastTimer=null;
let local={};try{local=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
solo=local.solo||null;code=local.code||null;
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify({solo,code}))}catch{}};
const reset=()=>{project=0;n=null;index=null;ability=false;target=null};
function fail(e){error=e?.message||String(e);const node=$('#error');if(node)node.textContent=error;else render()}
function toast(msg){const t=$('#toast');if(!t)return;t.innerHTML=ic('check')+'<span>'+esc(msg)+'</span>';t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},2600)}

/* ---------- Multiplayer plumbing (unchanged behavior) ---------- */
async function initialize(){if(call)return;if(!firebaseConfig)throw Error('Multiplayer is not configured. You can play solo now.');const root='https://www.gstatic.com/firebasejs/11.10.0/';const [a,b,c]=await Promise.all([import(root+'firebase-app.js'),import(root+'firebase-auth.js'),import(root+'firebase-functions.js')]);const client=a.initializeApp(firebaseConfig),auth=b.getAuth(client),fn=c.getFunctions(client,region);if(useEmulators){b.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});c.connectFunctionsEmulator(fn,'127.0.0.1',5001)}await auth.authStateReady();if(!auth.currentUser)await b.signInAnonymously(auth);call=c.httpsCallable(fn,'game')}
async function api(op,d={}){await initialize();const res=await call({op,code,...d});return res.data}
function setRoom(r){if(room?.round!==r.round)reset();room=r;code=r.code;clockOffset=r.serverNow-Date.now();save()}
async function act(op,data={}){if(busy)return false;busy=true;epoch++;error='';try{const r=await api(op,data);setRoom(r);solo=null;save();render();if(!poll)poll=setInterval(refresh,1800);return true}catch(e){fail(e);return false}finally{busy=false}}
async function refresh(){if(busy||polling||!code)return;polling=true;const tick=epoch;try{const r=await api('state');if(busy||tick!==epoch)return;const before=room?JSON.stringify({...room,serverNow:0}):'';const prevRound=room?.round;setRoom(r);if(JSON.stringify({...r,serverNow:0})!==before){render();if(prevRound!==undefined&&r.round!==prevRound&&r.phase==='playing')toast('Round '+(r.round+1)+' — new offers are in')}const expired=r.deadline>0&&r.deadline<=r.serverNow,all=r.players.length&&r.players.every(p=>p.ready);if(r.phase==='playing'&&!r.paused&&r.auto&&(expired||all)){try{const next=await api('next',{round:r.round});if(!busy&&tick===epoch){setRoom(next);render()}}catch{}}}catch(e){if(!busy&&tick===epoch)fail(e)}finally{polling=false}}
function leave(){if(!confirm('Leave this game on this device?'))return;epoch++;clearInterval(poll);poll=null;room=null;solo=null;code=null;hostScreen=false;error='';save();reset();render()}
function startSolo(){epoch++;solo={phase:'playing',round:0,board:newBoard(),deck:makeDeck(),plans:makePlans()};room=null;code=null;clearInterval(poll);poll=null;error='';save();reset();render()}
function host(){const name=cleanName($('#name').value);act('create',{name,limit:Number($('#capacity').value),seconds:Number($('#seconds').value),hostPlays:$('#hostplays').checked,auto:$('#auto').checked})}
function join(){const c=$('#joincode').value.trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(c)){fail('Enter the six-character room code.');return}act('join',{code:c,name:cleanName($('#name').value)})}

/* ---------- Turn flow ---------- */
function offers(){return solo?solo.deck[solo.round]?.offers:room?.offers}
function currentBoard(){return solo?solo.board:room?.me?.board}
function isLocked(){return !!(room&&(room.me?.ready||room.paused||(room.deadline&&Date.now()+clockOffset>=room.deadline)))}
function inGame(){return !!(solo?.phase==='playing'||(room?.phase==='playing'&&room.me&&!hostScreen))}
function selectOffer(i){if(isLocked()||!offers()?.[i])return;project=i;n=offers()[i].n;index=null;ability=false;target=null;error='';render()}
function chooseNumber(v){n=v;index=null;ability=false;target=null;render()}
// Tapping a lot places the address and goes straight to the project step.
function chooseLot(i){index=i;error='';continueAbility()}
function chooseTarget(t){target=t;render()}
function continueAbility(){if(index===null)return render();ability=true;target=null;try{const o=offers(),m={choice:project,n:n??o[project].n,index},b=placeAddress(currentBoard(),o,m),t=actionTargets(b,o[project],m);if(t.length===1)target=t[0].id}catch(e){ability=false;index=null;error=e.message}render()}
function undo(){index=null;ability=false;target=null;error='';render()}
async function submit(pass=false,skip=false){const o=offers(),b=currentBoard(),m=pass?{pass:true}:{choice:project,n:n??o[project].n,index,target:skip?null:target};
 if(solo){try{const plans=solo.plans,before=score(b,plans).total;solo.board=applyMove(b,o,m);const gained=score(solo.board,plans).total-before;solo.round++;if(solo.round>=ROUNDS||Object.values(solo.board.lots).every(Boolean))solo.phase='finished';reset();save();render();toast((pass?'Missed turn':'Turn '+solo.round+' built')+' · '+(gained>=0?'+':'−')+Math.abs(gained)+' points')}catch(e){fail(e)}}
 else if(await act('submit',{round:room.round,move:m}))toast('Turn confirmed. Waiting for the others.')}
function advance(){const all=room.players.every(p=>p.ready),expired=room.deadline&&Date.now()+clockOffset>=room.deadline;if(!all&&!expired&&!confirm('Advance now? Anyone who has not confirmed gets a missed turn (−2).'))return;act('next',{round:room.round,force:!all&&!expired})}
function invite(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',room.code);return u.href}
async function share(){try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'Alder & Avenue',text:'Join my game — room '+room.code,url:invite()});return}await navigator.clipboard.writeText(invite());toast('Invite link copied')}catch(e){if(e?.name!=='AbortError')fail(invite())}}
async function drawQR(){const el=$('#qr');if(!el||!room)return;try{if(!qrLoaded)qrLoaded=import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');const q=await qrLoaded;if(!el.isConnected)return;el.replaceChildren();const canvas=document.createElement('canvas');el.append(canvas);await q.toCanvas(canvas,invite(),{width:170,margin:1,color:{dark:'#1f3a32',light:'#ffffff'}})}catch{el.textContent='QR code unavailable. Share the room code instead.'}}

/* ---------- Small view helpers ---------- */
const hue=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,17);
const initials=s=>String(s).trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?';
const avatar=name=>'<span class="avatar" style="--h:'+hue(name)+'">'+esc(initials(name))+'</span>';
const plural=(k,w)=>k+' '+w+(k===1?'':'s');
function heroArt(){
 const house=(x,w,h,roof,wall,num)=>{const y=298-h,r=w*.42;return '<g><path d="M'+(x-4)+' '+(y+2)+' L'+(x+w/2)+' '+(y-r)+' L'+(x+w+4)+' '+(y+2)+'Z" fill="'+roof+'"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+wall+'"/><rect x="'+(x+w/2-7)+'" y="'+(298-24)+'" width="14" height="24" rx="2" fill="'+roof+'"/><rect x="'+(x+8)+'" y="'+(y+12)+'" width="14" height="12" rx="2" fill="#fff8e1"/>'+(w>60?'<rect x="'+(x+w-22)+'" y="'+(y+12)+'" width="14" height="12" rx="2" fill="#fff8e1"/>':'')+'<text x="'+(x+w/2)+'" y="'+(y-r*.25)+'" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="#fff">'+num+'</text></g>'};
 const tree=(x,s=1)=>'<g><rect x="'+(x-3)+'" y="'+(298-18*s)+'" width="6" height="'+18*s+'" fill="#7a5a3a"/><circle cx="'+x+'" cy="'+(298-30*s)+'" r="'+18*s+'" fill="#5f9a6c"/><circle cx="'+(x+8*s)+'" cy="'+(298-40*s)+'" r="'+11*s+'" fill="#7fbf8f"/></g>';
 return '<svg class="hero-art" viewBox="0 0 560 340" role="img" aria-label="Illustration of a small neighborhood street"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde7b4"/><stop offset="1" stop-color="#f7f0e0"/></linearGradient></defs><rect width="560" height="340" fill="url(#sky)"/><circle cx="458" cy="74" r="36" fill="#f3c766"/><circle cx="458" cy="74" r="52" fill="#f3c766" opacity=".18"/><path d="M0 178 Q140 120 280 168 T560 146 V340 H0Z" fill="#d6e2bf"/><path d="M0 214 Q170 176 330 206 T560 196 V340 H0Z" fill="#bfd3a3"/>'
 +tree(28,.9)+house(52,74,70,'#c8553d','#fbeee2',2)+house(142,62,58,'#3f7d5c','#eef5e6',5)+'<g stroke="#9b6133" stroke-width="4" stroke-linecap="round"><path d="M215 298v-30M227 298v-30M239 298v-30M211 278h32"/></g>'+house(252,80,76,'#2f6f8f','#e8f2f6',8)+tree(352,1.1)+house(380,66,62,'#c0604a','#fcefe7',11)+'<rect x="452" y="286" width="56" height="12" rx="6" fill="#2f8fc0"/><path d="M458 292h44" stroke="#bfe3f5" stroke-width="2" stroke-dasharray="6 5"/>'+tree(528,.8)
 +'<rect y="298" width="560" height="8" fill="#e9dfc6"/><rect y="306" width="560" height="34" fill="#5d6a64"/><path d="M12 323 H548" stroke="#e9dfa9" stroke-width="3" stroke-dasharray="16 12"/></svg>'}

/* ---------- Screens ---------- */
function home(){const q=new URLSearchParams(location.search).get('room')||'',online=!!firebaseConfig;
 return '<div class="home"><section class="hero"><p class="eyebrow">A game-night city builder</p><h1>Build the best block in town.</h1><p class="lede">Everyone gets the same three offers each round. Place your addresses, add pools and parks, and plan the neighborhood that scores the most.</p>'+heroArt()+'<div class="hero-facts"><span class="pill">'+ic('clock')+' About 20 minutes</span><span class="pill">'+ic('users')+' 1–40 players</span><span class="pill">'+ic('flag')+' 24 rounds</span></div></section>'
 +'<section class="panel stack"><h2>Let’s play</h2><div><label for="name">Your name</label><input id="name" maxlength="24" placeholder="e.g. Sam" autocomplete="nickname"></div>'
 +'<div class="choice"><div class="choice-head"><span class="badge">'+ic('house')+'</span><div><b>Solo game</b><p>Practice on your own. Your game saves on this device.</p></div></div><button class="gold big wide" data-do="solo">'+ic('play')+'Start solo game</button></div>'
 +'<div class="choice"><div class="choice-head"><span class="badge">'+ic('link')+'</span><div><b>Join a room</b><p>Enter the code shown on the host’s screen.</p></div></div><div class="row"><input style="flex:1;min-width:0;text-transform:uppercase;letter-spacing:.2em;font-weight:700" maxlength="6" id="joincode" placeholder="ROOM CODE" value="'+esc(q)+'" autocapitalize="characters"><button data-do="join" '+(online?'':'disabled')+'>Join</button></div></div>'
 +'<details class="choice"'+(q?'':'')+'><summary class="choice-head"><span class="badge">'+ic('users')+'</span><div><b>Host a room</b><p>Run game night for up to 40 phones.</p></div>'+ic('chev','chev')+'</summary><div class="stack"><div class="grid2"><div><label for="capacity">Players</label><select id="capacity"><option>10</option><option selected>20</option><option>30</option><option>40</option></select></div><div><label for="seconds">Round timer</label><select id="seconds"><option value="0">No timer</option><option value="30">30 sec</option><option value="45" selected>45 sec</option><option value="60">60 sec</option><option value="90">90 sec</option><option value="120">2 min</option></select></div></div><label class="checkline"><input type="checkbox" id="hostplays" checked>I’m playing too</label><label class="checkline"><input type="checkbox" id="auto" checked>Start the next round when everyone is ready</label><button class="wide" data-do="host" '+(online?'':'disabled')+'>'+ic('users')+'Create room</button></div></details>'
 +(online?'':'<div class="setup">Online rooms aren’t set up yet, so only solo games work. The README explains how to connect Firebase.</div>')
 +'<p id="error" class="error">'+esc(error)+'</p></section></div>'}

function lobby(){const full=room.players.length+'/'+room.limit;
 return '<section class="panel stack lobby"><div class="spread"><div><p class="eyebrow">Lobby</p><h2>Waiting for players</h2></div><span class="pill">'+ic('users')+full+'</span></div>'
 +'<div class="spread"><div class="stack"><p class="caption">Room code</p><div class="code-tiles" aria-label="Room code '+esc(room.code)+'">'+[...room.code].map(c=>'<span>'+esc(c)+'</span>').join('')+'</div><div class="row"><button class="soft" data-do="share">'+ic('link')+'Share invite</button></div><p class="caption">'+(room.seconds?room.seconds+' seconds per round':'No round timer')+' · '+(room.auto?'rounds advance automatically':'host advances rounds')+'</p></div><div class="qr" id="qr">Loading QR code…</div></div>'
 +'<div class="players">'+(room.players.length?room.players.map(p=>'<div class="person">'+avatar(p.name)+'<span class="name">'+esc(p.name)+(p.isHost?' <span class="caption">(host)</span>':'')+'</span>'+(room.host&&!p.isHost?'<button class="ghost" data-kick="'+esc(p.id)+'" aria-label="Remove '+esc(p.name)+'">'+ic('x')+'</button>':'')+'</div>').join(''):'<p class="caption">No one has joined yet. Share the code or QR.</p>')+'</div>'
 +'<p id="error" class="error">'+esc(error)+'</p>'+(room.host?'<button class="big" data-do="start" '+(!room.players.length?'disabled':'')+'>'+ic('play')+'Start game</button>':'<p class="notice">'+ic('clock')+'You’re in! The host will start the game soon.</p>')+'</section>'}

function cards(o,disabled=false){return '<div class="offers" role="group" aria-label="This round’s offers">'+o.map((x,i)=>'<button class="offer '+(i===project?'active':'')+'" data-offer="'+i+'" style="--project:'+ACTIONS[x.a].color+'" aria-pressed="'+(i===project)+'" aria-label="Offer '+(i+1)+': address '+x.n+', '+ACTIONS[x.a].name+'" '+(disabled?'disabled':'')+'><span class="band">'+aic(x.a)+'<span>'+ACTIONS[x.a].name+'</span></span><span class="num">'+x.n+'</span><span class="key">'+(i+1)+'</span></button>').join('')+'</div>'}

function scorePanel(b,plans){const s=score(b,plans),rows=[['Houses built',s.buildings],['Full streets',s.streetBonus],['Estates',s.estate],['Parks',s.parks],['Swimming pools',s.pools],['Workers',s.workers],['City plans',s.plans],['Bis & missed turns',-s.penalty]];
 return '<section class="panel side-card"><h3>'+ic('spark')+'Score</h3><div class="score-grid">'+rows.map(([l,v])=>'<span>'+l+'</span><b class="'+(v<0?'neg':'')+'">'+(v<0?'−'+Math.abs(v):v)+'</b>').join('')+'</div><div class="score-total"><span>Total</span><b>'+s.total+'</b></div></section>'
 +'<section class="panel side-card"><h3>'+ic('flag')+'City plans</h3>'+s.goals.map(g=>'<div class="goal '+(g.done?'done':'')+'"><span class="dot">'+ic(g.done?'check':'flag')+'</span><div class="goal-details"><b>'+g.name+'</b><p>'+g.description+'</p></div><span class="pts">+'+g.points+'</span></div>').join('')+'</section>'}

function development(b){return '<section class="panel side-card"><h3>'+ic('house')+'Neighborhood</h3><div class="dev-tracks"><div class="dev-item" style="color:var(--pool)">'+ic('pool')+'<b>'+Object.keys(b.pools).length+'</b><span>Pools</span></div><div class="dev-item" style="color:var(--worker)">'+ic('hat')+'<b>'+b.workers+'</b><span>Workers</span></div><div class="dev-item" style="color:var(--bis)">'+ic('copy')+'<b>'+b.bis+'</b><span>Bis</span></div><div class="dev-item" style="color:var(--danger)">'+ic('miss')+'<b>'+b.misses+'</b><span>Missed</span></div></div>'
 +'<p class="caption" style="margin-top:12px">Estate values (points per completed estate)</p><div class="estate-values">'+b.values.map((v,i)=>'<div>'+(i+1)+' '+(i?'houses':'house')+'<b>'+((i+1)*2+v)+'</b><span class="pips">'+[0,1,2].map(k=>'<i class="'+(k<v?'on':'')+'"></i>').join('')+'</span></div>').join('')+'</div></section>'}

function hostPanel(){if(!room)return '';const count=room.players.filter(p=>p.ready).length,total=room.players.length||1;
 return '<section class="panel side-card stack"><div class="spread"><h3 style="margin:0">'+ic('users')+'Room '+esc(room.code)+'</h3><span class="pill">'+count+'/'+room.players.length+' ready</span></div><div class="ready-bar"><i style="width:'+Math.round(count/total*100)+'%"></i></div><div class="players">'+room.players.map(p=>'<div class="person '+(p.ready?'ready':'')+'">'+avatar(p.name)+'<span class="name">'+esc(p.name)+'</span>'+(p.ready?ic('check'):'')+'</div>').join('')+'</div>'
 +(room.host?'<div class="row"><button class="soft" data-do="'+(room.paused?'resume':'pause')+'">'+ic(room.paused?'play':'pause')+(room.paused?'Resume':'Pause')+'</button><button style="flex:1" data-do="next" '+(room.paused?'disabled':'')+'>'+ic('next')+(count===room.players.length?'Next round':'Advance now')+'</button></div>'+(room.me?'<button class="ghost" data-do="screen">'+ic(hostScreen?'house':'tv')+(hostScreen?'Back to my board':'Show TV display')+'</button>':''):'')+'</section>'}

function boardHTML(b,num,locked,targets=[],action='',placedStreet=-1){let start=0;const estates=estateList(b);
 return '<div class="board">'+STREETS.map((s,r)=>{const base=start;start+=s.size;const built=Array.from({length:s.size},(_,i)=>b.lots[base+i]).filter(Boolean).length,parkNext=action==='park'&&r===placedStreet&&target!==null;
  return '<div class="street"><div class="street-head"><span class="street-name">'+s.name+'</span><span class="count">'+built+'/'+s.size+'</span><span class="park-track" aria-label="Park '+b.parks[r]+' of '+s.parkMax+'">'+Array.from({length:s.parkMax},(_,i)=>'<span class="tree '+(b.parks[r]>i?'on':'')+(parkNext&&b.parks[r]-1===i?' next':'')+'">'+ic('tree')+'</span>').join('')+'</span></div>'
  +'<div class="lots" style="--count:'+s.size+'">'+Array.from({length:s.size},(_,i)=>{const k=base+i,v=b.lots[k],can=!locked&&legal(b,k,num),sel=index===k,pool=s.pools.includes(i),builtPool=b.pools[k],e=estates.find(e=>e.start<=k&&e.end>=k);
   const bisTarget=action==='bis'?targets.find(t=>t.id.split(':')[0]===String(k)):null,complete=e?.complete&&e.size<=5&&v;
   const cls=['lot',v?'filled':can?'legal':'',v?.anchor?'anchor':'',sel?'selected':'',complete?'estate-complete':'',bisTarget?'ability-lot':'',bisTarget&&target===bisTarget.id?'chosen':'',sel&&action==='pool'&&target!==null?'pool-next':''].filter(Boolean).join(' ');
   const label=s.name+' lot '+(i+1)+(v?', address '+v.n:', empty')+(pool?', pool lot':'')+(can?', tap to build':'');
   const inner=v?'<span class="house"></span><span class="num">'+v.n+'</span>'+(v.bis?'<span class="tag">bis</span>':v.anchor?'<span class="tag">fixed</span>':''):bisTarget?'<span class="empty">copy</span>':'<span class="empty">·</span><span class="plus">'+ic('plus')+'</span>';
   return '<div class="lot-wrap '+(b.boundaries[k]?'boundary':'')+'"><button class="'+cls+'" '+(bisTarget?'data-target="'+bisTarget.id+'"':'data-lot="'+k+'"')+' aria-label="'+label+'" '+(!can&&!bisTarget?'disabled':'')+'>'+inner+(pool?'<span class="pool-mark '+(builtPool?'built':'')+'"></span>':'')+'</button></div>'}).join('')+'</div>'
  +(action==='fence'?'<div class="fence-track" style="--count:'+s.size+'">'+Array.from({length:s.size},(_,i)=>{if(i===s.size-1)return '<div></div>';const k=base+i,ok=targets.some(t=>t.id===String(k));return '<div><button class="fence-target '+(b.boundaries[k]&&!ok?'built':'')+' '+(target===String(k)?'chosen':'')+'" data-target="'+k+'" '+(!ok?'disabled':'')+' aria-label="Fence between lots '+(i+1)+' and '+(i+2)+' on '+s.name+'">'+ic('fence')+'</button></div>'}).join('')+'</div>':'')
  +'<div class="road"></div></div>'}).join('')+'</div>'}

function abilityPanel(c,targets,num){const a=c.a,valid=target!==null&&targets.some(t=>t.id===target),chosen=targets.find(t=>t.id===target);let body='';
 if(!targets.length)body='<p class="notice warn">'+NO_TARGET[a]+'</p>';
 else if(a==='value'){const b=currentBoard();body='<div class="chips">'+targets.map(t=>{const i=+t.id,now=(i+1)*2+b.values[i];return '<button class="chip '+(t.id===target?'on':'')+'" data-target="'+t.id+'">'+(i+1)+' '+(i?'houses':'house')+'<small>'+now+'→'+(now+1)+' pts</small></button>'}).join('')+'</div>'}
 else if(a==='fence'||a==='bis')body='<p class="chosen-line">'+(chosen?ic('check')+' '+esc(chosen.label):'Nothing chosen yet.')+'</p>';
 else body='<div class="chips">'+targets.map(t=>'<button class="chip '+(t.id===target?'on':'')+'" data-target="'+esc(t.id)+'">'+ic('check')+esc(t.label)+'</button>').join('')+'</div>';
 return '<div class="ability" style="--project:'+ACTIONS[a].color+'"><div class="ability-head"><span class="badge">'+aic(a)+'</span><div><h3>'+ACTIONS[a].name+'</h3><p>'+(targets.length?PROMPT[a]:'Address '+num+' is placed.')+'</p></div></div>'+body+'</div>'}

function hostDisplay(o,round,plans){return '<section class="panel host-display stack"><div class="spread"><div><p class="eyebrow">Room '+esc(room.code)+'</p><h2>Round '+(round+1)+' of '+ROUNDS+'</h2></div><div class="big-clock clock" id="clock"></div></div>'+cards(o,true)
 +'<div class="grid2">'+PLANS.filter(p=>plans.includes(p.id)).map(p=>'<div class="goal"><span class="dot">'+ic('flag')+'</span><div class="goal-details"><b>'+p.name+'</b><p>'+p.description+'</p></div><span class="pts">+'+p.points+'</span></div>').join('')+'</div>'+hostPanel()+'<p id="error" class="error">'+esc(error)+'</p></section>'}

function game(){const b=currentBoard(),o=offers(),round=solo?solo.round:room.round,plans=solo?solo.plans:room.plans,locked=isLocked(),c=o[project],num=n??c.n;
 if(room&&(!b||hostScreen))return hostDisplay(o,round,plans);
 const m={choice:project,n:num,index};let preview=b,targets=[],canSkip=true;
 if(ability&&!locked&&index!==null){try{preview=placeAddress(b,o,m);targets=actionTargets(preview,c,m);canSkip=!(c.a==='worker'&&num!==c.n)}catch{ability=false;target=null;index=null;preview=b}}
 let shown=preview;if(ability&&target!==null&&targets.some(t=>t.id===target)){try{shown=applyMove(b,o,{...m,target})}catch{}}
 const base=score(b,plans).total,sc=score(shown,plans),delta=sc.total-base,noMove=!locked&&!ability&&!hasMove(b,o),valid=target!==null&&targets.some(t=>t.id===target);
 const placedStreet=index!==null?lotLocation(index)?.r??-1:-1;
 const st=(k,t,state)=>'<div class="step '+state+'"><span class="n">'+(state==='done'?'✓':k)+'</span><span class="t">'+t+'</span></div>';
 const steps='<div class="steps">'+st(1,'Pick an offer','done')+st(2,'Place address',locked||ability?'done':'on')+st(3,'Use project',locked?'done':ability?'on':'')+'</div>';
 let bar;
 if(locked)bar='<div class="actionbar"><span class="status">'+ic(room.paused?'pause':room.me.ready?'check':'clock')+(room.paused?'The host paused the game.':room.me.ready?'Turn confirmed. Waiting for the next round…':'Time’s up. Waiting for the next round…')+'</span></div>';
 else if(ability)bar='<div class="actionbar">'+(targets.length?'<button class="primary big" data-do="submit" '+(valid?'':'disabled')+'>'+ic('check')+'Confirm turn'+(valid&&delta?' · +'+delta:'')+'</button><button class="soft" data-do="skip" '+(!canSkip?'disabled':'')+'>'+ic('skip')+'Skip project</button>':'<button class="primary big" data-do="skip" '+(!canSkip?'disabled':'')+'>'+ic('check')+'Confirm turn</button>')+'<button class="ghost" data-do="undo">'+ic('undo')+'Undo</button></div>';
 else if(noMove)bar='<div class="actionbar"><button class="primary big gold" data-do="pass">'+ic('miss')+'Take a missed turn (−2)</button></div>';
 else{const fits=Array.from({length:LOTS},(_,k)=>k).some(k=>legal(b,k,num));bar='<div class="actionbar"><button class="primary big" data-do="continue" disabled>'+ic(fits?'plus':'x')+(fits?'Tap a glowing lot to place '+num:num+' doesn’t fit anywhere. Pick another offer.')+'</button></div>'}
 const hint=!ability&&!locked?'<p class="hint" style="--project:'+ACTIONS[c.a].color+'">'+aic(c.a)+'<span><b>'+ACTIONS[c.a].name+':</b> '+HINT[c.a]+'</span></p>'+(c.a==='worker'?'<div class="offsets"><span class="caption">Address</span>'+legalNumbers(c).map(v=>'<button class="'+(num===v?'':'ghost')+'" data-number="'+v+'" aria-pressed="'+(num===v)+'">'+v+'</button>').join('')+'</div>':''):'';
 const warn=noMove?'<p class="notice warn" style="margin-top:12px">'+ic('miss')+'None of these offers fits anywhere on your streets.</p>':'';
 return '<div class="game-head"><div><p class="eyebrow">'+(solo?'Solo game':'Room '+esc(room.code))+'</p><div class="round-meter"><h2>Round '+(round+1)+' <span class="muted" style="font-size:.6em">of '+ROUNDS+'</span></h2><span class="round-bar"><i style="width:'+Math.round(round/ROUNDS*100)+'%"></i></span></div></div><div class="head-stats">'+(room?'<div class="stat"><span class="caption">Time</span><b class="clock" id="clock"></b></div>':'')+'<div class="stat"><span class="caption">'+(ability&&delta?'After this turn':'Score')+'</span><b>'+sc.total+'</b>'+(ability&&delta?'<span class="delta">+'+delta+'</span>':'')+'</div></div></div>'
 +'<div class="game-layout"><section class="panel">'+steps+cards(o,locked)+hint+warn+(ability&&!locked?abilityPanel(c,targets,num):'')+boardHTML(shown,num,locked||ability,ability?targets:[],ability?c.a:'',placedStreet)+'<p class="error" id="error" style="margin-top:10px">'+esc(error)+'</p>'+bar+'</section>'
 +'<aside class="sidebar">'+hostPanel()+scorePanel(shown,plans)+development(shown)+'</aside></div>'}

function finished(){const b=currentBoard(),plans=solo?solo.plans:room.plans,list=room?[...room.players].sort((a,b)=>b.score.total-a.score.total):[];let rank=0,last=null;const ranked=list.map((p,i)=>{if(p.score.total!==last){rank=i+1;last=p.score.total}return {...p,rank}});
 const podium=ranked.length?'<div class="podium">'+[1,0,2].map(i=>ranked[i]?'<div class="p'+(i+1)+'">'+avatar(ranked[i].name)+'<span class="who">'+esc(ranked[i].name)+'</span><span class="caption">'+ranked[i].score.total+' pts</span><span class="block">'+ranked[i].rank+'</span></div>':'<div></div>').join('')+'</div>':'';
 return '<div class="game-head"><div><p class="eyebrow">Game over</p><h2>'+(solo?'Your neighborhood is complete':'Final results')+'</h2></div></div><div class="game-layout"><section class="panel stack">'
 +(solo?'<div class="final-score"><span class="trophy">'+ic('trophy')+'</span><div><p class="caption">Final score</p><b>'+score(b,plans).total+'</b></div></div>'+boardHTML(b,0,true):podium+'<div class="leader">'+ranked.map(p=>'<div class="rank"><span class="pos">'+p.rank+'</span>'+avatar(p.name)+'<b>'+esc(p.name)+'</b><span class="pts">'+p.score.total+' pts</span></div>').join('')+'</div>')
 +'<div class="row">'+(solo?'<button class="gold" data-do="solo">'+ic('play')+'Play again</button>':'')+'<button class="ghost" data-do="exit">'+ic('house')+'Return home</button></div></section><aside class="sidebar">'+(b?scorePanel(b,plans):'')+'</aside></div>'}

function updateClock(){const el=$('#clock');if(!el||!room)return;const left=room.paused?Math.ceil(room.remaining/1000):room.deadline?Math.max(0,Math.ceil((room.deadline-Date.now()-clockOffset)/1000)):null;el.textContent=room.paused?'Paused':left===null?'—':Math.floor(left/60)+':'+String(left%60).padStart(2,'0');el.classList.toggle('urgent',left!==null&&left<10);if(left===0&&!room.paused&&room.deadline&&$('#app [data-do="submit"]:not(:disabled), #app [data-do="skip"]:not(:disabled), #app .lot.legal'))render()}

function render(){$('#exit').hidden=!(room||solo||code);$('#mode').textContent=solo?'Solo game':room?'Room '+room.code:'Neighborhood strategy';
 app.innerHTML=solo?.phase==='finished'||room?.phase==='finished'?finished():solo||room?.phase==='playing'?game():room?.phase==='lobby'?lobby():code?'<section class="panel stack lobby"><h2>Reconnecting…</h2><p class="caption">Getting your room back.</p><p id="error" class="error">'+esc(error)+'</p><button data-do="exit" class="ghost">'+ic('house')+'Return home</button></section>':home();
 updateClock();if(room?.phase==='lobby')drawQR()}

/* ---------- Events ---------- */
const actions={host,join,solo:startSolo,share,start:()=>act('start'),pause:()=>act('pause'),resume:()=>act('resume'),next:advance,screen:()=>{hostScreen=!hostScreen;render()},submit:()=>submit(),skip:()=>submit(false,true),continue:continueAbility,back:undo,pass:()=>submit(true),undo,exit:leave};
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.do)actions[b.dataset.do]?.();else if(b.dataset.offer!==undefined)selectOffer(+b.dataset.offer);else if(b.dataset.number!==undefined)chooseNumber(+b.dataset.number);else if(b.dataset.target!==undefined)chooseTarget(b.dataset.target);else if(b.dataset.lot!==undefined)chooseLot(+b.dataset.lot);else if(b.dataset.kick&&confirm('Remove this player?'))act('kick',{id:b.dataset.kick})});
document.addEventListener?.('keydown',e=>{if(e.target?.matches?.('input,select,textarea')||$('#rules')?.open||!inGame()||e.metaKey||e.ctrlKey||e.altKey)return;
 if(['1','2','3'].includes(e.key)){selectOffer(+e.key-1);e.preventDefault()}
 else if(e.key==='Escape'&&(index!==null||ability)){undo();e.preventDefault()}
 else if(e.key==='Enter'&&!e.target?.matches?.('button')){const p=$('#app .actionbar .primary:not(:disabled)');if(p?.click){p.click();e.preventDefault()}}});
$('#help').onclick=()=>$('#rules').showModal();$('#close-help').onclick=()=>$('#rules').close();$('#exit').onclick=leave;
$('#action-rules').innerHTML=Object.entries(ACTIONS).map(([k,a])=>'<div class="rule" style="--project:'+a.color+'"><span class="badge">'+aic(k)+'</span><div><b>'+a.name+'</b><p>'+a.description+'</p></div></div>').join('');
render();if(code&&!solo){if(firebaseConfig){refresh();poll=setInterval(refresh,1800)}else{code=null;save();render()}}setInterval(updateClock,250);
