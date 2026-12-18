'use client'
import {useEffect,useState,useRef} from 'react'
import {Compass,Heart,Clapperboard,Plus,ChevronDown,CircleHelp,SlidersHorizontal,ChevronRight,LockKeyhole,ShieldCheck,VenetianMask,Check,Info,Ban,RefreshCw,Film,RotateCcw,Smartphone} from 'lucide-react'
import {type Review,type Account,type Peer,networks,films,filmById,offline,topTags,suggestions,overlap} from './domain'
import {SignOut,logoutKey} from './sign-out'
import {Avatar,DrawnHeart,Stars,characterNames} from './art'
import {Editor,How,Modal,Poster,Reviews,Score,common} from './ui'
import {MatchCard,Opener} from './deck'
import Welcome from './welcome'

const nav=[{label:'Discover',icon:Compass},{label:'Matches',icon:Heart},{label:'My reviews',icon:Clapperboard}]
const filterDefault={genre:'All genres',min:0,sort:'Best match'}
const genres=Array.from(new Set(films.flatMap(f=>f.genres))).sort()
function readLocal<T,>(key:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch{return fallback}
}
function storeLocal(key:string,value:unknown){
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
export default function Cinema({profileId,signOut,signIn=''}:{profileId:string,signOut:string,signIn?:string}){
 const guest=!profileId
 const prefKey='doubletake.settings.'+profileId
 const trialKey='doubletake.examples.'+profileId
 const [checking,setChecking]=useState(false)
 const [account,setAccount]=useState<Account>(offline)
 const {me,reviews,peers}=account
 const [mode,setMode]=useState(guest?'demo':'loading')
 const ended=useRef(false)
 const [pane,setPane]=useState(0)
 const [modal,setModal]=useState('')
 const [film,setFilm]=useState('')
 const [focus,setFocus]=useState('')
 const [trials,setTrials]=useState<string[]>([])
 const [hidden,setHidden]=useState<string[]>([])
 const [busy,setBusy]=useState(false)
 const [toast,setToast]=useState('')
 const [error,setError]=useState('')
 const [adult,setAdult]=useState(false)
 const [network,setNetwork]=useState(networks[0])
 const [handle,setHandle]=useState('')
 const [filters,setFilters]=useState(filterDefault)
 const [draft,setDraft]=useState(filterDefault)
 const [showSamples,setShowSamples]=useState(true)
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const seq=useRef(0)
 function say(msg:string){clearTimeout(timer.current);setToast(msg);timer.current=setTimeout(()=>setToast(''),3500)}
 function open(m:string){setError('');setModal(m);setAdult(false);setHandle('')}
 function close(){if(!busy)open('')}
 function go(i:number){setPane(i);open('');window.scrollTo(0,0)}
 function edit(id=''){setFilm(id);open(guest?'signin':'review')}
 function login(){
   ++seq.current
   setChecking(true);setAccount(offline);open('')
   window.location.replace('/login')
 }
 function expired(response:Response){
   if(response.status===401 || response.status===409 || response.redirected || response.type==='opaqueredirect'){
     login()
     return true
   }
   return false
 }
 async function load(manual=false){
   if(guest||ended.current)return
   const n=++seq.current
   try{
    const r=await fetch('/api/taste',{cache:'no-store',redirect:'manual',headers:{'x-profile-id':profileId}})
    if(n!==seq.current || expired(r))return
    if(!r.ok)throw new Error()
    const data=await r.json() as Account
    if(n!==seq.current)return
    setMode('live');setAccount(data);setChecking(false)
    if(manual)say('Up to date')
   }catch{if(n===seq.current){setMode('error');setChecking(false);open('');setAccount(offline)}}
 }
 useEffect(()=>{
   if(guest){
     function onGuestReturn(e:PageTransitionEvent){if(e.persisted)window.location.reload()}
     window.addEventListener('pageshow',onGuestReturn)
     return ()=>window.removeEventListener('pageshow',onGuestReturn)
   }
   const prefs=readLocal(prefKey,{filters:filterDefault,hidden:[] as string[],pane:0,showSamples:true})
   if([0,1,2].includes(prefs.pane))setPane(prefs.pane)
   if(prefs.filters?.sort)setFilters(prefs.filters)
   if(Array.isArray(prefs.hidden))setHidden(prefs.hidden)
   setShowSamples(prefs.showSamples!==false)
   const saved=readLocal(trialKey,[] as string[])
   if(Array.isArray(saved))setTrials(saved)
   load()
   function sync(){
     if(document.hidden)setChecking(true)
     else load()
   }
   function signedOut(e:StorageEvent){
     if(e.key===logoutKey){
       ended.current=true
       ++seq.current;setAccount(offline);open('');setMode('signedout');setChecking(false)
     }
   }
   function restored(e:PageTransitionEvent){if(e.persisted)window.location.reload()}
   window.addEventListener('storage',signedOut)
   window.addEventListener('pageshow',restored)
   document.addEventListener('visibilitychange',sync)
   return ()=>{
     window.removeEventListener('storage',signedOut)
     window.removeEventListener('pageshow',restored)
     document.removeEventListener('visibilitychange',sync)
     clearTimeout(timer.current)
   }
 },[profileId])
 useEffect(()=>{
   if(mode==='live')storeLocal(prefKey,{pane,hidden,filters,showSamples})
 },[pane,hidden,filters,showSamples,mode,prefKey])
 async function mutate(action:string,details:any={},after?:(account:Account)=>void){
   if(guest){open('signin');return}
   if(busy || checking || mode!=='live')return
   setError('');setBusy(true)
   const n=++seq.current
   try{
      const resp=await fetch('/api/taste',{method:'POST',redirect:'manual',headers:{'content-type':'application/json','x-double-take':'1','x-profile-id':profileId},body:JSON.stringify({action,...details})})
      if(expired(resp))return
      const result=await resp.json() as Account & {error?:string}
      if(!resp.ok)throw new Error(result.error)
      if(action==='erase'){
        try{localStorage.removeItem(trialKey);localStorage.removeItem(prefKey)}catch{}
        login()
        return
      }
      if(n!==seq.current){load();return}
      setAccount(result);open('');after?.(result)
   }catch(e){setError(e instanceof Error?e.message:'Couldn’t save. Please try again.')}
   finally{setBusy(false)}
 }
 const sample=!peers.length
 const trial=(p:Peer)=>({...p,outgoing:trials.includes(p.id),incoming:trials.includes(p.id)})
 const allExamples=suggestions([]).map(trial)
 const displayExamples=suggestions(reviews).map(trial)
 const people=sample?(showSamples?displayExamples:[]):peers
 const options=people.filter(p=>!p.outgoing&&p.score!>=filters.min&&(filters.genre==='All genres'||p.takes.some(t=>filmById[t.film].genres.includes(filters.genre))))
   .sort((a,b)=>Number(b.incoming)-Number(a.incoming)||(filters.sort==='Best match'?b.score!-a.score!:b.count!-a.count!))
 const matches=options.filter(p=>!hidden.includes(p.id))
 const [restored,setRestored]=useState('')
 const current=matches.find(p=>p.id===restored)||matches[0]
 const undoId=hidden.slice().reverse().find(id=>options.some(p=>p.id===id))
 function pass(){
   if(!current)return
   setRestored('')
   setHidden(prev=>[...prev,current.id])
 }
 function undo(){
   if(!undoId)return
   setRestored(undoId);setHidden(prev=>prev.filter(id=>id!==undoId))
 }
 const chosen=peers.find(p=>p.id===focus)||displayExamples.find(p=>p.id===focus)||allExamples.find(p=>p.id===focus)
 const connections=[...peers.filter(p=>p.incoming||p.outgoing),...allExamples.filter(p=>p.outgoing)]
 const invites=peers.filter(p=>p.incoming&&!p.outgoing || p.invite&&!p.offered)
 const filtered=filters.min!==0||filters.genre!=='All genres'||filters.sort!==filterDefault.sort
 function profile(p:Peer,shortcut=false){setFocus(p.id);open(shortcut&&!p.outgoing?'connect':'profile')}
 function toggleTrial(p:Peer){
   const t=trials.includes(p.id)?trials.filter(id=>id!==p.id):[...trials,p.id]
   setTrials(t);if(!guest)storeLocal(trialKey,t)
 }
 function act(p:Peer,action:string){
   setRestored('')
   if(p.example){
    if(action==='like'){toggleTrial(p);open('success')}
    else{if(p.outgoing)toggleTrial(p);open('');say('Sample match removed')}
   }else mutate(action,{target:p.id},data=>{
      if(action==='like'&&data.peers.some(x=>x.id===p.id&&x.incoming))open('success')
      else say(({like:'Like sent',undo:'Connection removed',block:'Profile blocked',cancelExchange:'Handle withdrawn'} as Record<string,string>)[action])
   })
 }
 function like(p:Peer){
   setFocus(p.id)
   if(p.example)act(p,'like')
   else open('connect')
 }
 function status(p:Peer){
   return p.example?'Sample match':p.contact?'Handles exchanged':p.offered?'Waiting for their handle':p.invite?'Ready to exchange handles':p.incoming&&p.outgoing?'You matched':p.incoming?'Likes you':'Like sent'
 }
 function save(r:Review){
   mutate('review',r,()=>{
      setFilters(filterDefault);setHidden([])
      if(!reviews.length)open('saved')
      else say('Review saved')
   })
 }
 const navBar=<nav aria-label="Main">{nav.map(({label,icon:Icon},i)=><button key={label} aria-current={pane===i?'page':undefined} onClick={()=>go(i)}><Icon size={20}/>{label}{i===1&&invites.length>0&&<b>{invites.length}</b>}</button>)}</nav>
 if(mode==='error'||mode==='signedout')return <main className="load-error"><h1>{mode==='error'?'We couldn’t open your profile':'You’ve signed out'}</h1>{mode==='error'&&<button className="primary" onClick={()=>load()}>Try again</button>}<a href="/login">Back to sign in</a></main>
 return <div className={checking?'checking-session':''}>
 <header><div className="wrap bar">
   <button className="logo" onClick={()=>go(0)}><img src="/icon.svg" alt=""/>Double Take</button>
   {navBar}
   <div className="actions">
    <button className={guest?'secondary write':'primary write'} disabled={mode==='loading'} onClick={()=>edit()} aria-label="Add review"><Plus size={18}/><span>Add review</span></button>
    {guest?<a className="primary" href={signIn} target="_top">Sign in</a>:<button disabled={mode!=='live'} className="account" onClick={()=>open('account')} aria-label="My profile and privacy"><Avatar n={me.avatar} size={41}/><ChevronDown size={16}/></button>}
   </div>
 </div></header>
 <main className="wrap screen">
 {mode==='loading'?<div className="loading" role="status"><img src="/icon.svg" width={48} alt=""/>Opening your profile…</div>:pane===0?<section className="discovery">
 <div className="section-head">
   <h1>Find your <em>movie match</em><DrawnHeart/></h1>
   <button className={'secondary filters'+(filtered?' on':'')} onClick={()=>{setDraft(filters);open('filters')}}><SlidersHorizontal size={17}/><span>Filters</span>{filtered&&<i/>}</button>
 </div>
 {!guest&&!me.active&&<button className="notice" onClick={()=>reviews.length?open('join'):edit()}><VenetianMask size={20}/><span>{reviews.length?'Your profile is private. ':'Ready to meet someone? '}<b>{reviews.length?'Join discovery':'Review your first film'}</b></span><ChevronRight size={18}/></button>}
 {current?<div aria-live="polite">
    <MatchCard key={current.id} p={current} reviews={reviews} view={()=>profile(current)} like={()=>like(current)} pass={pass} undo={undoId?undo:undefined} busy={busy}/>
 </div>:<div className="empty"><Film/><h2>{undoId?'You’ve seen this lineup':filtered?'No matches with these filters':people.some(p=>p.outgoing)?'You’re all caught up':me.active?'No shared films yet':'Discover your first match'}</h2>
 <p>{undoId?'Bring back the last profile or revisit everyone you passed.':filtered?'Try a different genre or match score.':guest?'Revisit your sample matches or sign in to create your own profile.':'Rate more films to find people with similar taste. You’ll appear to each other when you both join discovery and review a film in common.'}</p>
 {undoId?<><button className="primary" onClick={undo}><RotateCcw size={18}/>Undo pass</button><button className="textbtn" onClick={()=>setHidden([])}>Revisit all</button></>:filtered?<button className="primary" onClick={()=>setFilters(filterDefault)}>Clear filters</button>:<>
 <button className="primary" onClick={()=>edit()}>{guest?'Get started':'Review a film'}</button>
 {connections.length>0&&<button className="textbtn" onClick={()=>go(1)}>View matches</button>}
 {sample&&!showSamples&&<button className="textbtn" onClick={()=>{setShowSamples(true);setHidden([])}}>Show sample profiles</button>}</>}</div>}
 <div className="stage-notes">
 {sample?<button onClick={()=>open('sample')}><Info size={16}/>Sample profiles</button>:<button onClick={()=>open('account')}><ShieldCheck size={17}/>Anonymous discovery</button>}
 <span/><button onClick={()=>open('how')}><CircleHelp size={16}/>How it works</button>
 </div>
 </section>:pane===1?<section className="library">
 <div className="section-head"><h1>Matches</h1>{!guest&&<button className="secondary filters" onClick={()=>load(true)}><RefreshCw size={16}/>Refresh</button>}</div>
 {connections.length?<>
 {['Likes you','Mutual matches','Likes sent','Sample matches'].map((label,index)=>{
   const list=connections.filter(p=>(p.example?3:p.incoming&&p.outgoing?1:p.incoming?0:2)===index)
   return list.length?<section className="group" key={label}><h2>{label}</h2><div className="connection-list">{list.map(p=><button key={p.id} onClick={()=>profile(p)}><Avatar n={p.avatar}/><div><h3>{p.name}</h3><small>{status(p)}</small></div><ChevronRight size={20}/></button>)}</div></section>:null
 })}
 </>:<div className="empty"><Heart/><h2>No matches yet</h2><p>Like a film profile in Discover. If you both like each other, your match will appear here.</p><button className="primary" onClick={()=>go(0)}>Discover people</button></div>}
 {guest?<a className="primary guest-prompt" href={signIn} target="_top">Sign in for real matches</a>:<p className="hint centered"><LockKeyhole size={15}/>You each decide if and when to exchange handles.</p>}
 </section>:<section className="library"><Reviews reviews={reviews} edit={edit}/></section>}
 </main>
 {modal&&<Modal key={modal} title={modal==='review'?'Review a film':'Double Take · '+modal} close={close} wide={modal==='review'&&!film}>
 {modal==='signin'&&<Welcome compact signIn={signIn}/>}
 {modal==='install'&&<><h2>Keep Double Take handy</h2>
 <div className="step"><div><Smartphone/></div><div><b>On iPhone</b><p>Open this site in Safari, tap Share, then Add to Home Screen.</p></div></div>
 <div className="step"><div><Smartphone/></div><div><b>On Android</b><p>In Chrome, open the three-dot menu, then choose Add to Home screen or Install app.</p></div></div>
 <p>Your profile follows your verified Gmail address. If asked, sign in with the same account to pick up where you left off.</p>
 <button className="primary full" onClick={()=>open('account')}>Back to profile</button></>}
 {modal==='review'&&<Editor start={film} reviews={reviews} save={save} busy={busy} remove={id=>mutate('deleteReview',{film:id},()=>say('Review removed'))}/>}
 {modal==='how'&&<How review={()=>edit()}/>}
 {modal==='filters'&&<>
   <h2>Filters</h2>
   <label>Sort by</label><div className="chips">{['Best match','Most films in common'].map(x=><button key={x} aria-pressed={draft.sort===x} onClick={()=>setDraft({...draft,sort:x})}>{x}</button>)}</div>
   <label>Match score</label><div className="chips">{[0,50,65,75,85].map(x=><button key={x} aria-pressed={draft.min===x} onClick={()=>setDraft({...draft,min:x})}>{x?x+'%+':'Any'}</button>)}</div>
   <label>Genre</label><div className="chips">{['All genres',...genres].map(x=><button key={x} aria-pressed={draft.genre===x} onClick={()=>setDraft({...draft,genre:x})}>{x}</button>)}</div>
   <div className="row spacious"><button className="secondary" onClick={()=>setDraft(filterDefault)}>Reset</button><button className="primary grow" onClick={()=>{setFilters(draft);close()}}>Apply filters</button></div>
 </>}
 {modal==='sample'&&<><h2>Sample profiles</h2><p>These are fictional movie lovers you can try connecting with. No invitation or personal information leaves the demo.</p>
 <p>{reviews.length?'These scores compare their ratings and reactions with your reviews.':'Our model compares them with a fictional film diary. Review a film to see your own scores.'} Real matches replace these profiles when available.</p>
 <button className="primary full" onClick={()=>edit()}>Review a film</button>{!guest&&<button className="textbtn full" onClick={()=>{setShowSamples(!showSamples);close()}}>{showSamples?'Hide':'Show'} sample profiles</button>}</>}
 {!guest&&modal==='account'&&<>
   <h2>My profile</h2>
   <div className="me"><Avatar n={me.avatar} size={68}/><div><h3>{me.name}</h3><small>{reviews.length} reviews · {me.active?'Discoverable':'Private'}</small></div></div>
   <label>Choose your avatar</label><div className="avatars">{characterNames.map((name,n)=><button key={n} aria-label={name} aria-pressed={me.avatar===n} onClick={()=>mutate('avatar',{avatar:n},()=>say('Avatar updated'))}><Avatar n={n} size={59}/></button>)}</div>
   <label>Film taste</label>
   {reviews.length?<div className="tags">{[...topTags(reviews,true),...topTags(reviews)].map(x=><span key={x}>{x}</span>)}</div>:<p>Your reviews will shape your taste profile.</p>}
   <div className="privacy"><ShieldCheck/><div><b>{me.active?'Anonymous discovery is on':'Only you can see your reviews'}</b><p>Shared films, ratings and reactions are visible to matches when you opt in. Your name, photo, email and review text stay off your profile.</p></div></div>
   {me.active?<button className="secondary full" onClick={()=>open('pause')}>Pause discovery</button>:<button className="primary full" onClick={()=>reviews.length?open('join'):edit()}>{reviews.length?'Join discovery':'Review your first film'}</button>}
   <button className="secondary full" onClick={()=>open('install')}><Smartphone size={18}/>Add to home screen</button>
   <SignOut path={signOut}/>
   <button className="textbtn full danger" onClick={()=>open('erase')}>Delete my data</button>
 </>}
 {(modal==='join'||modal==='saved')&&<>
   <div className="stamp">{modal==='saved'?<Check/>:<VenetianMask/>}</div>
   <h2>{modal==='saved'?'Review saved':'Join discovery'}</h2>
   <p>Join as <b>{me.name}</b> to meet other adults through your reviews. You’ll see real matches when another member has a film in common.</p>
   <p className="hint"><LockKeyhole size={16}/>Only your alias, avatar and ratings and reactions on shared films are visible. Your written notes stay private.</p>
   <label className="consent"><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)}/>I’m 18 or older and want to be discoverable.</label>
   <button className="primary full" disabled={!adult||busy} onClick={()=>mutate('join',{adult},()=>{setShowSamples(false);go(0);say('Discovery is on')})}>Join anonymous discovery</button>
   <button className="textbtn full" onClick={()=>{setShowSamples(true);go(0)}}>Stay private</button>
 </>}
 {(modal==='pause'||modal==='erase')&&<><h2>{modal==='pause'?'Pause discovery?':'Delete your data?'}</h2><p>{modal==='pause'?'This hides your profile and removes invitations, connections and shared handles. Your reviews will stay private.':'Your reviews, profile, and connections will be permanently removed. A fresh private alias will be created.'} Previously seen handles can’t be recalled.</p>
 <div className="row"><button className="secondary" onClick={close}>Cancel</button><button className="primary grow" disabled={busy} onClick={()=>mutate(modal,{},()=>{go(0);say('Discovery paused')})}>{modal==='pause'?'Pause discovery':'Delete my data'}</button></div></>}
 {chosen&&<MatchModal {...{chosen,modal,reviews,open,act,status,go,handle,setHandle,network,setNetwork,busy,mutate,guest,myAvatar:me.avatar}}/>}
 {!chosen&&['profile','connect','exchange','block','undo'].includes(modal)&&<p>This profile is no longer available.</p>}
 {error&&<p role="alert" className="warning">{error}</p>}
 </Modal>}
 {toast&&<div className="toast" role="status">{toast}</div>}
 </div>
}


