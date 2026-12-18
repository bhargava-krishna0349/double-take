import { Star } from 'lucide-react'

export const characterNames=['Ghost','Cat','Astronaut','Fox','Rabbit','Raven','Popcorn','Bear']
export function Artwork({n}:{n:number}){
 const sprite=n<4?1:2
 return <span aria-hidden="true" className="artwork">
  <img src={'/cast'+sprite+'.webp'} alt="" draggable={false} style={{left:n%2?'-100%':'0',top:n%4>=2?'-100%':'0'}}/>
 </span>
}
export function Avatar({n,size=54}:{n:number,size?:number}){
 return <span className="avatar" style={{width:size,height:size}}><Artwork n={n}/></span>
}
export function DrawnHeart(){
 return <svg viewBox="0 0 75 68" className="doodle" aria-hidden="true"><path d="M33 62C20 49 -2 19 9 9 20 0 31 19 33 30 45 6 67 -1 68 12 70 26 47 46 30 61" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
export function Stars({rating,size=16}:{rating:number,size?:number}){
 return <span className="starrow" aria-label={rating+' out of 5 stars'}>{[1,2,3,4,5].map(i=><span key={i} style={{width:size,height:size}}><Star size={size} fill="currentColor"/><i style={{width:rating>=i?'100%':rating===i-0.5?'50%':'0%'}}><Star size={size} fill="currentColor"/></i></span>)}</span>
}

