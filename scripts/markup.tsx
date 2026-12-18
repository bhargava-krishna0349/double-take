import {renderToStaticMarkup as render} from 'react-dom/server'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import Cinema from '../app/cinema'
import Welcome from '../app/welcome'
import {Editor,Reviews} from '../app/ui'
import {MatchCard,Opener} from '../app/deck'
import {films,suggestions} from '../app/domain'
const signIn='/signin-with-chatgpt?return_to=%2Fdiscover'
const signOut='/signout-with-chatgpt?return_to=%2Flogin'
const home=render(<Cinema profileId="" signIn={signIn} signOut=""/>)
for(const phrase of ['movie match','Sample profiles','FrameByFrame','Pass','Like','Undo last pass','92% taste match',signIn,'Sign in'])assert(home.includes(phrase),phrase)
assert(!home.includes('NeonNoir'))
const secured=render(<Cinema profileId="test" signOut={signOut}/>)
assert(!secured.includes('FrameByFrame') && !secured.includes('Sample profiles') && secured.includes('Opening your profile'))
const noop=()=>{}
const picker=render(<Editor reviews={[]} start="" save={noop} remove={noop} busy={false}/>)
for(const f of films)assert(picker.includes(f.id+'.jpg'))
const r={film:'past-lives',rating:4.5,tags:['Moving'],note:'secret'}
const editor=render(<Editor reviews={[r]} start={r.film} save={noop} remove={noop} busy={false}/>)
assert(editor.includes('secret') && editor.includes('4.5 / 5'))
assert(render(<Reviews reviews={[r]} edit={noop}/>).includes('secret'))
const props={reviews:[r],view:noop,pass:noop,like:noop,busy:false}
const p={name:'Anon',avatar:1,id:'test',takes:[r],score:93,count:1}
const card=render(<MatchCard p={p} {...props}/>)
assert(!card.includes('secret'))
assert(card.includes('moving')&&card.includes('1 film in common'))
assert(render(<Opener p={p}/>).includes('Past Lives'))
for(const peer of suggestions([])){
 const layout=render(<MatchCard p={peer} {...props} reviews={[]}/>)
 assert(layout.includes(peer.name)&&layout.includes('Compare film ratings'))
}
const guest=render(<Welcome signIn={signIn}/>)
assert(guest.includes(signIn) && guest.includes('target="_top"') && guest.includes('Try sample profiles'))
const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'))
for(const icon of manifest.icons)assert(existsSync('public'+icon.src))
console.log('Guest discovery, private loading, film cards, sign-in and app manifest passed.')
import {swipeChoice} from '../app/deck'
assert.equal(swipeChoice(20,340),'stay')
assert.equal(swipeChoice(-90,340),'pass')
assert.equal(swipeChoice(90,340),'like')
assert.equal(swipeChoice(-110,880),'pass')
assert.equal(swipeChoice(110,880),'like')
assert.equal(swipeChoice(60,880),'stay')
console.log('Swipe direction and accidental tap checks passed.')
