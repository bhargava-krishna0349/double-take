import postgres from 'npm:postgres@3.4.7'
import {getOrCreateMember,operate,InputError,SessionChanged} from './service.ts'
const pool=postgres(Deno.env.get('SUPABASE_DB_URL')!,{prepare:false,max:1,idle_timeout:10})
function statement(query:string){
 let i=0
 const q=query.replace(/\b(members|reviews|choices)\b/g,'double_take.$1').replace(/\?/g,()=>'$'+(++i))
 return {bind(...args:any[]){
  const execute=(client:any)=>client.unsafe(q,args)
  return {execute,first:async()=> (await execute(pool))[0]??null,
   all:async()=>({results:await execute(pool)}),
   run:async()=>({meta:{changes:(await execute(pool)).count}})}
 }}
}
const db:any={prepare:statement,batch:(queries:any[])=>pool.begin(async tx=>{
 for(const query of queries)await query.execute(tx)
})}
Deno.serve(async req=>{
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST')return reply({},405)
 try{
  const authorization=req.headers.get('authorization')||''
  if(!authorization.startsWith('Bearer '))return reply({},401)
  const auth=await fetch(Deno.env.get('SUPABASE_URL')+'/auth/v1/user',{headers:{authorization,apikey:Deno.env.get('SUPABASE_ANON_KEY')!}})
  if(!auth.ok)return reply({},401)
  const user=await auth.json()
  if(!user.id||!user.email_confirmed_at||!/@gmail\.com$/i.test(user.email))return reply({},403)
  const subject='supabase:'+user.id
  const raw=await req.text()
  if(raw.length>7000)return reply({},413)
  const {profile,input,init}=JSON.parse(raw)
  if(init===true)return reply({id:(await getOrCreateMember(db,subject)).id})
  if(typeof profile!=='string'||!profile)return reply({},409)
  return reply(await operate(db,subject,input,profile))
 }catch(e){
  if(e instanceof InputError)return reply({error:e.message},400)
  if(e instanceof SessionChanged)return reply({error:'Account changed.'},409)
  return reply({error:'Profile unavailable.'},503)
 }
})