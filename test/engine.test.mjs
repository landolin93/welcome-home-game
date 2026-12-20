import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {STREETS,LOTS,ACTIONS,NUMBER_COUNTS,PLANS,POOL_TRACK,BIS_TRACK,REFUSAL_TRACK,ESTATE_TRACK,makeCards,makeDeal,dealOffers,advanceDeal,makePlans,newBoard,legal,legalNumbers,hasMove,placeAddress,actionTargets,applyMove,estateList,checkPlans,isOver,score,tempBonuses,soloTempBonus,compareRank,newSolo,soloOffers,soloPlay,turnsLeft,completesFirst,newRoom,changeRoom,view,location} from '../functions/engine.mjs';
const turn=(b,a,n,index,target=null)=>applyMove(b,[{a,n}],{choice:0,n,index,target});
// Seeded random so simulations are repeatable.
const seeded=(s=1)=>()=>(s=(s*16807)%2147483647)/2147483647;

test('browser and server rules identical',async()=>assert.equal(await readFile(new URL('../docs/engine.mjs',import.meta.url),'utf8'),await readFile(new URL('../functions/engine.mjs',import.meta.url),'utf8')));

test('player sheet: 10/11/12 houses, no pre-built houses, pools and park tracks as printed',()=>{
 assert.deepEqual(STREETS.map(s=>s.size),[10,11,12]);assert.equal(LOTS,33);
 assert.deepEqual(STREETS.map(s=>s.pools.map(i=>i+1)),[[3,7,8],[1,4,8],[2,7,11]]);
 assert.deepEqual(STREETS.map(s=>s.parks.length-1),[3,4,5]);
 assert.deepEqual(STREETS.map(s=>s.parks.at(-1)),[10,14,18]);
 const b=newBoard();assert.equal(Object.values(b.lots).filter(Boolean).length,0);assert.equal(score(b).total,0);
 assert.deepEqual(POOL_TRACK,[0,3,6,9,13,17,21,26,31,35]);assert.deepEqual(BIS_TRACK,[0,1,3,6,9,12,16,20,24,28]);assert.deepEqual(REFUSAL_TRACK,[0,0,3,5]);
 assert.deepEqual(ESTATE_TRACK.map(c=>c[0]),[1,2,3,4,5,6]);assert.deepEqual(ESTATE_TRACK.map(c=>c.at(-1)),[3,4,6,8,10,12]);
});

test('81 construction cards with the rulebook number and effect distribution',()=>{
 for(let k=0;k<10;k++){const c=makeCards();assert.equal(c.length,81);for(const [n,cnt] of Object.entries(NUMBER_COUNTS))assert.equal(c.filter(x=>x.n===+n).length,cnt);for(const [a,x] of Object.entries(ACTIONS))assert.equal(c.filter(y=>y.a===a).length,x.count)}
 assert.deepEqual(Object.fromEntries(Object.entries(ACTIONS).map(([a,x])=>[a,x.count])),{fence:18,value:18,park:18,pool:9,temp:9,bis:9});
 const plans=makePlans();assert.deepEqual(plans.map(id=>PLANS.find(p=>p.id===id).tier),[1,2,3]);
});

test('three stacks: flipped card gives the effect, next card gives the number; reshuffle when empty',()=>{
 const d=makeDeal(seeded(3)),o=dealOffers(d);for(let s=0;s<3;s++){assert.equal(o[s].a,d.cards[s*27].a);assert.equal(o[s].n,d.cards[s*27+1].n)}
 for(let t=0;t<25;t++)advanceDeal(d);assert.equal(d.t,25);advanceDeal(d,seeded(9));assert.equal(d.t,0);
});

test('numbers ascend, never repeat on a street, may skip houses, 0–17 only',()=>{
 let b=newBoard();b=turn(b,'park',7,3);assert.ok(legal(b,0,1));assert.equal(legal(b,1,7),false);assert.equal(legal(b,1,8),false);assert.ok(legal(b,9,10));assert.ok(legal(b,4,8));
 assert.ok(legal(b,10,7),'other streets are independent');assert.equal(legal(b,0,18),false);assert.ok(legal(b,0,0));
 assert.throws(()=>turn(b,'park',5,5));
});

