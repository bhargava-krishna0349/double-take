import model from './model.json'
import type {Take} from '../app/domain'

/** Only overlapping film IDs, star ratings and selected reactions enter inference. */
export function scoreFilms(a:Take[], b:Take[]){
 const byFilm=new Map(a.map(t=>[t.film,t]))
 let count=0, gap=0, bias=0, within=0, exact=0, tagged=0, agreement=0
 for(const right of b){
   const left=byFilm.get(right.film)
   if(!left)continue
   count++
   const diff=left.rating-right.rating
   bias+=diff
   gap+=Math.abs(diff)
   if(!diff)exact++
   if(Math.abs(diff)<=1)within++
   if(left.tags.length && right.tags.length){
     tagged++
     const shared=left.tags.filter(t=>right.tags.includes(t)).length
     agreement+=shared/Math.max(left.tags.length,right.tags.length)-.4
   }
 }
 if(!count)return 0
 const evidence=Math.log1p(Math.min(count,model.historyCap))
 const meanGap=gap/count, withinOne=within/count, tagAgreement=agreement/Math.max(1,tagged)
 const features:Record<keyof typeof model.weights,number>={
    meanGap,withinOne,exact:exact/count,biasGap:Math.abs(bias/count),tagAgreement,tagCoverage:tagged/count,
    evidence,gapEvidence:meanGap*evidence,withinEvidence:withinOne*evidence,tagEvidence:tagAgreement*evidence
 }
 const keys=Object.keys(model.weights) as (keyof typeof model.weights)[]
 const logit=keys.reduce((sum,k)=>sum+features[k]*model.weights[k],model.intercept)
 return Math.round(100/(1+Math.exp(-logit)))
}
