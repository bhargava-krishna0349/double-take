'use client'
import {useState} from 'react'
export default function AccountForm(){
 const [mode,setMode]=useState<'signup'|'login'|'verify'>('signup')
 const [email,setEmail]=useState('')
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const verify=mode==='verify', signup=mode==='signup'
 const title=verify?'Verify your Gmail':signup?'Create account':'Sign in'
 async function send(action:string,form?:FormData){
  setBusy(true)
  try{
   const res=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json','x-double-take':'1'},
    body:JSON.stringify({action,email,password:form?.get('password'),code:form?.get('code')})})
   const data=await res.json() as {message:string}
   setMessage(data.message)
   if(res.ok){
    if(action==='signup'||action==='resend')setMode('verify')
    else window.location.replace('/discover')
   }
  }catch{setMessage('Connection failed. Please try again.')}
  finally{setBusy(false)}
 }
 return <section className="login account">
  <div className="logo"><img src="/icon.svg" alt=""/>Double Take</div>
  <h1>{title}</h1>
  <p>{verify?'Enter the six-digit code sent to '+email+'.':signup?'Use your Gmail address and choose a new password just for Double Take.':'Welcome back. Use your Double Take password.'}</p>
  <form key={mode} onSubmit={e=>{e.preventDefault();void send(mode,new FormData(e.currentTarget))}}>
   {verify?<label>Verification code<input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/></label>:<>
    <label>Gmail address<input type="email" name="email" autoComplete="username" required value={email} placeholder="you@gmail.com" onChange={e=>setEmail(e.target.value)}/></label>
    <label>Double Take password<input name="password" type="password" required minLength={signup?12:1} maxLength={128} placeholder={signup?'At least 12 characters':''} autoComplete={signup?'new-password':'current-password'}/></label>
   </>}
   <div role="status">{message}</div>
   <button disabled={busy} className="primary full">{busy?'Please wait?':verify?'Verify and continue':signup?'Send verification code':'Sign in'}</button>
  </form>
  {verify&&<button disabled={busy} onClick={()=>send('resend')}>Resend code</button>}
  <button disabled={busy} className="secondary full" onClick={()=>{setMessage('');setMode(signup?'login':'signup')}}>{verify?'Change email':signup?'Already registered? Sign in':'Create account'}</button>
  {!signup&&<button disabled={busy} onClick={()=>{setMessage('');if(!verify&&!email){setMessage('Enter your Gmail address first.');return}setMode(verify?'login':'verify')}}>{verify?'Back to sign in':'Enter verification code'}</button>}
  <a href="/">Try sample profiles</a>
  <small>For adults 18 and over</small>
 </section>
}
