import {LockKeyhole} from 'lucide-react'
import {Avatar} from './art'

export default function Welcome({signIn,compact=false}:{signIn:string,compact?:boolean}) {
 return <section className="login" aria-labelledby="login-title">
  <div className="logo"><img src="/icon.svg" alt=""/>Double Take</div>
  <div className="cast"><Avatar n={1} size={76}/><Avatar n={0} size={94}/><Avatar n={3} size={76}/></div>
  <h1 id="login-title">Find your <em>movie match</em></h1>
  <p>Sign in to save your reviews, discover real people and come back to your matches on any device.</p>
  <a className="primary full" href={signIn} target="_top">Sign in or create account</a>
  {!compact&&<a className="secondary full" href="/">Try sample profiles</a>}
  <p className="hint"><LockKeyhole size={16}/>You’ll get a private alias. Your name, email and written reviews stay hidden from matches.</p>
  <small>For adults 18 and over</small>
 </section>
}
