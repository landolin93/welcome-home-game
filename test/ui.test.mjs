import test from 'node:test';
import assert from 'node:assert/strict';
import {newSolo,soloOffers,legal,LOTS} from '../docs/engine.mjs';
const seeded=(s=5)=>()=>(s=(s*16807)%2147483647)/2147483647;

test('solo app: pick number and effect cards, build a house, use the effect, next turn',async()=>{
 const nodes=new Map(),events={};
 function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',hidden:false,addEventListener:(ev,fn)=>events[id+ev]=fn,showModal(){},close(){}});return nodes.get(id)}
 globalThis.document={querySelector:node};globalThis.location={search:'',href:'https://test.example/docs/'};
 const solo=newSolo(seeded());let saved={solo,code:null};
 globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(k,v)=>{saved=JSON.parse(v)}};const nativeInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
 try{await import('../docs/app.mjs');const html=()=>node('#app').innerHTML,click=dataset=>events['#appclick']({target:{closest:()=>({dataset,disabled:false})}});
  assert.match(html(),/Maple Avenue/);assert.match(html(),/Juniper Lane/);assert.match(html(),/Harbor Road/);
  assert.equal((html().match(/data-lot="/g)||[]).length,33,'33 empty houses at the start');
  assert.match(html(),/Use number/);assert.match(html(),/Effect ✓/);assert.match(html(),/cards left/);
  // Swap: use card 2's number, then card 0's effect.
  click({num:'2'});assert.match(html(),/aria-label="Use number [0-9]+" aria-pressed|data-num="2" aria-pressed="true"/);click({eff:'0'});
  const s=saved.solo,o=soloOffers(s),c=o.find(x=>x.num===2&&x.eff===0);const lot=Array.from({length:LOTS},(_,k)=>k).find(k=>legal(s.board,k,c.n));
  click({lot:String(lot)});assert.match(html(),/step on"><span class="n">3/);assert.match(html(),/Confirm/);
  click({do:'undo'});assert.match(html(),/Tap a glowing house/);
  click({lot:String(lot)});const doIt=/data-do="submit"/.test(html())?'submit':'skip';click({do:doIt});
  assert.equal(saved.solo.round,1);assert.equal(saved.solo.board.lots[lot].n,c.n);assert.match(html(),/Turn 2/);
 }finally{globalThis.setInterval=nativeInterval}
});
