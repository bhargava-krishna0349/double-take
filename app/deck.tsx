'use client'
import {useRef,useState,type PointerEvent} from 'react'
import {ChevronRight,Heart,RotateCcw,Film,X,Info} from 'lucide-react'
import {Artwork,Stars} from './art'
import {filmById,topTags,overlap,type Peer,type Review} from './domain'
import {Poster,common} from './ui'

type Props={p:Peer,reviews:Review[],view:()=>void,pass:()=>void,like:()=>void,undo?:()=>void,busy:boolean}
export function swipeChoice(dx:number,width:number){
 if(Math.abs(dx)<=Math.min(100,width*.23))return 'stay'
 return dx>0?'like':'pass'
}
export function MatchCard({p,reviews,view,pass,like,undo,busy}:Props){
 const shared=overlap(reviews,p.takes)
 const films=shared.length?shared:p.takes
 const first=films[0]
 const match=reviews.find(r=>r.film===first.film)
 const [drag,setDrag]=useState(0)
 const start=useRef<{x:number,y:number}|null>(null)
 const preventTap=useRef(false)
 function down(e:PointerEvent<HTMLElement>){
  if(!e.isPrimary||busy||e.button!==0)return
  preventTap.current=false
  if((e.target as HTMLElement).closest('.decisions'))return
  start.current={x:e.clientX,y:e.clientY}
 }
 function move(e:PointerEvent<HTMLElement>){
  if(!e.isPrimary||!start.current)return
  const d=e.clientX-start.current.x
  if(!preventTap.current && Math.abs(e.clientY-start.current.y)>Math.abs(d)+6){start.current=null;return}
  if(Math.abs(d)>8){
   preventTap.current=true
   e.currentTarget.setPointerCapture(e.pointerId)
  }
  if(preventTap.current)setDrag(d)
 }
 function up(e:PointerEvent<HTMLElement>){
  if(!e.isPrimary||!start.current)return
  const d=e.clientX-start.current.x
  start.current=null;setDrag(0)
  if(busy||!preventTap.current)return
  const choice=swipeChoice(d,e.currentTarget.clientWidth)
  if(choice==='like')like()
  if(choice==='pass')pass()
 }
 const same=match?.tags.filter(t=>first.tags.includes(t))||[]
 const quote=first.film===p.takes[0].film?p.quote:undefined
 return <article className={'feature'+(drag?' dragging':'')} aria-label={p.name+'’s film profile'}
  onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{start.current=null;setDrag(0)}}
  onClickCapture={e=>{if(preventTap.current&&e.detail){e.preventDefault();e.stopPropagation();preventTap.current=false}}}
  style={drag?{transform:'translateX('+drag*.62+'px) rotate('+Math.max(-8,Math.min(8,drag*.027))+'deg)'}:undefined}>
  <button className="portrait" onClick={view} aria-label={'View '+p.name+'’s profile'}>
   <Artwork n={p.avatar}/>
   <span className="match-percent"><Heart size={17} fill="currentColor"/>{p.score}% taste match</span>
   {p.example&&<span className="example-label">Sample</span>}
   <span className="portrait-copy">
    <strong>{p.name}<Info size={21}/></strong>
    <span className="pills">{topTags(films,true).map(x=><span key={x}>{x}</span>)}</span>
   </span>
  </button>
  <div className="film-side">
   <button className="shared" onClick={view}><Film size={20}/><b>{common(p.count!)}</b><ChevronRight size={20}/></button>
   <button className={'shelf size-'+Math.min(films.length,3)} onClick={view} aria-label="Compare film ratings">
    {films.slice(0,3).map(f=><Poster key={f.film} film={f.film} priority/>)}
    {films.length===1&&<span className="single-film"><strong>{filmById[first.film].title}</strong><span>{filmById[first.film].director} · {filmById[first.film].year}</span>{match&&<span>Your rating <Stars rating={match.rating}/></span>}</span>}
   </button>
   <button className="take" onClick={view}>
    <span className="review-heading"><Stars rating={first.rating} size={17}/><span>on <b>{filmById[first.film].title}</b></span></span>
    {quote?<q>{quote}</q>:<span className="take-detail">{same.length?'You both felt it was '+same.map(s=>s.toLowerCase()).join(' and ')+'.':first.tags.length?'Their take · '+first.tags.join(' · '):'You both reviewed this film.'} <span>Compare ratings</span></span>}
   </button>
   <div className="decisions">
    <button aria-label="Undo last pass" title="Undo last pass" disabled={busy||!undo} onClick={undo} className="rewind"><RotateCcw size={20}/></button>
    <button disabled={busy} onClick={pass} className="pass"><X size={22}/>Pass</button>
    <button disabled={busy} onClick={like} className="like"><Heart size={20} fill="currentColor"/>{p.incoming?'Like back':'Like'}</button>
   </div>
  </div>
  {Math.abs(drag)>50&&<div className={'swipe-intent '+(drag>0?'yes':'no')}>{drag>0?'LIKE':'PASS'}</div>}
 </article>
}

export function Opener({p}:{p:Peer}){
 const t=p.takes[0]
 const movie=filmById[t.film]
 const prompt=movie.genres.includes('Romance')?'Would you have changed the ending of '+movie.title+'?':movie.genres.includes('Sci-Fi')?'Would you want to live in the world of '+movie.title+'?':'Which scene in '+movie.title+' would you love to watch again for the first time?'
 return <aside className="starter"><b>Conversation starter</b><p>{prompt}</p></aside>
}
