import {redirect} from 'next/navigation'
import {currentOwner} from './auth'
import Cinema from './cinema'

export const dynamic='force-dynamic'
export default async function Entry(){
 if(await currentOwner())redirect('/discover')
 return <Cinema profileId="" signOut="" signIn={'/login'}/>
}
