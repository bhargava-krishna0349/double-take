type Config={SUPABASE_URL?:string,SUPABASE_PUBLISHABLE_KEY?:string}
export const cookieName='dt_session'
const gmail=/^[a-z0-9.]+(?:[+][a-z0-9._-]+)?@gmail[.]com$/i
export function provider(config:Config,path:string,body?:unknown,token?:string){
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key}=config
 if(!url?.startsWith('https://')||!key)throw Error('Missing auth configuration')
 return fetch(url+'/auth/v1/'+path,{
  method:body?'POST':'GET',redirect:'error',cache:'no-store',
  headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
  body:body?JSON.stringify(body):undefined
 })
}
export function owner(user:any){
 return user?.id && user.email_confirmed_at && gmail.test(user.email) ? 'supabase:'+user.id : null
}
export async function identify(config:Config,token?:string){
 if(!token)return null
 const res=await provider(config,'user',undefined,token)
 return res.ok?owner(await res.json()):null
}
export async function authenticate(req:Request,config:Config,token?:string){
 const reply=(message:string,status=400,cookie?:string)=>Response.json({message},{status,
  headers:{'Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})}})
 const cookie=(value:string,age:number)=>cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age='+age
 if(req.headers.get('origin')!==new URL(req.url).origin || req.headers.get('x-double-take')!=='1')return reply('Invalid request.',403)
 try{
  const raw=await req.text()
  if(raw.length>2048)return reply('Request too large.',413)
  const data=JSON.parse(raw)
  const {action,password,code}=data
  if(action==='logout'){
   if(token)await provider(config,'logout?scope=local',{},token).catch(()=>{})
   return reply('',200,cookie('',0))
  }
  const email=String(data.email).trim().toLowerCase()
  if(!gmail.test(email)||email.length>254)return reply('Enter a Gmail address.')
  let response:Response
  if(action==='verify'){
   if(typeof code!=='string'||!/^[0-9]{6}$/.test(code))return reply('Enter the six-digit code.')
   response=await provider(config,'verify',{email,token:code,type:'email'})
  }else if(action==='resend'){
   response=await provider(config,'resend',{email,type:'signup'})
  }else if(action==='signup'||action==='login'){
   if(typeof password!=='string'||!password||password.length>128||action==='signup'&&password.length<12)
    return reply('Use a password of 12 to 128 characters.')
   response=await provider(config,action==='signup'?'signup':'token?grant_type=password',{email,password})
  }else return reply('Invalid request.')
  if(response.status===429)return reply('Too many attempts. Wait a minute and try again.',429)
  if(!response.ok)return reply(action==='login'?'Check your email and password or finish verification.':
   action==='verify'?'Invalid or expired code. Try again or request a new code.':'Could not send a code. Try signing in if already registered.')
  const result:any=await response.json()
  if(action==='signup'||action==='resend'){
   if(result.access_token)return reply('Email confirmation must be enabled.',503)
   return reply('Check your Gmail inbox and spam folder for your code.',200)
  }
  if(!owner(result.user)||result.user.email.toLowerCase()!==email||!result.access_token||!Number.isInteger(result.expires_in))
   return reply('Verify your email before signing in.',403)
  return reply('',200,cookie(result.access_token,result.expires_in))
 }catch{return reply('Account service unavailable. Please try again later.',503)}
}
