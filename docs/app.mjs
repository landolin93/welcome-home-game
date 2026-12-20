import {STREETS,ACTIONS,LOTS,POOL_TRACK,BIS_TRACK,REFUSAL_TRACK,ESTATE_TRACK,TEMP_MAX,SOLO_TEMP_MIN,planById,newBoard,legal,legalNumbers,hasMove,placeAddress,actionTargets,estateList,applyMove,checkPlans,score,soloTempBonus,compareRank,newSolo,soloOffers,soloPlay,cardsLeft,cleanName,location as lotLocation} from './engine.mjs';
import {firebaseConfig,region,useEmulators} from './config.js';

const app=document.querySelector('#app'),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const storeKey='alder-avenue-v4';
const clone=x=>JSON.parse(JSON.stringify(x));

/* ---------- Line icons for controls ---------- */
const ICON={
 house:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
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
 cards:'<rect x="3" y="6" width="12" height="16" rx="2"/><path d="M9 2h10a2 2 0 0 1 2 2v14"/>',
 miss:'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
 stamp:'<path d="M5 21h14"/><path d="M6 17h12v-3a2 2 0 0 0-2-2h-2V9a2 2 0 1 0-4 0v3H8a2 2 0 0 0-2 2z"/>'
};
const ic=(name,cls='')=>'<svg class="ic '+cls+'" viewBox="0 0 24 24" aria-hidden="true">'+ICON[name]+'</svg>';

/* ---------- Illustrations (original, full colour; gradients live in index.html) ---------- */
const ART={
 pool:'<rect x="4" y="11" width="40" height="28" rx="12" fill="#f6f1e6" stroke="#d6c8ad"/><rect x="7.5" y="14.5" width="33" height="21" rx="9" fill="url(#g-water)"/><path d="M12 22q3-2.5 6 0t6 0 6 0 6 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><path d="M14 29q3-2 6 0t6 0 6 0" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".5"/><path d="M33 6v14M38 6v14M33 10h5M33 15h5" stroke="#c9d2d6" stroke-width="2" stroke-linecap="round"/>',
 park:'<rect x="21" y="27" width="6" height="15" rx="2" fill="#8a5a32"/><circle cx="14" cy="25" r="9" fill="url(#g-canopy)"/><circle cx="34" cy="25" r="9" fill="url(#g-canopy)"/><circle cx="24" cy="17" r="13" fill="url(#g-canopy)"/><circle cx="19" cy="12" r="4" fill="#fff" opacity=".25"/><ellipse cx="24" cy="43" rx="14" ry="2.5" fill="#000" opacity=".15"/>',
 fence:'<rect x="3" y="19" width="42" height="5" rx="1.5" fill="#b97a45"/><rect x="3" y="31" width="42" height="5" rx="1.5" fill="#b97a45"/>'+[9,19,29,39].map(x=>'<path d="M'+(x-4)+' 42V14l4-5 4 5v28z" fill="url(#g-wood)" stroke="#7a4a26" stroke-width=".8"/>').join(''),
 value:'<path d="M6 25 20 12l14 13z" fill="url(#g-purple)"/><rect x="10" y="25" width="20" height="16" rx="1.5" fill="#fff" stroke="#d8ccf0"/><rect x="17.5" y="31" width="5" height="10" rx="1" fill="#8a55c9"/><circle cx="36" cy="16" r="9" fill="#ffd36b" stroke="#e0a32a" stroke-width="1.5"/><path d="M36 21v-9M32 15.5l4-4 4 4" fill="none" stroke="#8a5a10" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
 temp:'<path d="M9 31a15 15 0 0 1 30 0z" fill="url(#g-hat)"/><rect x="5" y="30" width="38" height="6" rx="3" fill="#d96a12"/><rect x="21.5" y="16" width="5" height="15" rx="2" fill="#fff" opacity=".45"/><circle cx="38" cy="12" r="8.5" fill="#fff" stroke="#f0c49a"/><text x="38" y="15.3" text-anchor="middle" font-size="9" font-weight="800" fill="#d96a12" font-family="system-ui,sans-serif">±2</text>',
 bis:'<path d="M3 26 13 17l10 9z" fill="url(#g-roof0)"/><rect x="6" y="26" width="14" height="14" fill="url(#g-wall)" stroke="#d9c9ad"/><path d="M25 26l10-9 10 9z" fill="url(#g-pink)"/><rect x="28" y="26" width="14" height="14" fill="url(#g-wall)" stroke="#d9c9ad"/><text x="13" y="37" text-anchor="middle" font-size="9" font-weight="800" fill="#23352e" font-family="Georgia,serif">7</text><text x="35" y="37" text-anchor="middle" font-size="9" font-weight="800" fill="#23352e" font-family="Georgia,serif">7</text><rect x="25" y="4" width="20" height="10" rx="5" fill="#d2416b"/><text x="35" y="11.6" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">bis</text>'
};
const art=(a,cls='')=>'<svg class="art '+cls+'" viewBox="0 0 48 48" aria-hidden="true">'+(ART[a]||'')+'</svg>';
const TREE='<rect x="10.5" y="16" width="3" height="10" rx="1" fill="#8a5a32"/><circle cx="7" cy="14" r="5" fill="url(#g-canopy)"/><circle cx="17" cy="14" r="5" fill="url(#g-canopy)"/><circle cx="12" cy="10" r="8" fill="url(#g-canopy)"/><circle cx="9.5" cy="7" r="2.4" fill="#fff" opacity=".3"/>';
const tree=(cls='')=>'<svg class="tree-art '+cls+'" viewBox="0 0 24 28" aria-hidden="true">'+TREE+'</svg>';
const DOOR=['#8f2e1f','#1f5536','#1d4a72','#9a6510'];
// In-ground pool seen from above: tiled deck, coping, then water (built) or an empty tiled basin (planned).
function poolSVG(built,next){const basin='<rect x="7" y="7" width="26" height="12.5" rx="1.8"';
 return '<g><rect x="2.5" y="2.5" width="35" height="21.5" rx="3" fill="url(#g-deck)" stroke="#cdb98f" stroke-width=".5"/><rect x="5.3" y="5.3" width="29.4" height="15.9" rx="2.6" fill="#fbf8f0" stroke="#c9b48a" stroke-width=".5"/>'
 +(built?basin+' fill="url(#g-pool)"/><rect x="7" y="7" width="26" height="2.4" rx="1.2" fill="#063f70" opacity=".28"/><path d="M8.5 11.4c2 1.4 4-1 6 .4s4 1.5 6-.2 4-1.4 6 .3 2.5 1 4.5-.2" fill="none" stroke="#fff" stroke-width=".75" opacity=".7" stroke-linecap="round"/><path d="M9 16c2-1.2 3.6 1 5.6 0s4-1.4 6 0 3.6.8 5.4-.3" fill="none" stroke="#fff" stroke-width=".6" opacity=".45" stroke-linecap="round"/><path d="M14 9.6l.6.6M22.5 14.2l.6.6M28 10.3l.5.5" stroke="#fff" stroke-width=".7" stroke-linecap="round"/><circle cx="25.6" cy="15.6" r="2.2" fill="none" stroke="#ff5a5a" stroke-width="1.3"/><circle cx="25.6" cy="15.6" r="2.2" fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="1.15 1.15"/>'
 :basin+' fill="url(#g-empty)"/>'+basin+' fill="url(#g-tiles)" opacity=".9"/>'+basin+' fill="none" stroke="#2f9bd6" stroke-width=".8" stroke-dasharray="1.6 1.1"/><path d="M8 15.4h6.5" stroke="#2f9bd6" stroke-width=".45" opacity=".6"/>'+(next?basin+' fill="url(#g-pool)" class="fill-in"/>':''))
 +'<path d="M10.4 3.8v6.6M13 3.8v6.6M10.4 6.8h2.6M10.4 9h2.6" stroke="#aab6bc" stroke-width=".8" stroke-linecap="round"/><rect x="31.3" y="11.6" width="5.2" height="2.3" rx=".7" fill="#fff" stroke="#b9a57c" stroke-width=".4"/></g>'}
