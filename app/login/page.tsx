import {redirect} from 'next/navigation'
import {currentOwner} from '../auth'
import AccountForm from './form'
export const dynamic='force-dynamic'
export const metadata={title:'Sign in · Double Take'}
export default async function LoginPage(){
 if(await currentOwner())redirect('/discover')
 return <main className="entry"><AccountForm/></main>
}
