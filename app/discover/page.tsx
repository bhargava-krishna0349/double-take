import {backend} from '../backend'
import {currentOwner} from '../auth'
import {redirect} from 'next/navigation'
import Cinema from '../cinema'

export const dynamic='force-dynamic'
export default async function DiscoverPage() {
 const user=await currentOwner()
 if(!user)redirect('/login')
 const res=await backend({init:true})
 if(!res.ok)throw Error('Profile unavailable')
 const {id}=await res.json() as {id:string}
 return <Cinema profileId={id} signOut={'/api/auth'}/>
}
