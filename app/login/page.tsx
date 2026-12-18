import {redirect} from 'next/navigation'
import {chatGPTSignInPath,getChatGPTUser} from '../chatgpt-auth'
import Welcome from '../welcome'
export const dynamic='force-dynamic'
export const metadata={title:'Sign in · Double Take'}
export default async function LoginPage(){
 if(await getChatGPTUser())redirect('/discover')
 return <main className="entry"><Welcome signIn={chatGPTSignInPath()}/></main>
}
