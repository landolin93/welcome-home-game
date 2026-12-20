// Alder & Avenue rules engine. Shared by the browser (docs/) and the server (functions/).
// Follows the "Welcome To..." basic rules: three streets of 10, 11 and 12 houses, an 81-card
// construction deck in three stacks, six effects, city plans and the standard scoring tracks.

// Pools are 0-based house positions (houses 3/7/8, 1/4/8 and 2/7/11 on the sheet).
// parks[k] = park points after k parks on that street.
export const STREETS=[
 {name:'Maple Avenue',size:10,pools:[2,6,7],parks:[0,2,4,10]},
 {name:'Juniper Lane',size:11,pools:[0,3,7],parks:[0,2,4,6,14]},
 {name:'Harbor Road',size:12,pools:[1,6,10],parks:[0,2,4,6,8,18]}
];
export const LOTS=STREETS.reduce((n,s)=>n+s.size,0);
export const MAX_PLAYERS=40, STACK=27, MIN_N=0, MAX_N=17;
// Track value after k marks.
export const POOL_TRACK=[0,3,6,9,13,17,21,26,31,35];
export const BIS_TRACK=[0,1,3,6,9,12,16,20,24,28];
export const REFUSAL_TRACK=[0,0,3,5];
export const ESTATE_TRACK=[[1,3],[2,3,4],[3,4,5,6],[4,5,6,7,8],[5,6,7,8,10],[6,7,8,10,12]];
export const TEMP_MAX=11, TEMP_BONUS=[7,4,1], SOLO_TEMP_MIN=6;
export const NUMBER_COUNTS={1:3,2:3,3:4,4:5,5:6,6:7,7:8,8:9,9:8,10:7,11:6,12:5,13:4,14:3,15:3};
export const ACTIONS={
 fence:{name:'Surveyor',count:18,color:'#a8683a',description:'Build a fence between two houses on any street. Fences split streets into estates.'},
 value:{name:'Real estate agent',count:18,color:'#8a55c9',description:'Raise what completed estates of one size (1–6 houses) are worth at the end.'},
 park:{name:'Landscaper',count:18,color:'#3a9a52',description:'Build a park on the same street as the house you just numbered.'},
 pool:{name:'Pool builder',count:9,color:'#1f93cf',description:'If you numbered a house with a planned pool, the pool is built.'},
 temp:{name:'Temp agency',count:9,color:'#e2761f',description:'Change the number by up to 2 (0–17). Most temps at the end earns 7 / 4 / 1.'},
 bis:{name:'Bis',count:9,color:'#d2416b',description:'Also copy a number into an empty house right next to it (no fence between). Costs points at the end.'}
};
// City plans: one n°1, one n°2 and one n°3 per game. First to finish scores hi, later players lo.
export const PLANS=[
 {id:'1a',tier:1,sizes:[1,1,1,1,1,1],hi:8,lo:4},{id:'1b',tier:1,sizes:[2,2,2,2],hi:8,lo:4},{id:'1c',tier:1,sizes:[3,3,3],hi:8,lo:4},
 {id:'1d',tier:1,sizes:[4,4],hi:6,lo:3},{id:'1e',tier:1,sizes:[5,5],hi:8,lo:4},{id:'1f',tier:1,sizes:[6,6],hi:10,lo:6},
 {id:'2a',tier:2,sizes:[1,1,1,6],hi:11,lo:6},{id:'2b',tier:2,sizes:[2,2,5],hi:10,lo:6},{id:'2c',tier:2,sizes:[3,3,4],hi:12,lo:7},
 {id:'2d',tier:2,sizes:[3,6],hi:8,lo:4},{id:'2e',tier:2,sizes:[4,5],hi:9,lo:5},{id:'2f',tier:2,sizes:[1,1,1,4],hi:9,lo:5},
 {id:'3a',tier:3,sizes:[1,2,6],hi:12,lo:7},{id:'3b',tier:3,sizes:[1,4,5],hi:13,lo:7},{id:'3c',tier:3,sizes:[3,4],hi:7,lo:3},
 {id:'3d',tier:3,sizes:[2,5],hi:7,lo:3},{id:'3e',tier:3,sizes:[1,2,2,3],hi:11,lo:6},{id:'3f',tier:3,sizes:[2,3,5],hi:13,lo:7}
].map(p=>({...p,name:planName(p.sizes)}));
const PLAN_BY_ID=Object.fromEntries(PLANS.map(p=>[p.id,p]));
export function planName(sizes){const c={};for(const s of sizes)c[s]=(c[s]||0)+1;return Object.entries(c).map(([s,k])=>k+' × '+s+'-house').join(' + ')}
export const planById=id=>PLAN_BY_ID[id];