test('refusal only when no combination fits; three refusals end the game',()=>{
 let b=newBoard();assert.throws(()=>applyMove(b,[{a:'park',n:2}],{pass:true}));
 b=applyMove(b,[{a:'park',n:2}],{pass:true},{force:true});assert.equal(score(b).refusals,0);b=applyMove(b,[],{pass:true},{force:true});assert.equal(score(b).refusals,3);assert.equal(isOver(b),false);
 b=applyMove(b,[],{pass:true},{force:true});assert.equal(score(b).refusals,5);assert.equal(isOver(b),true);
 const full=newBoard();for(let i=0;i<10;i++)full.lots[i]={n:i+1};assert.equal(hasMove(full,[{a:'park',n:3}]),true);
});

test('pool built only with Pool builder on a planned-pool house',()=>{
 let b=newBoard();assert.deepEqual(actionTargets(placeAddress(b,[{a:'pool',n:4}],{choice:0,n:4,index:1}),{a:'pool'},{index:1,n:4}),[]);
 b=turn(b,'pool',4,2,'2');assert.equal(b.pools[2],true);assert.equal(score(b).pools,3);b=turn(b,'park',9,7);assert.equal(b.pools[7],undefined);
});

test('parks on the numbered street, left to right, track maxes out',()=>{
 let b=newBoard();b=turn(b,'park',1,0,'0');b=turn(b,'park',2,1,'0');assert.equal(score(b).parks,4);b=turn(b,'park',3,2,'0');assert.equal(score(b).parks,10);
 assert.deepEqual(actionTargets(placeAddress(b,[{a:'park',n:5}],{choice:0,n:5,index:3}),{a:'park'},{index:3,n:5}),[]);assert.throws(()=>turn(b,'park',5,3,'1'));
});

test('surveyor fences make estates; real estate raises value; only complete 1–6 house estates score',()=>{
 let b=newBoard();b=turn(b,'fence',1,0,'1');b=turn(b,'value',2,1,'1');let e=estateList(b);assert.ok(e.some(x=>x.size===2&&x.complete));assert.equal(score(b).estate,3);
 b=turn(b,'park',5,9);assert.equal(score(b).estate,3,'the 8-house remainder is incomplete');
 const big=newBoard();for(let i=0;i<10;i++)big.lots[i]={n:i};assert.equal(score(big).estate,0,'10-house run is not an estate');
});

test('temp agency adjusts ±2 and must be hired to use a changed number',()=>{
 let b=newBoard();assert.deepEqual(legalNumbers({a:'temp',n:1}),[0,1,2,3]);assert.deepEqual(legalNumbers({a:'temp',n:16}),[14,15,16,17]);
 assert.throws(()=>applyMove(b,[{a:'temp',n:5}],{choice:0,n:7,index:0,target:null}));b=applyMove(b,[{a:'temp',n:5}],{choice:0,n:7,index:0,target:'hire'});assert.equal(b.temps,1);assert.equal(b.lots[0].n,7);
 assert.deepEqual(tempBonuses([5,5,3,1,0]),[7,7,4,1,0]);assert.deepEqual(tempBonuses([0,0]),[0,0]);
 b.temps=5;assert.equal(soloTempBonus(b),0);b.temps=6;assert.equal(soloTempBonus(b),7);
});

test('bis copies an adjacent number, blocks fences between the pair, and costs points',()=>{
 let b=newBoard();b=turn(b,'park',4,0);b=turn(b,'bis',9,5,'1:0');assert.equal(b.lots[1].n,4);assert.equal(b.lots[1].bis,true);assert.equal(score(b).bis,1);
 assert.ok(!actionTargets(b,{a:'fence'},{index:2,n:5}).some(t=>t.id==='0'));
 b=turn(b,'fence',3,12,'5');assert.ok(!actionTargets(placeAddress(b,[{a:'bis',n:8}],{choice:0,n:8,index:4}),{a:'bis'},{index:4,n:8}).some(t=>t.id==='6:5'),'cannot copy across a fence');
});

