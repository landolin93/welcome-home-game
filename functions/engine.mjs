// Original game: Alder & Avenue. Shared deterministic validation for solo and server.
export const STREETS=[{name:'Maple Avenue',size:8,sun:[1,5]},{name:'Juniper Lane',size:9,sun:[0,4,7]},{name:'Harbor Road',size:10,sun:[2,5,8]}];
export const ROUNDS=24, MAX_PLAYERS=40;
export const ACTIONS={
 garden:{name:'Garden',icon:'✿',color:'#35805c',description:'2 points; groups of 3 gardens on a street earn 4 extra.'},
 solar:{name:'Solar roof',icon:'☀',color:'#b87724',description:'4 points on a sun-marked lot, otherwise 1.'},
 transit:{name:'Transit stop',icon:'↔',color:'#447e9c',description:'2 points per already built immediate neighbor.'},
 market:{name:'Corner shop',icon:'▣',color:'#b26150',description:'4 points if a built immediate neighbor differs by 1 or 2, otherwise 1.'},
 flex:{name:'Flexible permit',icon:'±',color:'#7464a6',description:'Choose an address within 2 of the offer (1–17).'},
 reserve:{name:'Open space',icon:'◇',color:'#577b7e',description:'3 points if no immediate neighbor is built, otherwise 1.'}
};
export const PLANS=[
{id:'connected',name:'Connected streets',description:'Build 6 houses on each street.',points:12},
{id:'green',name:'Garden network',description:'Build 5 gardens, with at least one on each street.',points:9},
{id:'sun',name:'Solar neighborhood',description:'Build 4 solar roofs on sun-marked lots.',points:10},
{id:'commerce',name:'Local commerce',description:'Build 3 corner shops worth 4 points each.',points:9},
{id:'transit',name:'Transit corridor',description:'Build 3 transit stops with at least one neighbor each.',points:8},
{id:'full',name:'Complete avenue',description:'Fill any entire street.',points:10},
{id:'variety',name:'Mixed-use district',description:'Use every project type at least once.',points:8},
{id:'open',name:'Quiet corners',description:'Build 4 open-space projects worth 3 points each.',points:9}
];
export const LOTS=STREETS.reduce((n,s)=>n+s.size,0);
const clone=x=>JSON.parse(JSON.stringify(x));
export function shuffle(a,random=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function makeDeck(random=Math.random){const nums=shuffle([2,2,3,3,4,5,6,7,8,7,6,5,4,3,3,2,2].flatMap((n,i)=>Array(n).fill(i+1)),random),acts=shuffle(Object.keys(ACTIONS).flatMap(a=>Array(12).fill(a)),random);return Array.from({length:ROUNDS},(_,r)=>({offers:Array.from({length:3},(_,i)=>({n:nums[r*3+i],a:acts[r*3+i]}))}))}
export function makePlans(random=Math.random){return shuffle(PLANS,random).slice(0,3).map(p=>p.id)}
export function newBoard(){return {lots:Object.fromEntries(Array.from({length:LOTS},(_,i)=>[i,null])),misses:0}}
export function location(index){let start=0;for(let r=0;r<STREETS.length;r++){const row=STREETS[r];if(index>=start&&index<start+row.size)return {r,i:index-start,start,end:start+row.size,row};start+=row.size}return null}
export function legal(b,index,n){if(!Number.isInteger(index)||!Number.isInteger(n)||n<1||n>17||b.lots[index])return false;const l=location(index);if(!l)return false;for(let k=l.start;k<l.end;k++){const v=b.lots[k];if(v&&(k<index?v.n>=n:v.n<=n))return false}return true}
export function legalNumbers(offer){return offer.a==='flex'?[-2,-1,0,1,2].map(v=>offer.n+v).filter(v=>v>=1&&v<=17):[offer.n]}
export function hasMove(b,offers){return offers.some(o=>legalNumbers(o).some(n=>Array.from({length:LOTS},(_,i)=>i).some(i=>legal(b,i,n))))}
export function applyMove(b,offers,m,{force=false}={}){const next=clone(b);if(m?.pass===true){if(!force&&hasMove(b,offers))throw Error('A legal build is available.');next.misses++;return next}
if(!m||!Number.isInteger(m.choice)||m.choice<0||m.choice>=offers.length)throw Error('Select an offer.');
const o=offers[m.choice];if(!legalNumbers(o).includes(m.n)||!legal(b,m.index,m.n))throw Error('Illegal address placement.');
const l=location(m.index);let neighbors=[m.index-1,m.index+1].filter(i=>i>=l.start&&i<l.end).map(i=>b.lots[i]).filter(Boolean),pts=0;
switch(o.a){case 'solar':pts=l.row.sun.includes(l.i)?4:1;break;case 'transit':pts=neighbors.length*2;break;case 'market':pts=neighbors.some(v=>Math.abs(v.n-m.n)<=2)?4:1;break;case 'reserve':pts=neighbors.length===0?3:1;break;}
next.lots[m.index]={n:m.n,a:o.a,pts};return next}
export function score(b,planIds=[]){const all=Object.values(b.lots).filter(Boolean),counts=[],gardens=[];let i=0;for(const r of STREETS){const row=Array.from({length:r.size},(_,k)=>b.lots[i+k]).filter(Boolean);counts.push(row.length);gardens.push(row.filter(v=>v.a==='garden').length);i+=r.size}
const complete=counts.filter((n,r)=>n===STREETS[r].size).length;
const achieved={connected:counts.every(n=>n>=6),green:gardens.every(n=>n>=1)&&gardens.reduce((a,v)=>a+v,0)>=5,sun:all.filter(v=>v.a==='solar'&&v.pts===4).length>=4,commerce:all.filter(v=>v.a==='market'&&v.pts===4).length>=3,transit:all.filter(v=>v.a==='transit'&&v.pts>=2).length>=3,full:complete>=1,variety:Object.keys(ACTIONS).every(a=>all.some(v=>v.a===a)),open:all.filter(v=>v.a==='reserve'&&v.pts===3).length>=4};
const goals=PLANS.filter(p=>planIds.includes(p.id)).map(p=>({...p,done:achieved[p.id]}));
const buildings=all.length,streetBonus=complete*7,green=all.filter(v=>v.a==='garden').length*2+gardens.reduce((a,n)=>a+Math.floor(n/3)*4,0),projects=all.reduce((a,v)=>a+v.pts,0),plans=goals.reduce((a,p)=>a+(p.done?p.points:0),0),penalty=b.misses*2;return {buildings,streetBonus,green,projects,plans,penalty,total:buildings+streetBonus+green+projects+plans-penalty,goals,complete}}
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
if(op==='next'){const all=Object.values(r.players).every(p=>p.ready),expired=r.deadline>0&&now>=r.deadline;if(!host&&!(r.auto&&(all||expired)))throw Error('Only host may advance.');if(!all&&!expired&&!(host&&data.force))throw Error('Waiting for players.');for(const p of Object.values(r.players)){if(!p.ready)p.board=applyMove(p.board,r.deck[r.round].offers,{pass:true},{force:true});p.ready=false}r.round++;if(r.round>=ROUNDS){r.phase='finished';r.deadline=0}else r.deadline=r.seconds?now+r.seconds*1000:0;return r}
throw Error('Unknown game operation.')}
export function cleanName(n){return String(n??'').trim().slice(0,24)||'Player'}
