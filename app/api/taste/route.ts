import {currentOwner} from '../../auth'
import {backend} from '../../backend'
export const dynamic='force-dynamic'
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
async function request(req:Request){
 const user=await currentOwner()
 if(!user)return reply({error:'Sign in to save your reviews.'},401)
 const profile=req.headers.get('x-profile-id')
 if(!profile)return reply({error:'Please open your profile again.'},409)
 try{
   let input=null
   if(req.method==='POST'){
     if(req.headers.get('x-double-take')!=='1'||!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return reply({error:'Invalid request.'},403)
     const data=await req.text()
     if(data.length>6000)return reply({error:'Review is too long.'},413)
     input=JSON.parse(data)
   }
   const res=await backend({input,profile})
   return reply(await res.json(),res.status)
 }catch(e){
   if(e instanceof SyntaxError)return reply({error:'Check your response.'},400)
   return reply({error:'Couldn’t reach your profile. Try again in a moment.'},503)
 }
}
export const GET=request
export const POST=request

