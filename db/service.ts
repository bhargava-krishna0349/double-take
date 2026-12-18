import {filmById,reactions,networks,compatibility,type Account,type Peer,type Review} from '../app/domain'

type Me = {name:string, id:string, avatar:number, active:number}
type PeerRow = Me & {film:string,rating:number,tags:string, outgoing:number,incoming:number,offered:number,invite:number,contact:string|null}
export class InputError extends Error {}
function check(valid:unknown,msg='Please check your selections.'):asserts valid{ if(!valid)throw new InputError(msg) }
const pick=(arr:string[])=>arr[Math.floor(Math.random()*arr.length)]
function alias(){
 return pick(['Quiet','Indie','Silver','Sunday','Midnight','Crimson','Velvet','Golden','Secret','Twilight','Lucky','Hidden','Neon','Retro'])+
 pick(['Frame','Take','Scene','Screen','Cinema','Flick','Reel','Lens','Focus','Cut','Picture','Moon'])+Math.floor(Math.random()*90+10)
}
async function hash(value:string) {
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('double-take/site-user/'+value))
 return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
export class SessionChanged extends Error {}

export async function getOrCreateMember(db:D1Database,subject:string,expectedProfile?:string):Promise<Me> {
 if(!subject)throw new SessionChanged()
 const owner=await hash(subject)
 const read=()=>db.prepare("SELECT id,name,avatar,active FROM members WHERE owner=?").bind(owner).first<Me>()
 let member=await read()
 // An old tab must never write a previous user's form into a new session.
 if(expectedProfile!==undefined && expectedProfile!==member?.id)throw new SessionChanged()
 if(!member){
  await db.prepare("INSERT OR IGNORE INTO members(owner,id,name,avatar) VALUES(?,?,?,?)").bind(owner,crypto.randomUUID(),alias(),6).run()
  member=await read()
 }
 if(!member)throw new Error('No account')
 return member
}

