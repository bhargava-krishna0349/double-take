import {scoreFilms} from '../ml/predict'
import catalog from '../films.json'
export type Film = typeof catalog[number]
export const films:Film[]=catalog
export const filmById: Record<string,Film>=Object.fromEntries(films.map(f=>[f.id,f]))
export const reactions=['Moving','Dreamy','Bittersweet','Funny','Thrilling','Beautiful','Thoughtful','Comforting','Unsettling','Romantic','Surprising','Slow']
export type Take={film:string,rating:number,tags:string[]}
export type Review=Take & {note:string}
export type User={name:string, avatar:number, active:boolean}
export type Peer={id:string, name:string, avatar:number, takes:Take[], quote?:string, example?:boolean, score?:number, count?:number, outgoing?:boolean, incoming?:boolean, invite?:boolean, offered?:boolean, contact?:string}
export type Account={me:User,reviews:Review[],peers:Peer[]}
export const offline:Account={me:{name:"ReelDreamer",avatar:6,active:false},reviews:[],peers:[]}
export const networks=["Telegram","Instagram","Discord"]
export function topTags(takes:Take[],genres=false) {
 const counts=new Map<string,number>()
 for(const t of takes){
    for(const tag of (genres?filmById[t.film].genres:t.tags))counts.set(tag,(counts.get(tag)||0)+1)
 }
 return [...counts.keys()].sort((a,b)=>counts.get(b)!-counts.get(a)!).slice(0,3)
}
export function overlap(a:Take[],b:Take[]){
 return b.filter(x=>a.some(y=>y.film===x.film))
}
export const compatibility=scoreFilms

// Fictional diary to demonstrate the exact same prediction path before the
// first personal review. Never copied to the user's diary or used in training.
const demoDiary:Take[]=[
 ['past-lives',5,'Bittersweet Moving'],['before-sunrise',4.5,'Bittersweet Romantic'],
 ['la-la-land',5,'Moving Romantic'],['her',4.5,'Bittersweet Moving'],
 ['before-sunset',5,'Romantic'],['eternal-sunshine',5,'Bittersweet Moving'],
 ['lost-in-translation',4.5,'Bittersweet Dreamy'],['lady-bird',4.5,'Moving'],
 ['little-women',5,'Romantic Moving'],['amelie',4,'Romantic Comforting'],
 ['fallen-angels',5,'Dreamy Beautiful'],['in-the-mood-for-love',5,'Dreamy Bittersweet'],
 ['chungking-express',5,'Beautiful Unsettling'],['decision-to-leave',4.5,'Beautiful Unsettling'],
 ['the-handmaiden',4.5,'Unsettling Beautiful'],['parasite',5,'Thrilling Unsettling'],
 ['interstellar',5,'Moving Thrilling'],['arrival',4.5,'Moving Thoughtful'],
 ['dune',4.5,'Beautiful Thoughtful'],['blade-runner-2049',4,'Dreamy Thoughtful'],
 ['inception',5,'Thrilling Thoughtful'],['oppenheimer',4,'Thoughtful Unsettling'],
 ['dune-part-two',5,'Thrilling Beautiful'],['dark-knight',4,'Moving Thoughtful'],
 ['grand-budapest-hotel',4,'Funny Beautiful'],['fantastic-mr-fox',4,'Funny'],
 ['spirited-away',4.5,'Moving Beautiful'],['your-name',4,'Moving Romantic'],
 ['whiplash',3.5,'Unsettling'],['perfect-days',4.5,'Comforting Thoughtful'],
 ['get-out',4,'Surprising'],['black-swan',3.5,'Unsettling'],['pulp-fiction',4,'Funny'],
 ['everything-everywhere',3.5,'Moving Surprising'],['the-truman-show',4,'Thoughtful'],
 ['three-idiots',4,'Funny'],['rrr',4,'Thrilling'],['the-lunchbox',4.5,'Bittersweet']
].map(([film,rating,tags])=>({film:String(film),rating:Number(rating),tags:String(tags).split(' ')}))

export const examples:Peer[]=[
 ['FrameByFrame',0,'past-lives before-sunrise la-la-land her before-sunset eternal-sunshine lost-in-translation pride-and-prejudice lady-bird in-the-mood-for-love little-women amelie','Bittersweet Moving Romantic','Some movies feel like a memory you never had. This is one of them.'],
 ['NeonNoir',1,'fallen-angels in-the-mood-for-love chungking-express lost-in-translation decision-to-leave the-handmaiden parasite her blade-runner-2049','Dreamy Beautiful Unsettling','I want to wander through this version of Hong Kong until the sun comes up.'],
 ['CosmicCut',2,'interstellar dune arrival blade-runner-2049 inception oppenheimer dune-part-two dark-knight','Moving Thrilling Thoughtful','Came for the black hole, left thinking about every hour I’ve ever spent with my dad.'],
 ['VelvetCurtain',3,'grand-budapest-hotel fantastic-mr-fox moonrise-kingdom amelie barbie lady-bird little-women','Funny Comforting Beautiful','I’d check in for the wallpaper alone. And stay for the pastries.'],
 ['CloudCinema',4,'spirited-away my-neighbor-totoro howls-moving-castle your-name fantastic-mr-fox amelie','Dreamy Comforting Moving','That train ride across the water. I could sit there for hours.'],
 ['LastShowing',5,'whiplash parasite her interstellar inception','Thrilling Surprising Unsettling','The final ten minutes are one long held breath.'],
 ['SlowCinema',7,'aftersun perfect-days moonlight portrait-of-a-lady-on-fire the-lunchbox frances-ha','Moving Bittersweet Beautiful','All those little moments add up to something enormous.'],
 ['NightFlicks',5,'get-out midsommar the-shining black-swan memories-of-murder pulp-fiction','Thrilling Unsettling Surprising','That teacup will haunt me.'],
 ['WideScreen',6,'everything-everywhere spider-verse the-truman-show good-will-hunting almost-famous sing-street','Funny Surprising Moving','Never imagined two rocks could make me cry.'],
 ['ReelMagic',4,'three-idiots rrr zindagi-na-milegi-dobara dil-chahta-hai the-lunchbox','Funny Comforting Moving','Somehow even better when you watch it with old friends.'],
].map(([name,avatar,ids,tags,quote],i)=>({
 id:'example'+i,name:String(name),avatar:Number(avatar),example:true,quote:String(quote),
 takes:String(ids).split(' ').filter(id=>filmById[id]).map((film,j)=>({film,rating:[5,4.5,5,4,4.5][j%5],tags:String(tags).split(' ').filter((_,k)=>k!==2-j%3)}))
}))
export function suggestions(reviews:Review[]){
 const diary=reviews.length?reviews:demoDiary
 return examples.map(p=>{
  const shared=overlap(diary,p.takes)
  return {...p,count:shared.length,score:compatibility(diary,p.takes)}
 }).filter(p=>p.count>0)
}
