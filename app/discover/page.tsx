import {env} from 'cloudflare:workers'
import {currentOwner} from '../auth'
import {redirect} from 'next/navigation'
import {getOrCreateMember} from '../../db/service'
import Cinema from '../cinema'

export const dynamic='force-dynamic'
export default async function DiscoverPage() {
 const user=await currentOwner()
 if(!user)redirect('/login')
 const {id}=await getOrCreateMember(env.DB,user)
 return <Cinema profileId={id} signOut={'/api/auth'}/>
}
