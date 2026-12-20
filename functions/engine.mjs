// Alder & Avenue: original neighborhood game rules. All clients use the same engine.
export const STREETS=[{name:'Maple Avenue',size:8,pools:[1,5],anchor:[3,8],parkMax:4},{name:'Juniper Lane',size:9,pools:[0,4,7],anchor:[5,11],parkMax:4},{name:'Harbor Road',size:10,pools:[2,5,8],anchor:[4,9],parkMax:5}];
export const ROUNDS=24, MAX_PLAYERS=40;
export const ACTIONS={
 pool:{name:'Swimming pool',icon:'≈',color:'#368eb2',description:'Build a pool on the pool-marked lot where you place this address.'},
 park:{name:'Park',icon:'✿',color:'#35805c',description:'Add a park to the street where you place your address.'},
 fence:{name:'Estate boundary',icon:'│',color:'#ad7543',description:'Place a boundary between two lots anywhere on the board.'},
 value:{name:'Estate appraisal',icon:'▣',color:'#b26150',description:'Raise the value of estates of a chosen size (1–5 houses).'},
 worker:{name:'Workers',icon:'±',color:'#7464a6',description:'Hire a worker to adjust this offer by up to 2. Workers earn bonuses.'},
 bis:{name:'Bis · duplicate',icon:'↔',color:'#577b7e',description:'Copy an adjacent built address into a vacant lot in the same estate for a small penalty.'}
};
export const PLANS=[
{id:'connected',name:'Connected streets',description:'Build at least 6 houses on each street, including anchors.',points:12},
{id:'green',name:'Garden network',description:'Build at least 2 parks on each street.',points:10},
{id:'water',name:'Blue neighborhood',description:'Build 4 swimming pools.',points:10},
{id:'small',name:'Compact estates',description:'Complete 3 estates of two houses.',points:9},
{id:'large',name:'Family estates',description:'Complete 2 estates of four or five houses.',points:11},
{id:'full',name:'Complete avenue',description:'Fill any entire street.',points:8},
{id:'workers',name:'Skilled crew',description:'Hire 4 workers.',points:8},
{id:'variety',name:'Mixed-use district',description:'Complete an estate, build 2 pools and 3 parks, and hire 2 workers.',points:12}
];
export const LOTS=STREETS.reduce((n,s)=>n+s.size,0);
const clone=x=>JSON.parse(JSON.stringify(x));
export function shuffle(a,random=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function makeDeck(random=Math.random){const nums=shuffle([2,2,3,3,4,5,6,7,8,7,6,5,4,3,3,2,2].flatMap((n,i)=>Array(n).fill(i+1)),random),acts=shuffle(Object.keys(ACTIONS).flatMap(a=>Array(12).fill(a)),random);return Array.from({length:ROUNDS},(_,r)=>({offers:Array.from({length:3},(_,i)=>({n:nums[r*3+i],a:acts[r*3+i]}))}))}
export function makePlans(random=Math.random){return shuffle(PLANS,random).slice(0,3).map(p=>p.id)}
export function newBoard(){const lots=Object.fromEntries(Array.from({length:LOTS},(_,i)=>[i,null]));let start=0;for(const s of STREETS){lots[start+s.anchor[0]]={n:s.anchor[1],anchor:true};start+=s.size}return {lots,boundaries:{},parks:[0,0,0],pools:{},values:[0,0,0,0,0],workers:0,bis:0,misses:0}}
export function location(index){let start=0;for(let r=0;r<STREETS.length;r++){const row=STREETS[r];if(index>=start&&index<start+row.size)return {r,i:index-start,start,end:start+row.size,row};start+=row.size}return null}
export function legal(b,index,n){if(!Number.isInteger(index)||!Number.isInteger(n)||n<1||n>17||b.lots[index])return false;const l=location(index);if(!l)return false;for(let k=l.start;k<l.end;k++){const v=b.lots[k];if(v&&(k<index?v.n>=n:v.n<=n))return false}return true}
export function legalNumbers(offer){return offer.a==='worker'?[-2,-1,0,1,2].map(v=>offer.n+v).filter(v=>v>=1&&v<=17):[offer.n]}
export function hasMove(b,offers){return offers.some(o=>legalNumbers(o).some(n=>Array.from({length:LOTS},(_,i)=>i).some(i=>legal(b,i,n))))}
export function placeAddress(b,offers,m){if(!m||!Number.isInteger(m.choice)||m.choice<0||m.choice>=offers.length)throw Error('Select an offer.');const o=offers[m.choice];if(!legalNumbers(o).includes(m.n)||!legal(b,m.index,m.n))throw Error('Illegal address placement.');const next=clone(b);next.lots[m.index]={n:m.n};return next}
export function actionTargets(b,o,m){const l=location(m.index);if(!l)return [];switch(o.a){
case 'pool':return l.row.pools.includes(l.i)&&!b.pools[m.index]?[{id:String(m.index),label:'Build pool at '+l.row.name+' #'+m.n}]:[];
case 'park':return b.parks[l.r]<l.row.parkMax?[{id:String(l.r),label:'Add park to '+l.row.name}]:[];
case 'worker':return [{id:'hire',label:'Hire worker'+(m.n!==o.n?' (address '+m.n+')':'')}];
case 'value':return b.values.flatMap((v,i)=>v<3?[{id:String(i),label:(i+1)+'-house estates · +1 value'}]:[]);
case 'fence':return Array.from({length:LOTS},(_,i)=>i).filter(i=>{const x=location(i);return i<x.end-1&&!b.boundaries[i]&&!(b.lots[i]&&b.lots[i+1]&&b.lots[i].n===b.lots[i+1].n)}).map(i=>{const x=location(i);return {id:String(i),label:x.row.name+' · between lots '+(x.i+1)+' and '+(x.i+2)}});
case 'bis':{const targets=[];for(let i=0;i<LOTS;i++){if(b.lots[i])continue;const x=location(i);for(const j of [i-1,i+1]){if(j<x.start||j>=x.end||!b.lots[j]||b.boundaries[Math.min(i,j)])continue;const v=b.lots[j].n;let ok=true;for(let k=x.start;k<x.end;k++){const q=b.lots[k];if(q&&(k<i?q.n>v:q.n<v))ok=false}if(ok)targets.push({id:i+':'+j,label:x.row.name+' · lot '+(x.i+1)+' becomes '+v+' bis'})}}return targets}
default:return []}}
export function applyMove(b,offers,m,{force=false}={}){if(m?.pass===true){if(!force&&hasMove(b,offers))throw Error('A legal build is available.');const next=clone(b);next.misses++;return next}
const o=offers[m.choice],next=placeAddress(b,offers,m),target=m.target==null?null:String(m.target);
if(target===null){if(o.a==='worker'&&m.n!==o.n)throw Error('Adjusted address requires hiring a worker.');return next;}
if(!actionTargets(next,o,m).some(t=>t.id===target))throw Error('Invalid project target.');
switch(o.a){case 'pool':next.pools[target]=true;break;case 'park':next.parks[+target]++;break;case 'fence':next.boundaries[target]=true;break;case 'value':next.values[+target]++;break;case 'worker':next.workers++;break;case 'bis':{const [i,j]=target.split(':').map(Number);next.lots[i]={n:next.lots[j].n,bis:true};next.bis++;break}}
return next}
export function estateList(b){const out=[];let start=0;for(const s of STREETS){let a=start;for(let i=start;i<start+s.size;i++){if(i===start+s.size-1||b.boundaries[i]){const size=i-a+1;out.push({start:a,end:i,size,complete:Array.from({length:size},(_,k)=>b.lots[a+k]).every(Boolean)});a=i+1}}start+=s.size}return out}
export function score(b,planIds=[]){const all=Object.values(b.lots).filter(Boolean),counts=[];let i=0;for(const r of STREETS){counts.push(Array.from({length:r.size},(_,k)=>b.lots[i+k]).filter(Boolean).length);i+=r.size}
const complete=counts.filter((n,r)=>n===STREETS[r].size).length,estates=estateList(b).filter(e=>e.complete&&e.size<=5),poolCount=Object.keys(b.pools).length,parkCount=b.parks.reduce((a,n)=>a+n,0);
const achieved={connected:counts.every(n=>n>=6),green:b.parks.every(n=>n>=2),water:poolCount>=4,small:estates.filter(e=>e.size===2).length>=3,large:estates.filter(e=>e.size>=4).length>=2,full:complete>=1,workers:b.workers>=4,variety:estates.length>=1&&poolCount>=2&&parkCount>=3&&b.workers>=2};
const goals=PLANS.filter(p=>planIds.includes(p.id)).map(p=>({...p,done:achieved[p.id]}));
const buildings=all.filter(v=>!v.anchor).length,streetBonus=complete*5,estate=estates.reduce((a,e)=>a+e.size*2+b.values[e.size-1],0),parks=b.parks.reduce((a,n,r)=>a+n*2+(n===STREETS[r].parkMax?5:0),0),pools=poolCount*3+Math.floor(poolCount/3)*4,workers=b.workers*2+(b.workers>=4?3:0),plans=goals.reduce((a,p)=>a+(p.done?p.points:0),0),penalty=b.misses*2+b.bis*2;
return {buildings,streetBonus,estate,parks,pools,workers,plans,penalty,total:buildings+streetBonus+estate+parks+pools+workers+plans-penalty,goals,complete,filled:all.length,poolCount,parkCount,estateCount:estates.length}}
export function newRoom({code,uid,name,hostPlays=true,seconds=45,limit=20,auto=true,random=Math.random}){return {code,host:uid,hostName:name,hostPlays,seconds:seconds===0?0:Math.min(180,Math.max(15,Number(seconds)||45)),limit:Math.min(MAX_PLAYERS,Math.max(2,Number(limit)||20)),auto:!!auto,phase:'lobby',round:0,deck:makeDeck(random),plans:makePlans(random),players:hostPlays?{[uid]:{name,board:newBoard(),ready:false}}:{},deadline:0,remaining:0,paused:false,createdAt:Date.now()}}
export function view(r,uid,now=Date.now()){return {code:r.code,host:r.host===uid,hostName:r.hostName,phase:r.phase,round:r.round,offers:r.phase==='playing'?r.deck[r.round].offers:[],plans:r.plans,seconds:r.seconds,limit:r.limit,auto:r.auto,paused:r.paused,deadline:r.deadline,remaining:r.remaining,serverNow:now,players:Object.entries(r.players).map(([id,p])=>({id,name:p.name,isHost:id===r.host,ready:p.ready,score:r.phase==='finished'?score(p.board,r.plans):null})),me:r.players[uid]?{name:r.players[uid].name,board:r.players[uid].board,ready:r.players[uid].ready}:null}}
export function changeRoom(r,uid,op,data={},now=Date.now()){const host=r.host===uid,p=r.players[uid];if(op==='join'){if(host||p)return r;if(r.phase!=='lobby')throw Error('Game already started.');if(Object.keys(r.players).length>=r.limit)throw Error('Room is full.');r.players[uid]={name:cleanName(data.name),board:newBoard(),ready:false};return r}if(!host&&!p)throw Error('Join the room first.');
if(op==='start'){if(!host||r.phase!=='lobby')throw Error('Only the host can start.');if(!Object.keys(r.players).length)throw Error('At least one player is required.');r.phase='playing';r.deadline=r.seconds?now+r.seconds*1000:0;return r}
if(op==='kick'){if(!host||r.phase!=='lobby'||data.id===r.host)throw Error('Cannot remove this player.');delete r.players[data.id];return r}
if(r.phase!=='playing')throw Error('Game is not underway.');
if(op==='pause'){if(!host||r.paused)throw Error('Cannot pause.');r.paused=true;r.remaining=r.deadline?Math.max(0,r.deadline-now):0;r.deadline=0;return r}
if(op==='resume'){if(!host||!r.paused)throw Error('Cannot resume.');r.paused=false;r.deadline=r.seconds?now+r.remaining:0;r.remaining=0;return r}
if(r.paused)throw Error('Round is paused.');
if(data.round!==r.round)throw Error('Round changed. Refresh your board.');
if(op==='submit'){if(!p||p.ready)throw Error('Turn already submitted or not a player.');if(r.deadline&&now>=r.deadline)throw Error('Time expired.');p.board=applyMove(p.board,r.deck[r.round].offers,data.move);p.ready=true;return r}
if(op==='next'){const all=Object.values(r.players).every(p=>p.ready),expired=r.deadline>0&&now>=r.deadline;if(!host&&!(r.auto&&(all||expired)))throw Error('Only host may advance.');if(!all&&!expired&&!(host&&data.force))throw Error('Waiting for players.');for(const p of Object.values(r.players)){if(!p.ready)p.board=applyMove(p.board,r.deck[r.round].offers,{pass:true},{force:true});p.ready=false}r.round++;if(r.round>=ROUNDS||Object.values(r.players).some(p=>Object.values(p.board.lots).every(Boolean))){r.phase='finished';r.deadline=0}else r.deadline=r.seconds?now+r.seconds*1000:0;return r}
throw Error('Unknown game operation.')}
export function cleanName(n){return String(n??'').trim().slice(0,24)||'Player'}
