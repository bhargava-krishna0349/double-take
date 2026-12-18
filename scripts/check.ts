import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {operate,getOrCreateMember,SessionChanged} from '../db/service'
import {films,examples,suggestions} from '../app/domain'
const sqlite=new DatabaseSync(':memory:')
sqlite.exec('PRAGMA foreign_keys = ON')
sqlite.exec(readFileSync('drizzle/0000_unusual_whirlwind.sql','utf8'))
const db:any={
 prepare(q:string){return {bind(...args:any[]){
   const query=sqlite.prepare(q)
   return {run:()=>({meta:query.run(...args)}),first:()=>query.get(...args),all:()=>({results:query.all(...args)})}
 }}},
 batch(stmts:any[]){return stmts.map(s=>s.run())}
}
const as=(user:string,action?:string,props?:any)=>operate(db,user,action?{action,...props}:null)
const take={film:'past-lives',rating:4.5,tags:['Moving'],note:'private@example.org'}
for(const f of films){
 assert(existsSync('public/posters/'+f.id+'.jpg'))
 assert(suggestions([{...take,film:f.id}]).length,'Missing sample for '+f.id)
}
for(const p of examples)assert(p.takes.length>=3)
await assert.rejects(as('X','join',{adult:true}))
await assert.rejects(as('X','review',{...take,tags:['private@example.com']}))
for(const id of ['A','B','C']){
 await as(id,'review',take)
 await assert.rejects(as(id,'join',{adult:false}))
 assert.equal((await as(id)).peers.length,0)
 if(id!=='C')await as(id,'join',{adult:true})
}
await as('A','review',{...take,film:'arrival'})
const b=(await as('A')).peers[0].id
const a=(await as('B')).peers[0].id
const one=await as('A','like',{target:b})
assert(!JSON.stringify(one.peers).includes('private@'))
assert.equal(one.peers.length,1)
assert.equal(one.peers[0].takes.length,1)
assert.equal(one.peers[0].score,82)
const offer={target:b,handle:'anonymous123',network:'Telegram'}
await assert.rejects(as('A','exchange',offer))
await as('B','like',{target:a})
await as('A','exchange',offer)
assert(!JSON.stringify(await as('B')).includes('anonymous123'))
const two=await as('B','exchange',{...offer,target:a,handle:'cinema777'})
assert.equal(two.peers[0].contact,'Telegram @anonymous123')
assert.equal((await as('A')).peers[0].contact,'Telegram @cinema777')
assert.equal((await as('C')).peers.length,0)
await as('B','cancelExchange',{target:a})
assert(!(await as('B')).peers[0].contact)
await as('B','undo',{target:a})
assert(!(await as('A')).peers[0].offered)
await as('A','like',{target:b})
await as('B','deleteReview',{film:take.film})
assert.equal((await as('A')).peers.length,0)
await as('B','review',take)
assert(!(await as('B','join',{adult:true})).peers[0].incoming)
await as('A','pause')
assert.equal((await as('B')).peers.length,0)
await as('A','join',{adult:true})
await as('B','block',{target:a})
assert(!(await as('A')).peers.length)
await assert.rejects(as('A','like',{target:b}))
assert.equal((await as('A','erase')).reviews.length,0)
console.log('Passed catalog, matching, visibility, privacy, mutual consent, withdrawal, deletion and blocking checks.')

const first=await getOrCreateMember(db,'person-1')
const second=await getOrCreateMember(db,'person-2')
assert.notEqual(first.id,second.id)
await operate(db,'person-1',{action:'review',...take},first.id)
await assert.rejects(operate(db,'person-2',{action:'review',...take},first.id),SessionChanged)
await assert.rejects(operate(db,'person-2',null,first.id),SessionChanged)
await assert.rejects(operate(db,'',null),SessionChanged)
assert.deepEqual((await operate(db,'person-2',null,second.id)).reviews,[])
assert.equal((await operate(db,'person-1',null,first.id)).reviews[0].note,take.note)
await operate(db,'person-1',{action:'erase'},first.id)
await assert.rejects(operate(db,'person-1',null,first.id),SessionChanged)
console.log('Account isolation, restored accounts and stale sessions passed.')

import {scoreFilms} from '../ml/predict'
import model from '../ml/model.json'
const same=films.slice(0,4).map(({id})=>({...take,film:id}))
const apart=same.map(t=>({...t,rating:1,tags:['Slow']}))
assert.equal(scoreFilms(same,[]),0)
assert(scoreFilms(same,same)>scoreFilms(same,apart))
assert(scoreFilms(same,same)>scoreFilms(same,same.map(t=>({...t,tags:['Slow']}))))
assert.equal(scoreFilms(same,apart),scoreFilms(apart,same))
assert.equal(scoreFilms(same,same),scoreFilms(same,same.map(t=>({...t,note:'altered'}))))
assert.equal(scoreFilms(same,same),scoreFilms(same,[...same,{...take,film:'arrival'}]))
assert(model.heldOut.brier < model.constantBaseline.brier)
assert(model.heldOut.logLoss < model.constantBaseline.logLoss)
for(const peer of suggestions([]))assert((peer.score??0)>0 && (peer.score??101)<=100)
console.log('ML scoring, symmetry, missing data, input privacy and test-set baseline checks passed.')
const returning=await getOrCreateMember(db,'cinema-visitor')
const updated=await operate(db,'cinema-visitor',{action:'avatar',avatar:7},returning.id)
await operate(db,'cinema-visitor',{action:'review',...take},returning.id)
const later=await getOrCreateMember(db,'cinema-visitor')
assert.equal(later.id,returning.id)
assert.equal(later.name,updated.me.name)
assert.equal(later.avatar,7)
assert.equal((await operate(db,'cinema-visitor',null,later.id)).reviews[0].note,take.note)
console.log('Alias, chosen avatar and private review restored on later visit.')