const clone=x=>JSON.parse(JSON.stringify(x));
export function shuffle(a,random=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// 81 cards, each with a house number and an effect.
export function makeCards(random=Math.random){const nums=shuffle(Object.entries(NUMBER_COUNTS).flatMap(([n,k])=>Array(k).fill(+n)),random),acts=shuffle(Object.entries(ACTIONS).flatMap(([a,x])=>Array(x.count).fill(a)),random);return nums.map((n,i)=>({n,a:acts[i]}))}
// Multiplayer: three stacks of 27 stored flat (Firestore has no nested arrays).
export function makeDeal(random=Math.random){return {cards:makeCards(random),t:0}}
// Each turn the top card of each stack is flipped to show its effect; the next card shows the number.
export function dealOffers(d){return [0,1,2].map(s=>{const st=d.cards.slice(s*STACK,(s+1)*STACK);return {n:st[d.t+1].n,a:st[d.t].a}})}
export function advanceDeal(d,random=Math.random){d.t++;if(d.t+1>=STACK){d.cards=makeCards(random);d.t=0}return d}
export function makePlans(random=Math.random){return [1,2,3].map(t=>shuffle(PLANS.filter(p=>p.tier===t),random)[0].id)}

export function newBoard(){return {lots:Object.fromEntries(Array.from({length:LOTS},(_,i)=>[i,null])),boundaries:{},parks:[0,0,0],pools:{},values:[0,0,0,0,0,0],temps:0,bis:0,misses:0,plans:[null,null,null],used:{}}}
export function location(index){let start=0;for(let r=0;r<STREETS.length;r++){const row=STREETS[r];if(index>=start&&index<start+row.size)return {r,i:index-start,start,end:start+row.size,row};start+=row.size}return null}
// Numbers go strictly up left to right on a street; only Bis can repeat one.
export function legal(b,index,n){if(!Number.isInteger(index)||!Number.isInteger(n)||n<MIN_N||n>MAX_N||b.lots[index])return false;const l=location(index);if(!l)return false;for(let k=l.start;k<l.end;k++){const v=b.lots[k];if(v&&(k<index?v.n>=n:v.n<=n))return false}return true}
export function legalNumbers(offer,b=null){return offer.a==='temp'&&!(b&&b.temps>=TEMP_MAX)?[-2,-1,0,1,2].map(v=>offer.n+v).filter(v=>v>=MIN_N&&v<=MAX_N):[offer.n]}
export function hasMove(b,offers){return offers.some(o=>legalNumbers(o,b).some(n=>Array.from({length:LOTS},(_,i)=>i).some(i=>legal(b,i,n))))}
export function placeAddress(b,offers,m){if(!m||!Number.isInteger(m.choice)||m.choice<0||m.choice>=offers.length)throw Error('Select an offer.');const o=offers[m.choice];if(!legalNumbers(o,b).includes(m.n)||!legal(b,m.index,m.n))throw Error('That house number can’t go there.');const next=clone(b);next.lots[m.index]={n:m.n};return next}
// Fence slot i sits between house i and i+1 on the same street.
export function fenceAllowed(b,i){const x=location(i);if(!x||i>=x.end-1||b.boundaries[i])return false;const L=b.lots[i],R=b.lots[i+1];if(L&&R&&L.n===R.n)return false;if(b.used[i]&&b.used[i+1])return false;return true}
export function actionTargets(b,o,m){const l=location(m.index);if(!l)return [];switch(o.a){
case 'pool':return l.row.pools.includes(l.i)&&!b.pools[m.index]?[{id:String(m.index),label:'Build the pool at '+l.row.name+' #'+m.n}]:[];
case 'park':return b.parks[l.r]<l.row.parks.length-1?[{id:String(l.r),label:'Build a park on '+l.row.name}]:[];
case 'temp':return b.temps<TEMP_MAX?[{id:'hire',label:'Hire a temp'+(m.n!==o.n?' ('+o.n+' → '+m.n+')':'')}]:[];
case 'value':return b.values.flatMap((v,i)=>v<ESTATE_TRACK[i].length-1?[{id:String(i),label:(i+1)+'-house estates: '+ESTATE_TRACK[i][v]+' → '+ESTATE_TRACK[i][v+1]}]:[]);
case 'fence':return Array.from({length:LOTS},(_,i)=>i).filter(i=>fenceAllowed(b,i)).map(i=>{const x=location(i);return {id:String(i),label:'Fence on '+x.row.name+' between houses '+(x.i+1)+' and '+(x.i+2)}});
case 'bis':{if(b.bis>=BIS_TRACK.length-1)return [];const targets=[];for(let i=0;i<LOTS;i++){if(b.lots[i])continue;const x=location(i);for(const j of [i-1,i+1]){if(j<x.start||j>=x.end||!b.lots[j]||b.boundaries[Math.min(i,j)])continue;const v=b.lots[j].n;let ok=true;for(let k=x.start;k<x.end;k++){const q=b.lots[k];if(q&&(k<i?q.n>v:q.n<v))ok=false}if(ok)targets.push({id:i+':'+j,label:'Copy '+v+' into '+x.row.name+' house '+(x.i+1)})}}return targets}
default:return []}}
export function applyMove(b,offers,m,{force=false}={}){
 if(m?.pass===true){if(!force&&hasMove(b,offers))throw Error('You can still build a house.');const next=clone(b);next.misses=Math.min(REFUSAL_TRACK.length-1,next.misses+1);return next}
 const o=offers[m.choice],next=placeAddress(b,offers,m),target=m.target==null?null:String(m.target);
 if(target===null){if(o.a==='temp'&&m.n!==o.n)throw Error('Changing the number needs a temp.');return next}
 if(!actionTargets(next,o,m).some(t=>t.id===target))throw Error('That effect can’t be used there.');
 switch(o.a){case 'pool':next.pools[target]=true;break;case 'park':next.parks[+target]++;break;case 'fence':next.boundaries[target]=true;break;case 'value':next.values[+target]++;break;case 'temp':next.temps++;break;case 'bis':{const [i,j]=target.split(':').map(Number);next.lots[i]={n:next.lots[j].n,bis:true};next.bis++;break}}
 return next}

// Estates: runs of houses between fences (street ends are permanent fences).
export function estateList(b){const out=[];let start=0;for(const s of STREETS){let a=start;for(let i=start;i<start+s.size;i++){if(i===start+s.size-1||b.boundaries[i]){const size=i-a+1,lots=Array.from({length:size},(_,k)=>a+k);out.push({start:a,end:i,size,complete:lots.every(k=>b.lots[k]),used:lots.some(k=>b.used[k])});a=i+1}}start+=s.size}return out}
const scoringEstates=b=>estateList(b).filter(e=>e.complete&&e.size<=6);
// Marks plans this board has just met. `approved[k]` true means someone already met plan k (lower points).
export function checkPlans(b,planIds,approved=[false,false,false]){const hit=[];planIds.forEach((id,k)=>{if(b.plans[k]!=null)return;const p=PLAN_BY_ID[id];if(!p)return;const free=scoringEstates(b).filter(e=>!e.used),pick=[];for(const size of p.sizes){const e=free.find(e=>e.size===size&&!pick.includes(e));if(!e)return;pick.push(e)}for(const e of pick)for(let k2=e.start;k2<=e.end;k2++)b.used[k2]=true;b.plans[k]=approved[k]?p.lo:p.hi;hit.push(k)});return hit}
export function isOver(b){return b.misses>=3||b.plans.every(p=>p!=null)||Object.values(b.lots).every(Boolean)}
export function estateCounts(b){const c=[0,0,0,0,0,0];for(const e of scoringEstates(b))c[e.size-1]++;return c}
export function score(b,{tempBonus=0}={}){const counts=estateCounts(b),poolCount=Object.keys(b.pools).length;
 const plans=b.plans.reduce((a,p)=>a+(p||0),0),parks=b.parks.reduce((a,k,r)=>a+STREETS[r].parks[k],0),pools=POOL_TRACK[poolCount],estate=counts.reduce((a,k,i)=>a+k*ESTATE_TRACK[i][b.values[i]],0),bis=BIS_TRACK[b.bis],refusals=REFUSAL_TRACK[b.misses];
 return {plans,parks,pools,temps:tempBonus,estate,bis,refusals,penalty:bis+refusals,total:plans+parks+pools+tempBonus+estate-bis-refusals,estateCounts:counts,estates:counts.reduce((a,k)=>a+k,0),filled:Object.values(b.lots).filter(Boolean).length,poolCount,parkCount:b.parks.reduce((a,k)=>a+k,0)}}
// Most temps 7, next 4, next 1; ties share. Players with no temps score nothing.
export function tempBonuses(temps){const levels=[...new Set(temps.filter(t=>t>0))].sort((a,b)=>b-a).slice(0,3);return temps.map(t=>t>0&&levels.includes(t)?TEMP_BONUS[levels.indexOf(t)]:0)}
export const soloTempBonus=b=>b.temps>=SOLO_TEMP_MIN?TEMP_BONUS[0]:0;
// Final ranking: points, then most completed estates, then most 1-house, 2-house... estates.
export function rankKey(s){return [s.total,s.estates,...s.estateCounts]}
export function compareRank(a,b){const x=rankKey(a),y=rankKey(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];return 0}

// Solo: the same three stacks of number + effect pairs as multiplayer; pick one pair per turn.
// The Solo card sits in the bottom half of one stack. When it turns up, plans are "approved"
// (only the lower score is possible). The game also ends when a stack runs out.
// stacks[i][0] is the flipped card (its effect is shown), stacks[i][1] shows the number.
function soloStacks(random,withSolo){const c=makeCards(random),st=[0,1,2].map(i=>c.slice(i*STACK,(i+1)*STACK));if(withSolo){const k=Math.floor(random()*3),at=14+Math.floor(random()*12);st[k].splice(at,0,{solo:true})}return st}
function soloReveal(s){for(const st of s.stacks)for(let i=0;i<2&&i<st.length;i++)if(st[i]?.solo){st.splice(i,1);s.approved=true;i--}if(s.stacks.some(st=>st.length<2))s.phase='finished';return s}
export function newSolo(random=Math.random){return soloReveal({phase:'playing',round:0,board:newBoard(),stacks:soloStacks(random,true),plans:makePlans(random),approved:false,reshuffles:0,v:5})}
export function soloOffers(s){return s.stacks.map(st=>({n:st[1].n,a:st[0].a}))}
// True when this move would complete a plan nobody has approved yet, which lets the player reshuffle.
export function completesFirst(b,offers,m,planIds,approved){if(m?.pass)return false;try{const next=applyMove(b,offers,m);return checkPlans(next,planIds,approved).some(k=>!approved[k])}catch{return false}}
export function soloPlay(s,m,random=Math.random){if(s.phase!=='playing')throw Error('The game is over.');const o=soloOffers(s),ap=[s.approved,s.approved,s.approved];s.board=applyMove(s.board,o,m);const first=checkPlans(s.board,s.plans,ap).some(k=>!ap[k]);s.round++;
 if(isOver(s.board)){s.phase='finished';return s}
 // The first player to complete a plan may reshuffle all 81 cards into three new stacks.
 if(m.reshuffle&&first){s.stacks=soloStacks(random,!s.approved);s.reshuffles++}else for(const st of s.stacks)st.shift();
 return soloReveal(s)}
export const turnsLeft=s=>Math.min(...s.stacks.map(st=>st.length-1));
// Multiplayer rooms.
export function newRoom({code,uid,name,hostPlays=true,seconds=45,limit=20,auto=true,random=Math.random}){return {code,host:uid,hostName:name,hostPlays,seconds:seconds===0?0:Math.min(180,Math.max(15,Number(seconds)||45)),limit:Math.min(MAX_PLAYERS,Math.max(2,Number(limit)||20)),auto:!!auto,phase:'lobby',round:0,deal:makeDeal(random),plans:makePlans(random),approved:[false,false,false],players:hostPlays?{[uid]:{name,board:newBoard(),ready:false}}:{},deadline:0,remaining:0,paused:false,createdAt:Date.now()}}
export function finalScores(r){const ids=Object.keys(r.players),bonus=tempBonuses(ids.map(id=>r.players[id].board.temps));return Object.fromEntries(ids.map((id,i)=>[id,score(r.players[id].board,{tempBonus:bonus[i]})]))}
export function view(r,uid,now=Date.now()){const scores=r.phase==='finished'?finalScores(r):null;return {code:r.code,host:r.host===uid,hostName:r.hostName,phase:r.phase,round:r.round,offers:r.phase==='playing'?dealOffers(r.deal):[],reshuffled:r.reshuffledAt===r.round,plans:r.plans,approved:r.approved,seconds:r.seconds,limit:r.limit,auto:r.auto,paused:r.paused,deadline:r.deadline,remaining:r.remaining,serverNow:now,players:Object.entries(r.players).map(([id,p])=>({id,name:p.name,isHost:id===r.host,ready:p.ready,plans:p.board.plans.map(x=>x!=null),score:scores?scores[id]:null})),me:r.players[uid]?{name:r.players[uid].name,board:r.players[uid].board,ready:r.players[uid].ready}:null}}
export function changeRoom(r,uid,op,data={},now=Date.now(),random=Math.random){const host=r.host===uid,p=r.players[uid];if(op==='join'){if(host||p)return r;if(r.phase!=='lobby')throw Error('Game already started.');if(Object.keys(r.players).length>=r.limit)throw Error('Room is full.');r.players[uid]={name:cleanName(data.name),board:newBoard(),ready:false};return r}if(!host&&!p)throw Error('Join the room first.');
 if(op==='start'){if(!host||r.phase!=='lobby')throw Error('Only the host can start.');if(!Object.keys(r.players).length)throw Error('At least one player is required.');r.phase='playing';r.deadline=r.seconds?now+r.seconds*1000:0;return r}
 if(op==='kick'){if(!host||r.phase!=='lobby'||data.id===r.host)throw Error('Cannot remove this player.');delete r.players[data.id];return r}
 if(r.phase!=='playing')throw Error('Game is not underway.');
 if(op==='pause'){if(!host||r.paused)throw Error('Cannot pause.');r.paused=true;r.remaining=r.deadline?Math.max(0,r.deadline-now):0;r.deadline=0;return r}
 if(op==='resume'){if(!host||!r.paused)throw Error('Cannot resume.');r.paused=false;r.deadline=r.seconds?now+r.remaining:0;r.remaining=0;return r}
 if(r.paused)throw Error('Round is paused.');
 if(data.round!==r.round)throw Error('Round changed. Refresh your board.');
 if(op==='submit'){if(!p||p.ready)throw Error('Turn already submitted or not a player.');if(r.deadline&&now>=r.deadline)throw Error('Time expired.');p.board=applyMove(p.board,dealOffers(r.deal),data.move);p.reshuffle=!!data.move?.reshuffle;p.ready=true;return r}
 if(op==='next'){const all=Object.values(r.players).every(p=>p.ready),expired=r.deadline>0&&now>=r.deadline;if(!host&&!(r.auto&&(all||expired)))throw Error('Only host may advance.');if(!all&&!expired&&!(host&&data.force))throw Error('Waiting for players.');
  const offers=dealOffers(r.deal),before=[...r.approved];
  // Timer house rule: anyone who didn't confirm in time takes a building permit refusal.
  for(const q of Object.values(r.players)){if(!q.ready)q.board=applyMove(q.board,offers,{pass:true},{force:true});q.ready=false}
  // Everyone who meets a plan in the same round scores the higher value.
  // The first player(s) to complete a plan may choose to reshuffle all 81 cards and deal three new stacks.
  let reshuffle=false;for(const q of Object.values(r.players)){const hit=checkPlans(q.board,r.plans,before);for(const k of hit)r.approved[k]=true;if(q.reshuffle&&hit.some(k=>!before[k]))reshuffle=true;q.reshuffle=false}
  r.round++;if(Object.values(r.players).some(q=>isOver(q.board))){r.phase='finished';r.deadline=0}else{if(reshuffle){r.deal=makeDeal(random);r.reshuffledAt=r.round}else advanceDeal(r.deal,random);r.deadline=r.seconds?now+r.seconds*1000:0}return r}
 throw Error('Unknown game operation.')}
export function cleanName(n){return String(n??'').trim().slice(0,24)||'Player'}
