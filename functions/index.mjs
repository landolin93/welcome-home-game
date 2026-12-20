import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {randomBytes} from 'node:crypto';
import {newRoom,changeRoom,view,cleanName} from './engine.mjs';
initializeApp();const db=getFirestore();
const codeGen=()=>Array.from(randomBytes(6),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
export const game=onCall({region:'us-central1',maxInstances:6},async req=>{
 if(!req.auth)throw new HttpsError('unauthenticated','Anonymous sign-in required.');
 const uid=req.auth.uid,d=req.data||{},op=String(d.op||'');
 try{
 if(op==='create'){for(let i=0;i<6;i++){const code=codeGen(),ref=db.collection('roomsV3').doc(code),r=newRoom({code,uid,name:cleanName(d.name),hostPlays:d.hostPlays!==false,seconds:d.seconds,limit:d.limit,auto:d.auto!==false});try{await ref.create(r);return view(r,uid)}catch(e){if(e.code!==6)throw e}}throw Error('Could not allocate a room.')}
 const code=String(d.code||'').toUpperCase();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))throw Error('Invalid room code.');
 const ref=db.collection('roomsV3').doc(code);
 if(op==='state'){const snap=await ref.get();if(!snap.exists)throw Error('Room not found.');const r=snap.data();if(r.host!==uid&&!r.players[uid])throw Error('Join the room first.');return view(r,uid)}
 return await db.runTransaction(async tx=>{const snap=await tx.get(ref);if(!snap.exists)throw Error('Room not found.');const r=snap.data();changeRoom(r,uid,op,d,Date.now());tx.set(ref,r);return view(r,uid)});
 }catch(e){throw new HttpsError('failed-precondition',e.message||'Request failed.')}
});
