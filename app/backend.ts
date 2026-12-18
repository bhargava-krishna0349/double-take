import {cookies} from 'next/headers'
import {cookieName} from './identity'
export const env={
 SUPABASE_URL:process.env.SUPABASE_URL||'https://ftdblcasliwfdczsepgc.supabase.co',
 SUPABASE_PUBLISHABLE_KEY:process.env.SUPABASE_PUBLISHABLE_KEY||'sb_publishable_sweKaOrJknRcltg5Cfjf_Q_EHluvcS2'
}
export async function backend(data:unknown){
 const token=(await cookies()).get(cookieName)?.value
 if(!token)return Response.json({}, {status:401})
 return fetch(env.SUPABASE_URL+'/functions/v1/double-take',{
  method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token},
  body:JSON.stringify(data)
 })
}
