import assert from 'node:assert/strict'
import {authenticate,identify} from '../app/identity'
const config={SUPABASE_URL:'https://auth.example',SUPABASE_PUBLISHABLE_KEY:'test'}
const email='movie@gmail.com'
const user={email,id:'123',email_confirmed_at:'2026-01-01'}
let verified=false
globalThis.fetch=async (input,options)=>{
 const url=String(input)
 if(url.endsWith('/user'))return Response.json(user)
 if(url.endsWith('/signup')||url.endsWith('/resend'))return Response.json({})
 if(url.endsWith('/verify')){
  if(JSON.parse(String(options?.body)).token!=='123456')return Response.json({}, {status:403})
  verified=true
 }
 return Response.json({user:verified?user:{email,id:'123'},access_token:'sample',expires_in:3600})
}
function request(action:string,code='',address=email,origin='https://app.example'){
 return authenticate(new Request('https://app.example/api/auth',{method:'POST',
  headers:{origin,'x-double-take':'1'},body:JSON.stringify({action,email:address,password:'test password only',code})
 }),config,'sample')
}
assert.equal((await request('signup','','a@example.org')).status,400)
assert.equal((await request('signup','',email,'https://other.example')).status,403)
for(const action of ['signup','resend']){
 const res=await request(action)
 assert.equal(res.status,200)
 assert.equal(res.headers.get('set-cookie'),null)
}
assert.equal((await request('login')).status,403)
assert.equal((await request('verify','654321')).headers.get('set-cookie'),null)
for(const res of [await request('verify','123456'),await request('login')]){
 assert.equal(res.status,200)
 assert.match(res.headers.get('set-cookie')!,/HttpOnly.*Secure/)
}
assert.equal(await identify(config),null)
assert.equal(await identify(config,'sample'),'supabase:123')
assert.match((await request('logout')).headers.get('set-cookie')!,/Max-Age=0/)
console.log('Mocked signup, verification, login and logout passed.')
