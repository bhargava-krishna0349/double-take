import {cookies} from 'next/headers'
import {env} from 'cloudflare:workers'
import {authenticate,cookieName} from '../../identity'
export const dynamic='force-dynamic'
export async function POST(req:Request){
 return authenticate(req,env,(await cookies()).get(cookieName)?.value)
}
