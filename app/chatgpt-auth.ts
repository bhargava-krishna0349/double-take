import {headers} from 'next/headers'
import {redirect} from 'next/navigation'

// The Sites gateway owns identity and the authentication endpoints. Avoid
// passing its raw identifiers, full name or email into rendered components.
export async function getChatGPTUser() {
 const userId=(await headers()).get('oai-authenticated-user-id')
 return userId ? {userId} : null
}

export async function requireChatGPTUser() {
 const user=await getChatGPTUser()
 if(!user)redirect('/login')
 return user
}

export const chatGPTSignInPath=()=>'/signin-with-chatgpt?return_to=%2Fdiscover'
export const chatGPTSignOutPath=()=>'/signout-with-chatgpt?return_to=%2Flogin'
