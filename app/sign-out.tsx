'use client'
import {LogOut} from 'lucide-react'
export const logoutKey='doubletake.signout'
export function SignOut({path}:{path:string}){
 return <a href={path} target="_top" className="signout" onClick={()=>{
   try{localStorage.setItem(logoutKey,crypto.randomUUID())}catch{}
 }}><LogOut size={18}/>Sign out</a>
}