function decor(k){const v=k%4;if(v===0)return '<circle cx="9" cy="10" r="4.5" fill="url(#g-canopy)"/><circle cx="31" cy="12" r="3.5" fill="url(#g-canopy)"/>';if(v===1)return '<rect x="6" y="8" width="28" height="7" rx="3.5" fill="#6a4a2c" opacity=".35"/>'+[10,15,20,25,30].map((x,i)=>'<circle cx="'+x+'" cy="11.5" r="1.8" fill="'+['#ff8fb0','#ffd36b','#fff','#c79cff','#ff9b7a'][i]+'"/>').join('');if(v===2)return '<circle cx="28" cy="11" r="6.5" fill="url(#g-canopy)"/><circle cx="26" cy="8.5" r="2" fill="#fff" opacity=".25"/>';return '<path d="M5 16h30" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>'}
function houseSVG(street,v,gold){const roof=gold?'gold':street,door=gold?DOOR[3]:DOOR[street];
 return '<ellipse cx="20" cy="59.6" rx="17" ry="2.6" fill="#000" opacity=".2"/><rect x="26.5" y="26" width="4" height="9" fill="url(#g-roof'+roof+')"/><rect x="26" y="25" width="5" height="1.6" rx=".5" fill="#5a4a3a"/><rect x="7" y="38" width="26" height="21" rx="1" fill="url(#g-wall)"/><rect x="27" y="38" width="6" height="21" fill="#000" opacity=".06"/><path d="M3 40.5 20 25l17 15.5z" fill="url(#g-roof'+roof+')"/><path d="M20 25l17 15.5H20z" fill="#000" opacity=".13"/><path d="M3 40.5h34" stroke="#000" stroke-opacity=".22" stroke-width="1"/><circle cx="20" cy="34" r="2.4" fill="url(#g-glow)" stroke="#fff" stroke-width=".7"/>'
 +'<rect x="8.5" y="41.2" width="23" height="11" rx="2.6" fill="#fffdf7" stroke="'+(gold?'#df9a1f':'#d5c3a2')+'" stroke-width=".7"'+(gold?' stroke-dasharray="1.6 1"':'')+'/>'
 +'<rect x="17.5" y="53.2" width="5" height="5.8" rx="1" fill="'+door+'"/><circle cx="21.4" cy="56.4" r=".45" fill="#ffd36b"/>'
 +(v.bis?'<g><circle cx="8" cy="30.5" r="5.4" fill="#d2416b" stroke="#fff" stroke-width="1"/><text x="8" y="32.4" text-anchor="middle" font-size="4.8" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">bis</text></g>':'')}
function lotSVG(street,k,v,pool,sel,poolNext){return '<svg class="lot-art" viewBox="0 0 40 64" aria-hidden="true"><rect x=".5" y=".5" width="39" height="63" rx="6" fill="url(#g-grass)"/><rect x=".5" y=".5" width="39" height="63" rx="6" fill="url(#g-mow)" opacity=".07"/>'
 +(pool?poolSVG(pool==='built',poolNext):decor(k))+(v?houseSVG(street,v,sel):'<rect x="7" y="38" width="26" height="21" rx="2" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".75" stroke-dasharray="2.4 2"/>')+'</svg>'}

/* ---------- Copy ---------- */
const HINT={
 pool:'Number a house with a planned pool (dashed outline) to build that pool.',
 park:'Builds a park on whichever street you number a house.',
 fence:'After numbering, add a fence anywhere to split a street into estates.',
 value:'After numbering, raise what completed estates of one size are worth.',
 temp:'Change the number by up to 2 before you place it. Most temps at the end scores 7 / 4 / 1.',
 bis:'After numbering, copy a number into the empty house right beside it. Costs points at the end.'
};
const PROMPT={pool:'Fill the pool on the house you just numbered.',park:'Plant the next tree on this street.',fence:'Tap a fence slot under any street.',value:'Pick an estate size to raise its value.',temp:'Hire the temp to keep your changed number.',bis:'Tap a highlighted house to copy its neighbor’s number.'};
const NO_TARGET={pool:'This house has no planned pool, so no pool gets built. Confirm to keep your number.',park:'This street’s parks are all built. Confirm to keep your number.',fence:'There’s nowhere left for a fence. Confirm to keep your number.',value:'Every estate value is maxed out. Confirm to keep your number.',temp:'Your temp track is full. Confirm to keep your number.',bis:'No empty house sits next to a number you could copy. Confirm to keep your number.'};

