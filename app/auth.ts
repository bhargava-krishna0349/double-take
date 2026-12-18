import {cookies} from 'next/headers'
import {env} from './backend'
import {identify,cookieName} from './identity'
export async function currentOwner(){
 return identify(env,(await cookies()).get(cookieName)?.value)
}
