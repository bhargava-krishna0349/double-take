import {env} from 'cloudflare:workers'
import {chatGPTSignOutPath,requireChatGPTUser} from '../chatgpt-auth'
import {getOrCreateMember} from '../../db/service'
import Cinema from '../cinema'

export const dynamic='force-dynamic'
export default async function DiscoverPage() {
 const user=await requireChatGPTUser()
 const {id}=await getOrCreateMember(env.DB,user.userId)
 return <Cinema profileId={id} signOut={chatGPTSignOutPath()}/>
}