/* ---------- State ---------- */
let room=null,solo=null,code=null,project=0,numCard=0,effCard=1,n=null,index=null,ability=false,target=null,error='',busy=false,polling=false,epoch=0,hostScreen=false,clockOffset=0,poll=null,call=null,qrLoaded=null,toastTimer=null;
let local={};try{local=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
solo=local.solo?.v===4?local.solo:null;code=local.code||null;
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify({solo,code}))}catch{}};
const reset=()=>{project=0;numCard=0;effCard=1;n=null;index=null;ability=false;target=null};
function fail(e){error=e?.message||String(e);const node=$('#error');if(node)node.textContent=error;else render()}
function toast(msg){const t=$('#toast');if(!t)return;t.innerHTML=ic('check')+'<span>'+esc(msg)+'</span>';t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},2800)}

/* ---------- Multiplayer plumbing ---------- */
async function initialize(){if(call)return;if(!firebaseConfig)throw Error('Multiplayer is not configured. You can play solo now.');const root='https://www.gstatic.com/firebasejs/11.10.0/';const [a,b,c]=await Promise.all([import(root+'firebase-app.js'),import(root+'firebase-auth.js'),import(root+'firebase-functions.js')]);const client=a.initializeApp(firebaseConfig),auth=b.getAuth(client),fn=c.getFunctions(client,region);if(useEmulators){b.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});c.connectFunctionsEmulator(fn,'127.0.0.1',5001)}await auth.authStateReady();if(!auth.currentUser)await b.signInAnonymously(auth);call=c.httpsCallable(fn,'game')}
async function api(op,d={}){await initialize();const res=await call({op,code,...d});return res.data}
function setRoom(r){if(room?.round!==r.round)reset();room=r;code=r.code;clockOffset=r.serverNow-Date.now();save()}
async function act(op,data={}){if(busy)return false;busy=true;epoch++;error='';try{const r=await api(op,data);setRoom(r);solo=null;save();render();if(!poll)poll=setInterval(refresh,1800);return true}catch(e){fail(e);return false}finally{busy=false}}
async function refresh(){if(busy||polling||!code)return;polling=true;const tick=epoch;try{const r=await api('state');if(busy||tick!==epoch)return;const before=room?JSON.stringify({...room,serverNow:0}):'';const prevRound=room?.round;setRoom(r);if(JSON.stringify({...r,serverNow:0})!==before){render();if(prevRound!==undefined&&r.round!==prevRound&&r.phase==='playing')toast('Turn '+(r.round+1)+': new cards are up')}const expired=r.deadline>0&&r.deadline<=r.serverNow,all=r.players.length&&r.players.every(p=>p.ready);if(r.phase==='playing'&&!r.paused&&r.auto&&(expired||all)){try{const next=await api('next',{round:r.round});if(!busy&&tick===epoch){setRoom(next);render()}}catch{}}}catch(e){if(!busy&&tick===epoch)fail(e)}finally{polling=false}}
function leave(){if(!confirm('Leave this game on this device?'))return;epoch++;clearInterval(poll);poll=null;room=null;solo=null;code=null;hostScreen=false;error='';save();reset();render()}
function startSolo(){epoch++;solo=newSolo();room=null;code=null;clearInterval(poll);poll=null;error='';save();reset();render()}
function host(){const name=cleanName($('#name').value);act('create',{name,limit:Number($('#capacity').value),seconds:Number($('#seconds').value),hostPlays:$('#hostplays').checked,auto:$('#auto').checked})}
function join(){const c=$('#joincode').value.trim().toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(c)){fail('Enter the six-character room code.');return}act('join',{code:c,name:cleanName($('#name').value)})}

/* ---------- Turn flow ---------- */
function offers(){return solo?soloOffers(solo):room?.offers}
function choice(){return solo?soloOffers(solo).findIndex(o=>o.num===numCard&&o.eff===effCard):project}
function currentBoard(){return solo?solo.board:room?.me?.board}
function planIds(){return solo?solo.plans:room.plans}
function approvedList(){return solo?[solo.approved,solo.approved,solo.approved]:room.approved}
function isLocked(){return !!(room&&(room.me?.ready||room.paused||(room.deadline&&Date.now()+clockOffset>=room.deadline)))}
function inGame(){return !!(solo?.phase==='playing'||(room?.phase==='playing'&&room.me&&!hostScreen))}
const clearPlacement=()=>{n=null;index=null;ability=false;target=null;error=''};
function selectOffer(i){if(isLocked()||!offers()?.[i])return;project=i;clearPlacement();render()}
function pickNum(i){if(!solo?.draw[i])return;if(i===effCard)effCard=numCard;numCard=i;clearPlacement();render()}
function pickEff(i){if(!solo?.draw[i])return;if(i===numCard)numCard=effCard;effCard=i;clearPlacement();render()}
function chooseNumber(v){n=v;index=null;ability=false;target=null;render()}
// Tapping a house writes the number and goes straight to the effect step.
function chooseLot(i){index=i;error='';continueAbility()}
function chooseTarget(t){target=t;render()}
function continueAbility(){if(index===null)return render();ability=true;target=null;try{const o=offers(),c=choice(),m={choice:c,n:n??o[c].n,index},b=placeAddress(currentBoard(),o,m),t=actionTargets(b,o[c],m);if(t.length===1&&o[c].a!=='bis')target=t[0].id}catch(e){ability=false;index=null;error=e.message}render()}
function undo(){clearPlacement();render()}
async function submit(pass=false,skip=false){const o=offers(),c=choice(),b=currentBoard(),m=pass?{pass:true}:{choice:c,n:n??o[c].n,index,target:skip?null:target};
 if(solo){try{const before=liveScore(b).total,plansBefore=b.plans.map(x=>x!=null);soloPlay(solo,m);const nb=solo.board,gained=liveScore(nb).total-before,newPlans=nb.plans.map((x,k)=>x!=null&&!plansBefore[k]?k:-1).filter(k=>k>=0);reset();save();render();
  toast(newPlans.length?'City plan n°'+(newPlans[0]+1)+' complete! +'+nb.plans[newPlans[0]]:(pass?'Building permit refused':'House built')+' · '+(gained>=0?'+':'−')+Math.abs(gained)+' pts')}catch(e){fail(e)}}
 else if(await act('submit',{round:room.round,move:m}))toast('Turn confirmed. Waiting for the others.')}
