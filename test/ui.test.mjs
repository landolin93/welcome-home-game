import test from 'node:test';
import assert from 'node:assert/strict';
import {newBoard} from '../docs/engine.mjs';
test('solo app renders anchors, tap-to-place flow, project step, confirmation and subsequent round',async()=>{
 const nodes=new Map(),events={};
 function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',hidden:false,addEventListener:(ev,fn)=>events[id+ev]=fn,showModal(){},close(){}});return nodes.get(id)}
 globalThis.document={querySelector:node};globalThis.location={search:'',href:'https://test.example/docs/'};
 const solo={phase:'playing',round:0,board:newBoard(),plans:['water','green','workers'],deck:[{offers:[{n:4,a:'pool'},{n:2,a:'park'},{n:8,a:'worker'}]},{offers:[{n:2,a:'park'},{n:6,a:'fence'},{n:12,a:'value'}]},{offers:[{n:6,a:'fence'},{n:11,a:'worker'},{n:13,a:'bis'}]}]};
 let saved={solo,code:null};globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(k,v)=>{saved=JSON.parse(v)}};const nativeInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
 try{await import('../docs/app.mjs');const click=(dataset)=>events['#appclick']({target:{closest:()=>({dataset,disabled:false})}});
 assert.match(node('#app').innerHTML,/fixed/);assert.match(node('#app').innerHTML,/Swimming pool/);assert.match(node('#app').innerHTML,/Park/);click({offer:'0'});click({lot:'1'});assert.match(node('#app').innerHTML,/step on"><span class="n">3/);assert.match(node('#app').innerHTML,/Confirm turn/);assert.match(node('#app').innerHTML,/Skip project/);assert.match(node('#app').innerHTML,/Build pool/);click({do:'submit'});assert.equal(saved.solo.board.pools['1'],true);assert.equal(saved.solo.round,1);assert.match(node('#app').innerHTML,/Round 2/);click({offer:'0'});click({lot:'0'});click({do:'submit'});assert.equal(saved.solo.board.parks[0],1);assert.equal(saved.solo.round,2);click({offer:'1'});click({lot:'2'});click({do:'undo'});assert.match(node('#app').innerHTML,/Tap a glowing lot/);
 }finally{globalThis.setInterval=nativeInterval}
});