export async function operate(db:D1Database,subject:string,input:any,expectedProfile?:string):Promise<Account>{
 let member=await getOrCreateMember(db,subject,expectedProfile)
 const sql=(query:string,...args:any[])=>db.prepare(query).bind(...args)
 const {id}=member
 const clearLikes=sql("DELETE FROM choices WHERE (sender=? OR recipient=?) AND decision='like'",id,id)
 if(input!==null){
   check(typeof input==='object')
   const {action,target,film}=input
   switch(action){
    case 'review': {
     const {rating,note,tags}=input
     check(typeof film==='string' && Object.hasOwn(filmById,film))
     check(typeof rating==='number' && rating>=0.5 && rating<=5 && Number.isInteger(rating*2))
     check(typeof note==='string' && note.length<=1000)
     check(Array.isArray(tags) && tags.length<=3 && new Set(tags).size===tags.length && tags.every(t=>reactions.includes(t)))
     await sql("INSERT INTO reviews(author,film,rating,tags,note,edited) VALUES(?,?,?,?,?,?) ON CONFLICT(author,film) DO UPDATE SET tags=excluded.tags,note=excluded.note,edited=excluded.edited,rating=excluded.rating",id,film,rating,JSON.stringify(tags),note,Date.now()).run()
     break
    }
    case 'deleteReview': {
     check(typeof film==='string' && Object.hasOwn(filmById,film))
     await db.batch([sql("DELETE FROM reviews WHERE author=? AND film=?",id,film),
        sql(`DELETE FROM choices WHERE (sender=? OR recipient=?) AND decision='like'
         AND NOT EXISTS(SELECT 1 FROM reviews a JOIN reviews b USING(film) WHERE a.author=sender AND b.author=recipient)`,id,id),
        sql("UPDATE members SET active=0 WHERE id=? AND NOT EXISTS(SELECT 1 FROM reviews WHERE author=?)",id,id)])
     break
    }
    case 'join':{
     check(input.adult===true,'Confirm that you’re 18 or older.')
     check(await sql("SELECT 1 FROM reviews WHERE author=?",id).first(),'Review a film to be discoverable.')
     await sql("UPDATE members SET active=1 WHERE id=?",id).run()
     break
    }
    case 'pause':
     await db.batch([sql("UPDATE members SET active=0 WHERE id=?",id),clearLikes])
     break
    case 'avatar':
     check(Number.isInteger(input.avatar) && input.avatar>=0 && input.avatar<=7)
     await sql("UPDATE members SET avatar=? WHERE id=?",input.avatar,id).run()
     break
    case 'erase':
     await sql('DELETE FROM members WHERE id=?',id).run()
     return operate(db,subject,null)
    case 'block':
    case 'like':
    case 'undo':
    case 'exchange':
    case 'cancelExchange':{
     check(member.active && typeof target==='string' && target!==id)
     const valid=await sql(`SELECT 1 FROM members p WHERE p.id=? AND p.active=1 AND
       EXISTS (SELECT 1 FROM reviews a JOIN reviews b USING(film) WHERE a.author=? AND b.author=p.id)
       AND NOT EXISTS(SELECT 1 FROM choices WHERE ((sender=? AND recipient=p.id) OR (sender=p.id AND recipient=?)) AND decision='block')`,target,id,id,id).first()
     check(valid,'This profile is no longer available. Refresh your matches.')
     const clear=sql("DELETE FROM choices WHERE ((sender=? AND recipient=?) OR (sender=? AND recipient=?)) AND decision='like'",id,target,target,id)
     if(action==='like'){
        await sql("INSERT OR IGNORE INTO choices(sender,recipient,decision) VALUES(?,?,'like')",id,target).run()
     }else if(action==='undo'){
        await clear.run()
     }else if(action==='block'){
        await db.batch([clear,sql("INSERT OR REPLACE INTO choices(sender,recipient,decision) VALUES(?,?,'block')",id,target)])
     }else{
        const {network,handle}=input
        if(action==='exchange'){
          check(networks.includes(network) && typeof handle==='string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.]{1,30}[a-zA-Z0-9_]$/.test(handle) && /[a-zA-Z]/.test(handle),'Use a handle with 3–32 letters, numbers, underscores or dots.')
        }
        const result=await sql(`UPDATE choices SET contact=? WHERE sender=? AND recipient=? AND decision='like'
           AND EXISTS(SELECT 1 FROM choices WHERE sender=? AND recipient=? AND decision='like')`,action==='exchange'?network+' @'+handle:null,id,target,target,id).run()
        check(result.meta.changes,'You both need to choose Connect first.')
     }
     break
    }
    default: throw new InputError('Unknown action.')
   }
   member=await getOrCreateMember(db,subject,id)
   if(!member)throw new Error()
 }
 const reviews=(await sql("SELECT film,rating,tags,note FROM reviews WHERE author=? ORDER BY edited DESC",id).all<Review & {tags:string}>()).results.map(r=>({...r,tags:JSON.parse(r.tags)}))
 const peers=new Map<string,Peer>()
 if(member.active){
   // Select only films reviewed by both participants. Never read another person's notes or identity.
   const rows=await sql(`SELECT p.id,p.avatar,p.name,r.film,r.rating,r.tags,
     me.decision='like' outgoing, them.decision='like' incoming,
     me.contact IS NOT NULL offered, them.contact IS NOT NULL invite,
     CASE WHEN me.decision='like' AND them.decision='like' AND me.contact IS NOT NULL THEN them.contact END contact
     FROM reviews mine JOIN reviews r ON r.film=mine.film AND r.author<>mine.author
       JOIN members p ON p.id=r.author AND p.active=1
       LEFT JOIN choices me ON me.sender=mine.author AND me.recipient=p.id
       LEFT JOIN choices them ON them.sender=p.id AND them.recipient=mine.author
     WHERE mine.author=? AND (me.decision IS NULL OR me.decision='like')
       AND (them.decision IS NULL OR them.decision='like')
     ORDER BY r.rating DESC,r.film`,id).all<PeerRow>()
   for(const r of rows.results){
     if(!peers.has(r.id))peers.set(r.id,{id:r.id,name:r.name,avatar:r.avatar,takes:[],outgoing:!!r.outgoing,incoming:!!r.incoming,offered:!!r.offered,invite:!!r.invite,contact:r.contact||undefined})
     peers.get(r.id)!.takes.push({film:r.film,rating:r.rating,tags:JSON.parse(r.tags)})
   }
 }
 const {name,avatar,active}=member
 return {me:{name,avatar,active:!!active},reviews,peers:[...peers.values()].map(p=>({...p,count:p.takes.length,score:compatibility(reviews,p.takes)}))}
}