function advance(){const all=room.players.every(p=>p.ready),expired=room.deadline&&Date.now()+clockOffset>=room.deadline;if(!all&&!expired&&!confirm('Advance now? Anyone who hasn’t confirmed takes a building permit refusal.'))return;act('next',{round:room.round,force:!all&&!expired})}
function invite(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',room.code);return u.href}
async function share(){try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'Alder & Avenue',text:'Join my game — room '+room.code,url:invite()});return}await navigator.clipboard.writeText(invite());toast('Invite link copied')}catch(e){if(e?.name!=='AbortError')fail(invite())}}
async function drawQR(){const el=$('#qr');if(!el||!room)return;try{if(!qrLoaded)qrLoaded=import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');const q=await qrLoaded;if(!el.isConnected)return;el.replaceChildren();const canvas=document.createElement('canvas');el.append(canvas);await q.toCanvas(canvas,invite(),{width:170,margin:1,color:{dark:'#173a2e',light:'#ffffff'}})}catch{el.textContent='QR code unavailable. Share the room code instead.'}}

/* ---------- Helpers ---------- */
const hue=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,17);
const initials=s=>String(s).trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?';
const avatar=name=>'<span class="avatar" style="--h:'+hue(name)+'">'+esc(initials(name))+'</span>';
// Live score: solo includes the temp bonus; in multiplayer it's decided by ranking at the end.
const liveScore=b=>score(b,{tempBonus:solo?soloTempBonus(b):0});
const withPlans=b=>{const c=clone(b);checkPlans(c,planIds(),approvedList());return c};
function heroArt(){const lots=[[0,{n:3},null],[0,{n:5},'built'],[0,{n:5,bis:true},null],[1,{n:8},null],[1,{n:9},'built'],[2,{n:12},null],[2,null,'planned']];
 return '<div class="hero-art"><div class="hero-sky"><span class="sun"></span><span class="cloud c1"></span><span class="cloud c2"></span></div><div class="hero-street">'+lots.map(([s,v,p],i)=>'<div class="hero-lot'+(i===2?' fenced':'')+'">'+lotSVG(s,i,v,p,false)+(v?'<span class="num">'+v.n+'</span>':'')+'</div>').join('')+'</div><div class="road"></div></div>'}

/* ---------- Screens ---------- */
function home(){const q=new URLSearchParams(location.search).get('room')||'',online=!!firebaseConfig;
 return '<div class="home"><section class="hero"><p class="eyebrow">A flip-and-write city builder</p><h1>Build the best block in town.</h1><p class="lede">Everyone plays the same cards at the same time. Number your houses, dig pools, plant parks and finish the city’s plans before your rivals do.</p>'+heroArt()+'<div class="hero-facts"><span class="pill">'+ic('clock')+' About 25 minutes</span><span class="pill">'+ic('users')+' 1–40 players</span><span class="pill">'+ic('cards')+' 81 construction cards</span></div></section>'
 +'<section class="panel stack"><h2>Let’s play</h2><div><label for="name">Your name</label><input id="name" maxlength="24" placeholder="e.g. Sam" autocomplete="nickname"></div>'
 +'<div class="choice"><div class="choice-head"><span class="badge">'+ic('house')+'</span><div><b>Solo game</b><p>Draw three cards a turn and chase your best score. Saves on this device.</p></div></div><button class="gold big wide" data-do="solo">'+ic('play')+'Start solo game</button></div>'
 +'<div class="choice"><div class="choice-head"><span class="badge">'+ic('link')+'</span><div><b>Join a room</b><p>Enter the code shown on the host’s screen.</p></div></div><div class="row"><input style="flex:1;min-width:0;text-transform:uppercase;letter-spacing:.2em;font-weight:700" maxlength="6" id="joincode" placeholder="ROOM CODE" value="'+esc(q)+'" autocapitalize="characters"><button data-do="join" '+(online?'':'disabled')+'>Join</button></div></div>'
 +'<details class="choice"><summary class="choice-head"><span class="badge">'+ic('users')+'</span><div><b>Host a room</b><p>Run game night for up to 40 phones.</p></div>'+ic('chev','chev')+'</summary><div class="stack"><div class="grid2"><div><label for="capacity">Players</label><select id="capacity"><option>10</option><option selected>20</option><option>30</option><option>40</option></select></div><div><label for="seconds">Turn timer</label><select id="seconds"><option value="0">No timer</option><option value="30">30 sec</option><option value="45" selected>45 sec</option><option value="60">60 sec</option><option value="90">90 sec</option><option value="120">2 min</option></select></div></div><label class="checkline"><input type="checkbox" id="hostplays" checked>I’m playing too</label><label class="checkline"><input type="checkbox" id="auto" checked>Start the next turn when everyone is ready</label><button class="wide" data-do="host" '+(online?'':'disabled')+'>'+ic('users')+'Create room</button></div></details>'
 +(online?'':'<div class="setup">Online rooms aren’t set up yet, so only solo games work. The README explains how to connect Firebase.</div>')
 +'<p id="error" class="error">'+esc(error)+'</p></section></div>'}

function lobby(){return '<section class="panel stack lobby"><div class="spread"><div><p class="eyebrow">Lobby</p><h2>Waiting for players</h2></div><span class="pill">'+ic('users')+room.players.length+'/'+room.limit+'</span></div>'
 +'<div class="spread"><div class="stack"><p class="caption">Room code</p><div class="code-tiles" aria-label="Room code '+esc(room.code)+'">'+[...room.code].map(c=>'<span>'+esc(c)+'</span>').join('')+'</div><div class="row"><button class="soft" data-do="share">'+ic('link')+'Share invite</button></div><p class="caption">'+(room.seconds?room.seconds+' seconds per turn':'No turn timer')+' · '+(room.auto?'turns advance automatically':'host advances turns')+'</p></div><div class="qr" id="qr">Loading QR code…</div></div>'
 +plansStrip()+'<div class="players">'+(room.players.length?room.players.map(p=>'<div class="person">'+avatar(p.name)+'<span class="name">'+esc(p.name)+(p.isHost?' <span class="caption">(host)</span>':'')+'</span>'+(room.host&&!p.isHost?'<button class="ghost" data-kick="'+esc(p.id)+'" aria-label="Remove '+esc(p.name)+'">'+ic('x')+'</button>':'')+'</div>').join(''):'<p class="caption">No one has joined yet. Share the code or QR.</p>')+'</div>'
 +'<p id="error" class="error">'+esc(error)+'</p>'+(room.host?'<button class="big" data-do="start" '+(!room.players.length?'disabled':'')+'>'+ic('play')+'Start game</button>':'<p class="notice">'+ic('clock')+'You’re in! The host will start the game soon.</p>')+'</section>'}

// Multiplayer: each stack shows a number with the effect flipped beside it.
function card(o,i,active,disabled){const a=ACTIONS[o.a];return '<button class="card '+(active?'active':'')+'" data-offer="'+i+'" style="--fx:'+a.color+'" aria-pressed="'+active+'" aria-label="Combination '+(i+1)+': house '+o.n+' with '+a.name+'" '+(disabled?'disabled':'')+'><span class="card-num"><b>'+o.n+'</b></span><span class="card-fx"><span class="medal">'+art(o.a)+'</span><span class="fx-name">'+a.name+'</span></span><span class="key">'+(i+1)+'</span></button>'}
function cards(o,disabled=false){return '<div class="cards" role="group" aria-label="This turn’s combinations">'+o.map((x,i)=>card(x,i,i===project,disabled)).join('')+'</div>'}
// Solo: three drawn cards; pick one for its number and a different one for its effect.
function soloCards(disabled){return '<div class="cards solo-cards" role="group" aria-label="Your three cards">'+solo.draw.map((c,i)=>{const a=ACTIONS[c.a],isN=i===numCard,isE=i===effCard;return '<div class="card solo '+(isN?'use-num':'')+' '+(isE?'use-fx':'')+'" style="--fx:'+a.color+'"><button class="card-num" data-num="'+i+'" aria-pressed="'+isN+'" aria-label="Use number '+c.n+'" '+(disabled?'disabled':'')+'><b>'+c.n+'</b><span class="use">'+(isN?'Number ✓':'Use number')+'</span></button><button class="card-fx" data-eff="'+i+'" aria-pressed="'+isE+'" aria-label="Use effect '+a.name+'" '+(disabled?'disabled':'')+'><span class="medal">'+art(c.a)+'</span><span class="fx-name">'+a.name+'</span><span class="use">'+(isE?'Effect ✓':'Use effect')+'</span></button></div>'}).join('')+'</div>'}

function planCard(id,k,mine,approved){const p=planById(id);if(!p)return '';const done=mine!=null;
 const houses=p.sizes.map(s=>'<span class="est" title="'+s+'-house estate">'+'<i></i>'.repeat(s)+'<b>'+s+'</b></span>').join('');
 const status=done?'<span class="plan-status done">'+ic('check')+'Done · +'+mine+'</span>':approved?'<span class="plan-status taken">'+ic('stamp')+'Approved · now '+p.lo+'</span>':'<span class="plan-status open">First to finish: '+p.hi+'</span>';
 return '<div class="plan '+(done?'done':'')+' '+(approved&&!done?'approved':'')+'"><div class="plan-top"><span class="tier">n°'+(k+1)+'</span><span class="pts"><b>'+p.hi+'</b><small>'+p.lo+'</small></span></div><div class="estates">'+houses+'</div><p class="plan-name">'+p.name+' estates</p>'+status+'</div>'}
function plansStrip(b=null){const ids=room?.plans||solo?.plans||[],ap=room?room.approved:[solo?.approved,solo?.approved,solo?.approved];return '<div class="plans">'+ids.map((id,k)=>planCard(id,k,b?b.plans[k]:null,ap[k])).join('')+'</div>'}

function trackCells(track,marks,cls){return '<div class="track '+cls+'">'+track.slice(1).map((v,i)=>'<span class="cell '+(i<marks?'on':'')+'">'+v+'</span>').join('')+'</div>'}
function sheet(b){const s=liveScore(b),pc=Object.keys(b.pools).length;
 return '<section class="panel side-card sheet"><div class="spread"><h3>'+ic('flag')+'Your score sheet</h3><span class="total-chip">'+s.total+'</span></div>'
 +'<div class="sheet-row"><div class="sheet-label">'+art('pool','mini')+'<span>Pools</span><b>'+s.pools+'</b></div>'+trackCells(POOL_TRACK,pc,'blue')+'</div>'
 +'<div class="sheet-row"><div class="sheet-label">'+art('temp','mini')+'<span>Temps</span><b>'+(solo?s.temps:b.temps+' hired')+'</b></div><div class="track orange">'+Array.from({length:TEMP_MAX},(_,i)=>'<span class="cell dia '+(i<b.temps?'on':'')+'"></span>').join('')+'</div><p class="caption">'+(solo?'7 points with '+SOLO_TEMP_MIN+' or more temps'+(b.temps>=SOLO_TEMP_MIN?' ✓':''):'Most temps 7 · next 4 · next 1, scored at the end')+'</p></div>'
 +'<div class="sheet-row"><div class="sheet-label">'+art('value','mini')+'<span>Estates</span><b>'+s.estate+'</b></div><div class="estate-cols">'+ESTATE_TRACK.map((col,i)=>'<div class="col"><span class="size">'+(i+1)+'<small>house'+(i?'s':'')+'</small></span>'+col.map((v,j)=>'<span class="cell '+(j<b.values[i]?'struck':j===b.values[i]?'now':'')+'">'+v+'</span>').join('')+'<span class="count" title="Completed '+(i+1)+'-house estates">×'+s.estateCounts[i]+'</span></div>').join('')+'</div></div>'
 +'<div class="sheet-row"><div class="sheet-label">'+art('park','mini')+'<span>Parks</span><b>'+s.parks+'</b></div><p class="caption">Trees beside each street on the board.</p></div>'
 +'<div class="sheet-row neg"><div class="sheet-label">'+art('bis','mini')+'<span>Bis</span><b>−'+s.bis+'</b></div>'+trackCells(BIS_TRACK,b.bis,'pink')+'</div>'
 +'<div class="sheet-row neg"><div class="sheet-label"><span class="refuse-ic">'+ic('miss')+'</span><span>Permit refusals</span><b>−'+s.refusals+'</b></div>'+trackCells(REFUSAL_TRACK,b.misses,'red')+'</div>'
 +'<div class="score-total"><span>Plans '+s.plans+' · parks '+s.parks+' · pools '+s.pools+(solo?' · temps '+s.temps:'')+' · estates '+s.estate+' · minus '+s.penalty+'</span><b>'+s.total+'</b></div></section>'}

function hostPanel(){if(!room)return '';const count=room.players.filter(p=>p.ready).length,total=room.players.length||1;
 return '<section class="panel side-card stack"><div class="spread"><h3 style="margin:0">'+ic('users')+'Room '+esc(room.code)+'</h3><span class="pill">'+count+'/'+room.players.length+' ready</span></div><div class="ready-bar"><i style="width:'+Math.round(count/total*100)+'%"></i></div><div class="players">'+room.players.map(p=>'<div class="person '+(p.ready?'ready':'')+'">'+avatar(p.name)+'<span class="name">'+esc(p.name)+'</span>'+(p.ready?ic('check'):'')+'</div>').join('')+'</div>'
 +(room.host?'<div class="row"><button class="soft" data-do="'+(room.paused?'resume':'pause')+'">'+ic(room.paused?'play':'pause')+(room.paused?'Resume':'Pause')+'</button><button style="flex:1" data-do="next" '+(room.paused?'disabled':'')+'>'+ic('next')+(count===room.players.length?'Next turn':'Advance now')+'</button></div>'+(room.me?'<button class="ghost" data-do="screen">'+ic(hostScreen?'house':'tv')+(hostScreen?'Back to my sheet':'Show TV display')+'</button>':''):'')+'</section>'}

function boardHTML(b,num,locked,targets=[],action='',placedStreet=-1){let start=0;const estates=estateList(b);
 return '<div class="board">'+STREETS.map((s,r)=>{const base=start;start+=s.size;const built=Array.from({length:s.size},(_,i)=>b.lots[base+i]).filter(Boolean).length,parkNext=action==='park'&&r===placedStreet&&target!==null;
  const parks='<span class="park-track" aria-label="Parks '+b.parks[r]+' of '+(s.parks.length-1)+', '+s.parks[b.parks[r]]+' points">'+s.parks.slice(1).map((v,i)=>'<span class="park-slot '+(b.parks[r]>i?'on':'')+(parkNext&&b.parks[r]-1===i?' next':'')+'">'+tree()+'<small>'+v+'</small></span>').join('')+'</span>';
  return '<div class="street" style="--count:'+s.size+'"><div class="street-head"><span class="street-name s'+r+'">'+s.name+'</span><span class="count">'+built+'/'+s.size+'</span>'+parks+'</div>'
  +'<div class="lots">'+Array.from({length:s.size},(_,i)=>{const k=base+i,v=b.lots[k],can=!locked&&legal(b,k,num),sel=index===k,pool=s.pools.includes(i)?(b.pools[k]?'built':'planned'):null,e=estates.find(e=>e.start<=k&&e.end>=k);
   const bisTarget=action==='bis'?targets.find(t=>t.id.split(':')[0]===String(k)):null,bisChosen=bisTarget&&target===bisTarget.id,complete=e?.complete&&e.size<=6&&v,used=b.used?.[k];
   const cls=['lot',v?'filled':can?'legal':'',sel?'selected':'',complete?'estate-complete':'',used?'used':'',bisTarget?'ability-lot':'',bisChosen?'chosen':''].filter(Boolean).join(' ');
   const label=s.name+' house '+(i+1)+(v?', number '+v.n+(v.bis?' bis':''):', empty')+(pool?', '+(pool==='built'?'pool built':'planned pool'):'')+(can?', tap to build '+num:'');
   const shownLot=bisChosen?{n:b.lots[+bisTarget.id.split(':')[1]].n,bis:true}:v;
   return '<div class="lot-wrap '+(b.boundaries[k]?'boundary':'')+'"><button class="'+cls+'" '+(bisTarget?'data-target="'+bisTarget.id+'"':'data-lot="'+k+'"')+' aria-label="'+label+'" '+(!can&&!bisTarget?'disabled':'')+'>'+lotSVG(r,k,shownLot,pool,sel||bisChosen,sel&&action==='pool'&&target!==null)+(shownLot?'<span class="num">'+shownLot.n+'</span>':'')+(can?'<span class="plus">'+num+'</span>':'')+(bisTarget&&!bisChosen?'<span class="plus bis">bis</span>':'')+'</button></div>'}).join('')+'</div>'
  +(action==='fence'?'<div class="fence-track">'+Array.from({length:s.size},(_,i)=>{if(i===s.size-1)return '<div></div>';const k=base+i,ok=targets.some(t=>t.id===String(k));return '<div><button class="fence-target '+(target===String(k)?'chosen':'')+'" data-target="'+k+'" '+(!ok?'disabled':'')+' aria-label="Fence between houses '+(i+1)+' and '+(i+2)+' on '+s.name+'">'+art('fence')+'</button></div>'}).join('')+'</div>':'')
  +'<div class="road"></div></div>'}).join('')+'</div>'}

function abilityPanel(c,targets,num){const a=c.a,chosen=targets.find(t=>t.id===target);let body='';
 if(!targets.length)body='<p class="notice warn">'+NO_TARGET[a]+'</p>';
 else if(a==='value'){const b=currentBoard();body='<div class="chips">'+targets.map(t=>{const i=+t.id;return '<button class="chip '+(t.id===target?'on':'')+'" data-target="'+t.id+'">'+(i+1)+'-house<small>'+ESTATE_TRACK[i][b.values[i]]+' → '+ESTATE_TRACK[i][b.values[i]+1]+'</small></button>'}).join('')+'</div>'}
 else if(a==='fence'||a==='bis')body='<p class="chosen-line">'+(chosen?ic('check')+' '+esc(chosen.label):'Nothing chosen yet.')+'</p>';
 else body='<div class="chips">'+targets.map(t=>'<button class="chip '+(t.id===target?'on':'')+'" data-target="'+esc(t.id)+'">'+ic('check')+esc(t.label)+'</button>').join('')+'</div>';
 return '<div class="ability" style="--fx:'+ACTIONS[a].color+'"><span class="medal">'+art(a)+'</span><div class="ability-body"><h3>'+ACTIONS[a].name+'</h3><p>'+(targets.length?PROMPT[a]:'House '+num+' is numbered.')+'</p>'+body+'</div></div>'}

function hostDisplay(o,round){return '<section class="panel host-display stack"><div class="spread"><div><p class="eyebrow">Room '+esc(room.code)+'</p><h2>Turn '+(round+1)+'</h2></div><div class="big-clock clock" id="clock"></div></div>'+cards(o,true)+plansStrip()+hostPanel()+'<p id="error" class="error">'+esc(error)+'</p></section>'}

function game(){const b=currentBoard(),o=offers(),round=solo?solo.round:room.round,locked=isLocked();
 if(room&&(!b||hostScreen))return hostDisplay(o,round);
 const ci=Math.max(0,choice()),c=o[ci],num=n??c.n,m={choice:ci,n:num,index};let preview=b,targets=[],canSkip=true;
 if(ability&&!locked&&index!==null){try{preview=placeAddress(b,o,m);targets=actionTargets(preview,c,m);canSkip=!(c.a==='temp'&&num!==c.n)}catch{ability=false;target=null;index=null;preview=b}}
 let shown=preview;if(ability&&target!==null&&targets.some(t=>t.id===target)){try{shown=applyMove(b,o,{...m,target})}catch{}}
 if(ability)shown=withPlans(shown);
 const base=liveScore(b).total,sc=liveScore(shown),delta=sc.total-base,noMove=!locked&&!ability&&!hasMove(b,o),valid=target!==null&&targets.some(t=>t.id===target);
 const placedStreet=index!==null?lotLocation(index)?.r??-1:-1;
 const st=(k,t,state)=>'<div class="step '+state+'"><span class="n">'+(state==='done'?'✓':k)+'</span><span class="t">'+t+'</span></div>';
 const steps='<div class="steps">'+st(1,solo?'Pick 2 cards':'Pick a combo','done')+st(2,'Number a house',locked||ability?'done':'on')+st(3,'Use the effect',locked?'done':ability?'on':'')+'</div>';
 const dl=delta?' · '+(delta>0?'+':'−')+Math.abs(delta):'';
 let bar;
 if(locked)bar='<div class="actionbar"><span class="status">'+ic(room.paused?'pause':room.me.ready?'check':'clock')+(room.paused?'The host paused the game.':room.me.ready?'Turn confirmed. Waiting for the next turn…':'Time’s up. Waiting for the next turn…')+'</span></div>';
 else if(ability)bar='<div class="actionbar"><button class="primary big" data-do="'+(valid?'submit':'skip')+'" '+(!valid&&!canSkip?'disabled':'')+'>'+ic('check')+(valid||!targets.length?'Confirm turn':'Confirm without effect')+dl+'</button>'+(valid?'<button class="soft" data-do="skip" '+(!canSkip?'disabled':'')+'>'+ic('skip')+'Skip effect</button>':'')+'<button class="ghost" data-do="undo">'+ic('undo')+'Undo</button></div>';
 else if(noMove)bar='<div class="actionbar"><button class="primary big danger" data-do="pass">'+ic('miss')+'Take a building permit refusal</button></div>';
 else{const fits=legalNumbers(c,b).some(v=>Array.from({length:LOTS},(_,k)=>k).some(k=>legal(b,k,v)));bar='<div class="actionbar"><button class="primary big" data-do="continue" disabled>'+ic(fits?'plus':'x')+(fits?'Tap a glowing house to build '+num:num+' doesn’t fit anywhere. Try another '+(solo?'card':'combo')+'.')+'</button></div>'}
 const hint=!ability&&!locked?'<p class="hint">'+art(c.a,'mini')+'<span><b>'+num+' + '+ACTIONS[c.a].name+':</b> '+HINT[c.a]+'</span></p>'+(c.a==='temp'?'<div class="offsets"><span class="caption">Build as</span>'+legalNumbers(c,b).map(v=>'<button class="'+(num===v?'':'ghost')+'" data-number="'+v+'" aria-pressed="'+(num===v)+'">'+v+'</button>').join('')+'</div>':''):'';
 const warn=noMove?'<p class="notice warn" style="margin-top:12px">'+ic('miss')+'None of these combinations fits on your streets, so you must take a building permit refusal ('+(b.misses===0?'free':b.misses===1?'−3':'−5 and the game ends')+').</p>':'';
 const sub=solo?'<span class="pill">'+ic('cards')+cardsLeft(solo)+' cards left</span>'+(solo.approved?'<span class="pill warn">'+ic('stamp')+'Solo card drawn: plans score low</span>':''):'';
 return '<div class="game-head"><div><p class="eyebrow">'+(solo?'Solo game':'Room '+esc(room.code))+'</p><div class="row"><h2>Turn '+(round+1)+'</h2>'+sub+'</div></div><div class="head-stats">'+(room?'<div class="stat"><span class="caption">Time</span><b class="clock" id="clock"></b></div>':'')+'<div class="stat"><span class="caption">'+(ability&&delta?'After this turn':'Score')+'</span><b>'+sc.total+'</b>'+(ability&&delta?'<span class="delta">'+(delta>0?'+':'−')+Math.abs(delta)+'</span>':'')+'</div></div></div>'
 +'<div class="game-layout"><section class="panel play">'+steps+(solo?soloCards(locked):cards(o,locked))+hint+warn+(ability&&!locked?abilityPanel(c,targets,num):'')+boardHTML(shown,num,locked||ability,ability?targets:[],ability?c.a:'',placedStreet)+'<p class="error" id="error" style="margin-top:10px">'+esc(error)+'</p>'+bar+'</section>'
 +'<aside class="sidebar">'+hostPanel()+'<section class="panel side-card"><h3>'+ic('flag')+'City plans</h3>'+plansStrip(shown)+'</section>'+sheet(shown)+'</aside></div>'}

function finished(){const b=currentBoard();
 if(solo){const s=liveScore(b);return '<div class="game-head"><div><p class="eyebrow">Game over</p><h2>Your neighborhood is complete</h2></div></div><div class="game-layout"><section class="panel stack"><div class="final-score"><span class="trophy">'+ic('trophy')+'</span><div><p class="caption">Final score</p><b>'+s.total+'</b><p class="caption">'+s.estates+' completed estates · '+solo.round+' turns</p></div></div>'+boardHTML(b,0,true)+'<div class="row"><button class="gold" data-do="solo">'+ic('play')+'Play again</button><button class="ghost" data-do="exit">'+ic('house')+'Return home</button></div></section><aside class="sidebar"><section class="panel side-card"><h3>'+ic('flag')+'City plans</h3>'+plansStrip(b)+'</section>'+sheet(b)+'</aside></div>'}
 const list=[...room.players].sort((a,b)=>compareRank(a.score,b.score));let rank=0;const ranked=list.map((p,i)=>{if(i===0||compareRank(list[i-1].score,p.score)!==0)rank=i+1;return {...p,rank}});
 const podium=ranked.length?'<div class="podium">'+[1,0,2].map(i=>ranked[i]?'<div class="p'+(i+1)+'">'+avatar(ranked[i].name)+'<span class="who">'+esc(ranked[i].name)+'</span><span class="caption">'+ranked[i].score.total+' pts</span><span class="block">'+ranked[i].rank+'</span></div>':'<div></div>').join('')+'</div>':'';
 return '<div class="game-head"><div><p class="eyebrow">Game over</p><h2>Final results</h2></div></div><div class="game-layout"><section class="panel stack">'+podium+'<div class="leader">'+ranked.map(p=>'<div class="rank"><span class="pos">'+p.rank+'</span>'+avatar(p.name)+'<b>'+esc(p.name)+'</b><span class="caption">'+p.score.estates+' estates · temps +'+p.score.temps+'</span><span class="pts">'+p.score.total+' pts</span></div>').join('')+'</div><p class="caption">Ties go to the most completed estates, then the most 1-house estates, 2-house, and so on.</p><div class="row"><button class="ghost" data-do="exit">'+ic('house')+'Return home</button></div></section><aside class="sidebar">'+(b?sheet(b):'')+'</aside></div>'}

function updateClock(){const el=$('#clock');if(!el||!room)return;const left=room.paused?Math.ceil(room.remaining/1000):room.deadline?Math.max(0,Math.ceil((room.deadline-Date.now()-clockOffset)/1000)):null;el.textContent=room.paused?'Paused':left===null?'—':Math.floor(left/60)+':'+String(left%60).padStart(2,'0');el.classList.toggle('urgent',left!==null&&left<10);if(left===0&&!room.paused&&room.deadline&&$('#app [data-do="submit"]:not(:disabled), #app [data-do="skip"]:not(:disabled), #app .lot.legal'))render()}

function render(){$('#exit').hidden=!(room||solo||code);$('#mode').textContent=solo?'Solo game':room?'Room '+room.code:'Neighborhood builder';
 app.innerHTML=solo?.phase==='finished'||room?.phase==='finished'?finished():solo||room?.phase==='playing'?game():room?.phase==='lobby'?lobby():code?'<section class="panel stack lobby"><h2>Reconnecting…</h2><p class="caption">Getting your room back.</p><p id="error" class="error">'+esc(error)+'</p><button data-do="exit" class="ghost">'+ic('house')+'Return home</button></section>':home();
 updateClock();if(room?.phase==='lobby')drawQR()}

/* ---------- Events ---------- */
const actions={host,join,solo:startSolo,share,start:()=>act('start'),pause:()=>act('pause'),resume:()=>act('resume'),next:advance,screen:()=>{hostScreen=!hostScreen;render()},submit:()=>submit(),skip:()=>submit(false,true),continue:continueAbility,back:undo,pass:()=>submit(true),undo,exit:leave};
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.do)actions[d.do]?.();else if(d.offer!==undefined)selectOffer(+d.offer);else if(d.num!==undefined)pickNum(+d.num);else if(d.eff!==undefined)pickEff(+d.eff);else if(d.number!==undefined)chooseNumber(+d.number);else if(d.target!==undefined)chooseTarget(d.target);else if(d.lot!==undefined)chooseLot(+d.lot);else if(d.kick&&confirm('Remove this player?'))act('kick',{id:d.kick})});
document.addEventListener?.('keydown',e=>{if(e.target?.matches?.('input,select,textarea')||$('#rules')?.open||!inGame()||e.metaKey||e.ctrlKey||e.altKey)return;
 if(['1','2','3'].includes(e.key)){solo?pickNum(+e.key-1):selectOffer(+e.key-1);e.preventDefault()}
 else if(e.key==='Escape'&&(index!==null||ability)){undo();e.preventDefault()}
 else if(e.key==='Enter'&&!e.target?.matches?.('button')){const p=$('#app .actionbar .primary:not(:disabled)');if(p?.click){p.click();e.preventDefault()}}});
$('#help').onclick=()=>$('#rules').showModal();$('#close-help').onclick=()=>$('#rules').close();$('#exit').onclick=leave;
$('#action-rules').innerHTML=Object.entries(ACTIONS).map(([k,a])=>'<div class="rule" style="--fx:'+a.color+'"><span class="medal">'+art(k)+'</span><div><b>'+a.name+' <span class="caption">('+a.count+' cards)</span></b><p>'+a.description+'</p></div></div>').join('');
render();if(code&&!solo){if(firebaseConfig){refresh();poll=setInterval(refresh,1800)}else{code=null;save();render()}}setInterval(updateClock,250);
