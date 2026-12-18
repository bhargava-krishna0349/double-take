'use client'
import {LogOut} from 'lucide-react'
export const logoutKey='doubletake.signout'
export function SignOut({path}:{path:string}){
 return <button type="button" className="signout" onClick={async ()=>{
   try{
    const res=await fetch(path,{method:'POST',headers:{'x-double-take':'1','Content-Type':'application/json'},body:JSON.stringify({action:'logout'})})
    if(!res.ok)throw Error()
   }catch{alert('Could not sign out. Please try again.');return}
   try{localStorage.setItem(logoutKey,crypto.randomUUID())}catch{}
   location.replace('/login')
 }}><LogOut size={18}/>Sign out</button>
}