type MatchProps={
 guest:boolean,myAvatar:number,chosen:Peer,modal:string,reviews:Review[],open:(m:string)=>void,act:(p:Peer,action:string)=>void,
 status:(p:Peer)=>string,go:(page:number)=>void,handle:string,setHandle:(s:string)=>void,
 network:string,setNetwork:(s:string)=>void,busy:boolean,
 mutate:(action:string,details:any,after?:(account:Account)=>void)=>void
}
function MatchModal({chosen:p,modal,reviews,open,act,status,go,handle,setHandle,network,setNetwork,busy,mutate,guest,myAvatar}:MatchProps){
 const matched=p.incoming&&p.outgoing
 const shared=overlap(reviews,p.takes)
 const sampleTag=p.example?<span className="demo">Sample profile</span>:null
 if(modal==='connect')return <>
  <Avatar n={p.avatar} size={72}/><h2 className="offset">{p.incoming?'Like back and match with':'Like'} {p.name}?</h2>
  {p.example?<p>This is a fictional profile. Try a mutual match to see how introductions work. No one will be contacted.</p>:
  <p>{p.incoming?'They’d like to connect. Accept to make it mutual.':'Send an invitation under your alias. They’ll have to accept before you can offer to exchange handles.'}</p>}
  <p className="hint"><LockKeyhole size={16}/>No personal information is shared when you connect.</p>
  <button className="primary full" disabled={busy} onClick={()=>act(p,'like')}><Heart size={19}/>{p.example?'Try a sample match':p.incoming?'Like back':'Send like'}</button>
  <button className="textbtn full" onClick={()=>open('profile')}>View profile</button>
 </>
 if(modal==='success')return <>
  <div className="paired"><Avatar n={myAvatar} size={92}/><Avatar n={p.avatar} size={92}/><span><Heart size={27} fill="currentColor"/></span></div><h2>It’s a match!</h2>{sampleTag}
  <p>{p.example?'This is a preview of a mutual like. No one has been contacted.':<>You and <b>{p.name}</b> both chose to connect. You’re still anonymous.</>}</p>
  <Opener p={p}/><div className="privacy"><LockKeyhole/><div><b>What happens next?</b><p>Each person can offer a social handle. Neither sees the other’s handle until both opt in. Then you can talk outside Double Take.</p></div></div>
  {!p.example&&<button className="primary full" onClick={()=>open('exchange')}>Offer my handle</button>}
  {guest&&<button className="primary full" onClick={()=>open('signin')}>Sign in for real matches</button>}
  <button className={!guest&&p.example?'primary full':'textbtn full'} onClick={()=>go(1)}>View connections</button>
 </>
 if(modal==='exchange'&&matched&&!p.example)return <>
  <h2>Exchange handles</h2>
  <p>Offer one social handle to {p.name}. Choose an account that keeps your identity private.</p>
  <div className="chips">{networks.map(x=><button key={x} aria-pressed={network===x} onClick={()=>setNetwork(x)}>{x}</button>)}</div>
  <label htmlFor="handle">Your {network} handle</label>
  <input id="handle" value={handle} onChange={e=>setHandle(e.target.value.replace(/^@/,''))} maxLength={32} autoCapitalize="none" autoComplete="off" placeholder="@your_handle"/>
  <p className="hint"><LockKeyhole size={16}/>{p.invite?'They have already agreed. Both handles will become visible immediately when you agree.':'Only this person can see your handle, and only once they reciprocate. You can withdraw before then.'}</p>
  <button className="primary full" disabled={!handle.trim()||busy} onClick={()=>mutate('exchange',{target:p.id,network,handle:handle.trim()},()=>open('profile'))}>{p.invite?'Agree and reveal both handles':'Agree to exchange'}</button>
 </>
 if(modal==='block'||modal==='undo')return <>
  <h2>{modal==='block'?'Block this profile?':'Remove invitation or connection?'}</h2>
  <p>{modal==='block'?'This profile will disappear from your matches. ':''}Your connection and any handle offers will be removed. Previously seen handles can’t be recalled.</p>
  <div className="row"><button className="secondary" onClick={()=>open('profile')}>Cancel</button><button className="primary grow" disabled={busy} onClick={()=>act(p,modal)}>{modal==='block'?'Block':'Remove'}</button></div>
 </>
 if(modal!=='profile')return null
 return <>
  <div className="me person"><Avatar n={p.avatar} size={68}/><div><h2>{p.name}</h2><small>{common(p.count!)}{p.example?' · Sample profile':''}</small></div></div>
  <div className="why"><Score score={p.score}/><div><b>Taste match</b><p>{p.example&&!shared.length?'Based on a sample diary. Review a film to compare your own taste.':'Estimated chance you’ll rate another film within one star of each other.'}</p></div></div>
  <details className="explain">
   <summary>How is this score calculated?</summary>
   {shared.length>0&&<p>You rated {shared.filter(t=>Math.abs(t.rating-reviews.find(r=>r.film===t.film)!.rating)<=1).length} of {shared.length} shared {shared.length===1?'film':'films'} within one star of each other.</p>}
   <p>We use a machine learning model trained on 50,000 simulated pairs. It compares ratings and selected reactions on shared films. Your written reviews stay private.</p>
   <p>The score estimates film taste only. It hasn’t been validated with real members yet.</p>
  </details>
  {matched&&<div className="privacy"><Heart/><div><b>{status(p)}</b>
   {p.example?<p>In a real match you can each offer to exchange a handle. Contact sharing is disabled for samples.</p>:
   p.contact?<p>Continue outside the app with <strong>{p.contact}</strong>. They can see your handle too.</p>:
   <p>{p.offered?'Your handle stays hidden until they agree to share theirs.':'Share a social handle only if you’re ready. Both of you must agree.'}</p>}
  {!p.example&&<button className="textbtn" disabled={busy} onClick={()=>p.offered?act(p,'cancelExchange'):open('exchange')}>{p.offered?'Withdraw my handle':'Exchange handles'}</button>}</div></div>}
  {matched&&<Opener p={p}/>}
  <label>{shared.length?'Films in common':'Sample reviews'}</label>
  <div className="compare">{(shared.length?shared:p.takes.slice(0,4)).map(t=>{
   const mine=reviews.find(r=>r.film===t.film)
   return <div key={t.film}><Poster film={t.film}/><div><b>{filmById[t.film].title}</b><div className="ratings"><Stars rating={t.rating}/>{mine&&<small>You rated it {mine.rating}/5</small>}</div><small>{t.tags.join(' · ')}</small></div></div>
  })}</div>
  {!p.outgoing&&<button className="primary full" onClick={()=>open('connect')}><Heart size={18}/>{p.incoming?'Like back':'Like'}</button>}
  {(p.outgoing||p.incoming)&&<button className="secondary full" onClick={()=>open('undo')}>{matched?'Remove connection':p.outgoing?'Withdraw invitation':'Decline invitation'}</button>}
  {!p.example&&<button className="textbtn danger full" onClick={()=>open('block')}><Ban size={15}/>Block profile</button>}
 </>
}