test('city plans: first finishers score high, later ones low, estates are used up and locked',()=>{
 const plan=PLANS.find(p=>p.id==='1d');let b=newBoard();for(const i of [0,1,2,3])b.lots[i]={n:i};for(const i of [10,11,12,13])b.lots[i]={n:i};b.boundaries[3]=true;b.boundaries[13]=true;
 assert.deepEqual(checkPlans(b,['1d','2a','3a'],[false,false,false]),[0]);assert.equal(b.plans[0],plan.hi);assert.ok(b.used[0]&&b.used[3]);
 assert.ok(!actionTargets(b,{a:'fence'},{index:20,n:1}).some(t=>t.id==='1'),'used estate cannot be split');
 const c=JSON.parse(JSON.stringify(b));c.plans=[null,null,null];c.used={};checkPlans(c,['1d','2a','3a'],[true,false,false]);assert.equal(c.plans[0],plan.lo);
 assert.equal(isOver({...b,plans:[1,1,1]}),true);
});

test('ties: most completed estates, then most 1-house estates',()=>{
 const a={total:10,estates:3,estateCounts:[1,1,1,0,0,0]},b={total:10,estates:3,estateCounts:[2,0,1,0,0,0]},c={total:12,estates:0,estateCounts:[0,0,0,0,0,0]};
 assert.deepEqual([a,b,c].sort(compareRank),[c,b,a]);
});

// Test player: place each number where it fits proportionally along a street, to avoid early refusals.
const firstMove=(b,o)=>{let best=null;for(let j=0;j<o.length;j++)for(const n of legalNumbers(o[j],b))for(let k=0;k<LOTS;k++)if(legal(b,k,n)){const x=location(k),cost=Math.abs(x.i/(x.row.size-1)-n/17);if(!best||cost<best.cost)best={cost,m:{choice:j,n,index:k}}}if(!best)return {pass:true};const m=best.m,t=actionTargets(placeAddress(b,o,m),o[m.choice],m);m.target=t[0]?.id??null;return m};

test('solo: three number+effect pairs like multiplayer, Solo card in a bottom half, ends when a stack runs out',()=>{
 const s=newSolo(seeded(7));const o=soloOffers(s);assert.equal(o.length,3);o.forEach((x,i)=>{assert.equal(x.a,s.stacks[i][0].a);assert.equal(x.n,s.stacks[i][1].n)});
 const k=s.stacks.findIndex(st=>st.some(c=>c.solo));assert.ok(k>=0);assert.ok(s.stacks[k].findIndex(c=>c.solo)>=14,'Solo card is in the bottom half');
 assert.equal(s.stacks.flat().filter(c=>!c.solo).length,81);assert.equal(turnsLeft(s),26);
 let turns=0;while(s.phase==='playing'&&turns<60){soloPlay(s,firstMove(s.board,soloOffers(s)));turns++}
 assert.equal(s.phase,'finished');assert.ok(turns<=26);
});

test('solo: Solo card turning up approves plans',()=>{for(const seed of [4,12,31]){const s=newSolo(seeded(seed));let turns=0;while(!s.approved&&s.phase==='playing'){soloPlay(s,firstMove(s.board,soloOffers(s)));turns++}assert.equal(s.approved,true);assert.ok(turns>=12,'Solo card is in the second half');assert.ok(!s.stacks.flat().some(c=>c.solo))}});

