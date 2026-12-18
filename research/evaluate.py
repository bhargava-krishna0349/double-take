"""Offline research comparison for a user-supplied MovieLens 1M ZIP.
Run python evaluate.py path/to/ratings.zip in this directory. No source rows
or member identifiers are written. See the terms at https://files.grouplens.org/datasets/movielens/ml-1m-README.txt
"""
from collections import defaultdict
from itertools import combinations
from pathlib import Path
from zipfile import ZipFile
import sys, json, random, re, math
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score, log_loss, brier_score_loss
from scipy.special import expit

root=Path(__file__).resolve().parent
old=json.loads((root/'synthetic-model.json').read_text())
rng=random.Random(71631)
data=defaultdict(dict)
with ZipFile(sys.argv[1]) as z:
    def read(name):
        entry,=[n for n in z.namelist() if n.split('/')[-1]==name]
        return z.open(entry)
    adults={int(fields[0]) for line in read('users.dat') if (fields:=line.strip().split(b'::'))[2] in {b'18',b'25',b'35',b'45',b'50',b'56'}}
    movies={int(k):title for k,title,_ in (row.decode('latin1').strip().split('::') for row in read('movies.dat'))}
    total=0
    for line in read('ratings.dat'):
        user,movie,rating,time=map(int,line.strip().split(b'::'))
        total+=1
        if user not in adults:continue
        assert movie in movies and 1<=rating<=5 and movie not in data[user]
        data[user][movie]=(rating,time)
    assert total==1000209 and len(movies)==3883 and set(data)==adults
def title_norm(s):
    return re.sub(r'[^a-z0-9]','',s.lower())
by_title={}
for mid,text in movies.items():
    title,year=text[:-1].rsplit(' (',1)
    for art in ('The','An','A'):
        if title.endswith(', '+art):title=art+' '+title[:-len(art)-2]
    by_title[title_norm(title),year]=mid
catalog=json.loads((root/'catalog.json').read_text())
matched={f['title']:by_title[title_norm(f['title']),str(f['year'])] for f in catalog if (title_norm(f['title']),str(f['year'])) in by_title}
assert len(matched)==7
catalog_ids=set(matched.values())
profiles=sorted(adults)
rng.shuffle(profiles)
cut=int(.8*len(profiles))
train,test=profiles[:cut],profiles[cut:]
assert not set(train)&set(test)
def features(a,b):
    common=a.keys()&b.keys()
    if len(common)<2:return
    def start(f):return min(a[f][1],b[f][1])
    # Hold out the film with the latest first rating between the two users.
    target=max(common,key=lambda f:(start(f),-f))
    cutoff=start(target)
    # Strictly earlier for both people. Exclude target and timestamp ties.
    history=[f for f in common if max(a[f][1],b[f][1])<cutoff]
    n=len(history)
    if not n:return
    gaps=[a[f][0]-b[f][0] for f in history]
    gap=sum(map(abs,gaps))/n
    within=sum(abs(x)<=1 for x in gaps)/n
    exact=gaps.count(0)/n
    bias=abs(sum(gaps))/n
    evidence=math.log1p(min(n,old['historyCap']))
    inputs=[gap,within,exact,bias,0.,0.,evidence,gap*evidence,within*evidence,0.]
    label=int(abs(a[target][0]-b[target][0])<=1)
    return inputs,label,n
def make_pairs(population,size):
    # Sample unordered pairs without repetition, then keep only those with
    # sufficient dated history. Never sample between training and test users.
    used=set()
    rows=[]
    while len(rows)<size and len(used)<len(population)*(len(population)-1)//2:
        i,j=sorted(rng.sample(population,2))
        k=i*10000+j
        if k in used:continue
        used.add(k)
        result=features(data[i],data[j])
        if result:rows.append(result)
        if len(used)>=500000:break
    X,y,n=map(np.array,zip(*rows))
    print('Profiles',len(population),'pairs examined',len(used),'eligible used',len(rows),flush=True)
    return X,y,n
X,y,n=make_pairs(train,50000)
Z,t,m=make_pairs(test,10000)
model=make_pipeline(StandardScaler(),LogisticRegression(C=.25,max_iter=500,tol=1e-8))
model.fit(X,y)
keys=['meanGap','withinOne','exact','biasGap','tagAgreement','tagCoverage','evidence','gapEvidence','withinEvidence','tagEvidence']
assert set(keys)==set(old['weights'])
preds={'baseRate':np.full(len(t),y.mean()),'current':expit(Z@np.array([old['weights'][k] for k in keys])+old['intercept']),'research':model.predict_proba(Z)[:,1]}
def evaluate(mask):
    truth=t[mask]
    result={'pairs':len(truth),'agreement':round(float(truth.mean()),5)}
    for name,probs in preds.items():
        p=probs[mask]
        result[name]=dict(meanPrediction=round(float(p.mean()),5),brier=round(float(brier_score_loss(truth,p)),5),logLoss=round(float(log_loss(truth,p)),5),rocAuc=round(float(roc_auc_score(truth,p)),5))
    return result
output=dict(records=total,adultRatings=sum(map(len,data.values())),reviewers=len(data),trainingPeople=len(train),testPeople=len(test),
            matchedCatalog=list(matched),catalogSize=len(catalog),catalogRatings=sum(len(a.keys()&catalog_ids) for a in data.values()),
            trainPairs=len(y),test=evaluate(m>0),oneFilm=evaluate(m==1),twoToFour=evaluate((m>1)&(m<=4)),fiveOrMore=evaluate(m>=5))
text=json.dumps(output,indent=2)
(root/'results.json').write_text(text+'\n')
print(text)
