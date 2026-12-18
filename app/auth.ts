import {cookies} from 'next/headers'
import {env} from 'cloudflare:workers'
import {identify,cookieName} from './identity'
export async function currentOwner(){
 return identify(env,(await cookies()).get(cookieName)?.value)
}