test('first to complete a plan may reshuffle the deck (solo and multiplayer)',()=>{
 // Set up a board one house away from plan 1d (two 4-house estates).
 const setup=b=>{for(const i of [0,1,2,3])b.lots[i]={n:i};for(const i of [10,11,12])b.lots[i]={n:i};b.boundaries[3]=true;b.boundaries[13]=true;return b};
 const s=newSolo(seeded(9));s.plans=['1d','2a','3a'];setup(s.board);s.stacks[0][1]={n:13,a:'park'};s.stacks[0][0]={n:1,a:'park'};
 const m={choice:0,n:13,index:13,target:'1'};assert.equal(completesFirst(s.board,soloOffers(s),m,s.plans,[false,false,false]),true);
 assert.equal(completesFirst(s.board,soloOffers(s),m,s.plans,[true,true,true]),false,'not after the plan is approved');
 const before=JSON.stringify(s.stacks);soloPlay(s,{...m,reshuffle:true},seeded(2));assert.equal(s.reshuffles,1);assert.notEqual(JSON.stringify(s.stacks),before);assert.equal(s.stacks.flat().filter(c=>!c.solo).length,81);assert.ok(s.stacks.some(st=>st.some(c=>c.solo)),'Solo card goes back in while unseen');
 // Asking to reshuffle without completing a plan first does nothing.
 const t=newSolo(seeded(3)),top=t.stacks.map(st=>st[2]);soloPlay(t,{...firstMove(t.board,soloOffers(t)),reshuffle:true});assert.equal(t.reshuffles,0);assert.deepEqual(t.stacks.map(st=>st[1]),top);
 // Multiplayer: the first finisher's request deals three new stacks next turn.
 const r=newRoom({code:'ABCDEF',uid:'h',name:'Host',seconds:0,random:seeded(5)});changeRoom(r,'p','join',{name:'P'});changeRoom(r,'h','start',{},1);r.plans=['1d','2a','3a'];setup(r.players.h.board);
 r.deal.cards[1]={n:13,a:'park'};const o=dealOffers(r.deal);assert.equal(o[0].n,13);
 changeRoom(r,'h','submit',{round:0,move:{choice:0,n:13,index:13,target:null,reshuffle:true}},2);changeRoom(r,'p','submit',{round:0,move:firstMove(r.players.p.board,o)},2);
 const old=JSON.stringify(r.deal.cards);changeRoom(r,'h','next',{round:0},3,seeded(8));assert.equal(r.deal.t,0);assert.notEqual(JSON.stringify(r.deal.cards),old);assert.equal(view(r,'p').reshuffled,true);assert.equal(r.approved[0],true);
});

test('20-player room: simultaneous turns, privacy, plans approval and end of game',()=>{
 const rnd=seeded(11);let r=newRoom({code:'ABCDEF',uid:'host',name:'Host',hostPlays:false,seconds:45,limit:20,auto:true,random:rnd});
 for(let i=0;i<20;i++)changeRoom(r,'p'+i,'join',{name:'Player '+i});assert.throws(()=>changeRoom(r,'extra','join',{name:'Extra'}));assert.throws(()=>changeRoom(r,'p0','start'));
 changeRoom(r,'host','start',{},1000);changeRoom(r,'host','pause',{},2000);assert.throws(()=>changeRoom(r,'p0','submit',{round:0,move:{pass:true}},2001));changeRoom(r,'host','resume',{},3000);
 let rounds=0;while(r.phase==='playing'&&rounds<60){const round=r.round,now=r.deadline-1000,o=dealOffers(r.deal);
  for(let i=0;i<20;i++){const p=r.players['p'+i];let m={pass:true};outer:for(let j=0;j<o.length;j++)for(const n of legalNumbers(o[j],p.board))for(let k=0;k<LOTS;k++)if(legal(p.board,k,n)){m={choice:j,n,index:k};const t=actionTargets(placeAddress(p.board,o,m),o[j],m);m.target=t[(i+round)%Math.max(1,t.length)]?.id??null;break outer}
   changeRoom(r,'p'+i,'submit',{round,move:m},now,rnd);assert.throws(()=>changeRoom(r,'p'+i,'submit',{round,move:m},now))}
  const v=view(r,'p0',now);assert.equal(v.players.length,20);assert.ok(!('deal'in v)&&!('cards'in v));assert.ok(!('board'in v.players[1]));
  changeRoom(r,'p0','next',{round},now,rnd);rounds++}
 assert.equal(r.phase,'finished');assert.ok(Object.values(r.players).some(p=>isOver(p.board)));
 const fin=view(r,'host');assert.ok(fin.players.every(p=>Number.isFinite(p.score.total)));
});

test('timeout gives a refusal and the next round starts',()=>{let r=newRoom({code:'ABCDEF',uid:'h',name:'Host',seconds:15});changeRoom(r,'p','join',{name:'Friend'});changeRoom(r,'h','start',{},100);assert.throws(()=>changeRoom(r,'p','submit',{round:0,move:{pass:true}},15100));changeRoom(r,'p','next',{round:0},15100);assert.equal(view(r,'p').me.board.misses,1);assert.equal(view(r,'p').round,1)});
