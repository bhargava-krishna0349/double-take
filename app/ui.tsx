'use client'
import {useState,useEffect,useRef,type ReactNode} from 'react'
import {X,Search,Check,Star,LockKeyhole,Trash2,PenLine,ChevronLeft,Heart,Clapperboard,ShieldCheck,Film as FilmIcon,VenetianMask,Handshake} from 'lucide-react'
import {films,filmById,topTags,reactions,type Review,type Film} from './domain'
import {Stars} from './art'
export function Poster({film,priority=false}:{film:string,priority?:boolean}){
 return <img draggable={false} className="poster" alt={filmById[film].title} title={filmById[film].title} src={'/posters/'+film+'.jpg'} loading={priority?'eager':'lazy'}/>
}
export function Modal({children,close,title,wide=false}:{children:ReactNode,close:()=>void,title:string,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
   const dlg=ref.current!
   dlg.showModal()
   const saved=document.body.style.overflow
   document.body.style.overflow='hidden'
   return ()=>{dlg.close();document.body.style.overflow=saved}
 },[])
 return <dialog ref={ref} className={wide?'wide':''} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current) close()}}>
  <div className="sheet"><button className="close round" onClick={close} aria-label="Close"><X size={20}/></button>{children}</div>
 </dialog>
}
export function Score({score}:{score?:number}){
 return <span className="score" title="Taste compatibility"><Heart aria-hidden="true" size={15} fill="currentColor" strokeWidth={2.5}/>{score}%</span>
}
export const common=(n:number)=>n+' film'+(n===1?'':'s')+' in common'
export function Editor({reviews,start,save,remove,busy}:{reviews:Review[],start:string,save:(r:Review)=>void,remove:(id:string)=>void,busy:boolean}){
 const [query,setQuery]=useState('')
 const [id,setId]=useState(start)
 const film=filmById[id]
 const [rating,setRating]=useState(reviews.find(r=>r.film===start)?.rating||0)
 const [tags,setTags]=useState(reviews.find(r=>r.film===start)?.tags||[])
 const [note,setNote]=useState(reviews.find(r=>r.film===start)?.note||'')
 const [confirm,setConfirm]=useState(false)
 const existing=reviews.some(t=>t.film===id)
 function select(f:Film){
   const r=reviews.find(r=>r.film===f.id)
   setId(f.id);setRating(r?.rating||0);setTags(r?.tags||[]);setNote(r?.note||'');setConfirm(false)
 }
 const norm=(x:string)=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
 const results=films.filter(f=>norm([f.title,f.director,f.year,...f.genres].join(' ')).includes(norm(query)))
 return film?<div className="editor">
   <h2>{existing?'Edit review':'Review a film'}</h2>
   <div className="film-title"><Poster film={id}/><div><h3>{film.title} <small>{film.year}</small></h3><span>{film.director}</span>
   {!start&&<button className="textbtn" onClick={()=>setId('')}><ChevronLeft size={16}/>Change film</button>}</div></div>
   <label>Your rating</label>
   <div className="rate">{[1,2,3,4,5].map(i=><button key={i} aria-label={i+' stars'} aria-pressed={rating===i} onClick={()=>setRating(rating===i?i-.5:i)}><StarsOne i={i} rating={rating}/></button>)}
   <span>{rating?rating+' / 5':'Tap twice for ½'}</span></div>
   <label>How did it feel? <small>Pick up to 3</small></label>
   <div className="chips">{reactions.map(t=><button key={t} aria-pressed={tags.includes(t)} disabled={tags.length>=3&&!tags.includes(t)} onClick={()=>setTags(tags.includes(t)?tags.filter(x=>x!==t):[...tags,t])}>{t}</button>)}</div>
   <label htmlFor="note">Your review <small>Optional</small></label>
   <textarea id="note" maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="What stayed with you after the credits?"/>
   <p className="hint"><LockKeyhole size={15}/>Only you can read this. Matches see ratings and reactions on shared films.</p>
   {confirm?<div className="warning">Delete this review? Matches with no other shared films will be removed.<div className="row"><button className="secondary" onClick={()=>setConfirm(false)}>Cancel</button><button className="primary" onClick={()=>remove(id)}>Delete</button></div></div>:
   <div className="row">{existing&&<button className="round" aria-label="Delete review" onClick={()=>setConfirm(true)}><Trash2 size={19}/></button>}<button disabled={!rating||busy} className="primary grow" onClick={()=>save({film:id,rating,tags,note})}>{busy?'Saving…':'Save review'}</button></div>}
 </div>:<>
   <h2>Review a film</h2>
   <div className="search"><Search size={20}/><input type="search" autoFocus placeholder="Search films, directors or genres" aria-label="Search films" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="results-count">{query?results.length+' result'+(results.length===1?'':'s'):'Browse all '+films.length+' films'}</div>
   <div className="film-picker">{results.map(f=><button key={f.id} onClick={()=>select(f)}><Poster film={f.id}/><span>{f.title}</span><small>{f.year}{reviews.some(t=>t.film===f.id)&&<Check size={14}/>}</small></button>)}</div>
   {!results.length&&<p>That title isn’t in the catalog yet. Try another film or director.</p>}
 </>
}
function StarsOne({i,rating}:{i:number,rating:number}){
 return <span className="bigstar"><Star size={35} fill="currentColor"/><i style={{width:rating>=i?'100%':rating===i-0.5?'50%':'0%'}}><Star size={35} fill="currentColor"/></i></span>
}
export function Reviews({reviews,edit}:{reviews:Review[],edit:(id:string)=>void}){
 const list=topTags(reviews,true)
 return <>
  <div className="section-head"><h1>My reviews</h1><span className="muted">{reviews.length} {reviews.length===1?'film':'films'}</span></div>
  {!reviews.length?<div className="empty"><Clapperboard/><h2>Your first review starts here</h2><p>Rate a film and choose how it made you feel to start building your anonymous taste profile.</p><button className="primary" onClick={()=>edit('')}>Review a film</button></div>:<>
   <div className="taste"><FilmIcon size={22}/><b>Your taste</b><div className="tags">{list.concat(topTags(reviews).slice(0,2)).map(t=><span key={t}>{t}</span>)}</div></div>
   <div className="review-list">{reviews.map(r=><button key={r.film} className="review" onClick={()=>edit(r.film)}>
   <Poster film={r.film}/><div><h3>{filmById[r.film].title}</h3><Stars rating={r.rating}/><p>{r.tags.join(' · ')}</p>{r.note&&<small><LockKeyhole size={13}/> {r.note}</small>}</div><PenLine size={18}/></button>)}</div>
  </>}
 </>
}
export function How({review}:{review:()=>void}){
 return <><h2>How it works</h2>
 {[
  [Clapperboard,'Review films','Rate a movie and pick up to three reactions. Write as much or as little as you like. The text stays private.'],
  [VenetianMask,'Discover anonymously','Opt in if you’re 18 or older. Other members see your alias, illustrated avatar and ratings and reactions for films you both reviewed.'],
  [Heart,'Compare your tastes','Our model compares star ratings and reactions to estimate the chance you’ll rate another movie within one star of each other. It learned from simulated reviews. Real-world accuracy is unknown.'],
  [Handshake,'Connect by mutual choice','You both choose Like. Then you can each offer a social handle. Both must opt in before either handle is shown. Continue elsewhere at your own pace.']
 ].map(([Icon,t,body]:any)=><div className="step" key={t}><div><Icon size={21}/></div><div><b>{t}</b><p>{body}</p></div></div>)}
 <p className="hint"><ShieldCheck size={18}/>Sample profiles are fictional and use a sample diary until you review a film. They can’t receive your information.</p>
 <button className="primary full" onClick={review}>Review a film</button></>
}

