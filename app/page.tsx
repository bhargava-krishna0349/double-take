import {redirect} from 'next/navigation'
import {chatGPTSignInPath, getChatGPTUser} from './chatgpt-auth'
import Cinema from './cinema'

export const dynamic='force-dynamic'
export default async function Entry(){
 if(await getChatGPTUser())redirect('/discover')
 return <Cinema profileId="" signOut="" signIn={chatGPTSignInPath()}/>
}
