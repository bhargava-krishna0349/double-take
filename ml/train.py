"""Rebuild a cold-start model. Reads only film metadata, never a member database."""
from pathlib import Path
import json

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "films.json").read_text())
MAX_HISTORY = 12
FEATURES = ["meanGap", "withinOne", "exact", "biasGap", "tagAgreement", "tagCoverage",
            "evidence", "gapEvidence", "withinEvidence", "tagEvidence"]


def film_vectors(seed):
    rng = np.random.default_rng(seed)
    genres = sorted({g for f in CATALOG for g in f["genres"]})
    genre = np.array([[g in f["genres"] for g in genres] for f in CATALOG], float)
    style = rng.normal(size=(len(CATALOG), 9))
    def unit(x):
        return x / np.linalg.norm(x, axis=1, keepdims=True)
    return unit(np.hstack([unit(genre), unit(style)]))


def batch(rng, n, movie):
    # Each pair is new. They have different levels of latent taste similarity
    # and different personal rating baselines. These variables are never inputs.
    similarity = rng.uniform(-0.55, 1., size=(n, 1))
    taste_a = rng.normal(size=(n, movie.shape[1]))
    taste_b = similarity*taste_a + np.sqrt(1-similarity**2)*rng.normal(size=taste_a.shape)
    anchor_a = rng.normal(0, .6, (n, 1))
    anchor_b = similarity*anchor_a + np.sqrt(1-similarity**2)*rng.normal(0,.6,(n,1))
    # The final column is the unseen film. No repeats within a pair.
    choices = rng.random((n, len(movie))).argsort(axis=1)[:, :MAX_HISTORY+1]
    vectors = movie[choices]
    quality = rng.normal(0, .4, choices.shape)
    def ratings(taste, anchor):
        values = 3.2 + quality + anchor + 1.1*np.einsum("ik,ijk->ij",taste,vectors)
        values += rng.normal(0, .33, choices.shape)
        return np.clip(np.round(values*2)*.5, .5, 5)

    a = ratings(taste_a, anchor_a)
    b = ratings(taste_b, anchor_b)
    label = (np.abs(a[:, -1]-b[:, -1]) <= 1).astype(int)
    length = rng.integers(1, MAX_HISTORY+1, n)
    include = np.arange(MAX_HISTORY) < length[:, None]
    diff = a[:, :-1]-b[:, :-1]
    gap = np.abs(diff)
    def avg(x):
        return (x*include).sum(axis=1)/length
    # Reaction choices are simulated separately, with noisy overlap related to
    # taste similarity. Some people leave reactions blank on some reviews.
    shape = include.shape
    count_a, count_b = [rng.choice(4,shape,p=[.22,.34,.3,.14]) for _ in range(2)]
    available = include & (count_a > 0) & (count_b > 0)
    overlap = rng.binomial(np.minimum(count_a,count_b), .12+.74*((similarity+.55)/1.55)**2)
    fraction = overlap/np.maximum(1,np.maximum(count_a,count_b))
    tags = ((fraction-.4)*available).sum(axis=1)/np.maximum(1,available.sum(axis=1))
    evidence = np.log1p(length)
    x = np.column_stack([avg(gap),avg(gap<=1),avg(gap==0),np.abs(avg(diff)),tags,
                         avg(available),evidence,avg(gap)*evidence,avg(gap<=1)*evidence,tags*evidence])
    return x, label


def simulate(seed, pairs, movie):
    rng = np.random.default_rng(seed)
    blocks = [batch(rng, min(2000,pairs-i),movie) for i in range(0,pairs,2000)]
    return [np.concatenate(parts) for parts in zip(*blocks)]


def train():
    movie = film_vectors(812)
    x, y = simulate(401, 50000, movie)
    xt, yt = simulate(902, 10000, movie)
    norm = StandardScaler().fit(x)
    classifier = LogisticRegression(C=.25, max_iter=500, tol=1e-8)
    classifier.fit(norm.transform(x), y)
    pred = classifier.predict_proba(norm.transform(xt))[:,1]
    baseline = np.full(yt.shape, y.mean())
    # Fold the standardization into the coefficients so inference in TypeScript
    # uses only a dot product, a sigmoid, and no network or third-party service.
    weights = classifier.coef_[0] / norm.scale_
    intercept = classifier.intercept_[0]-weights@norm.mean_
    assert np.allclose(pred, 1/(1+np.exp(-(xt@weights + intercept))))
    def metrics(p):
        return {k:round(float(fn(yt,p)),5) for k,fn in [
            ("rocAuc",roc_auc_score),("brier",brier_score_loss),("logLoss",log_loss)]}
    model = dict(version=1,method="Logistic regression",source="Synthetic pairs",
                 target="Ratings within one star on another film",
                 historyCap=MAX_HISTORY,weights=dict(zip(FEATURES,np.round(weights,10))),
                 intercept=round(float(intercept),10),
                 trainingPairs=len(y),holdoutPairs=len(yt),
                 heldOut=metrics(pred),constantBaseline=metrics(baseline))
    assert model["heldOut"]["brier"] < model["constantBaseline"]["brier"]
    (ROOT/"ml"/"model.json").write_text(json.dumps(model,indent=2)+"\n")
    print(json.dumps(model,indent=2))


if __name__=="__main__":
    train()
