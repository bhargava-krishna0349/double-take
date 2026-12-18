# Double Take film taste model

The match percentage estimates the chance that two viewers would rate another movie within one star of each other. For example, four stars and three stars count as agreement. The estimate describes film taste only. It cannot predict attraction, safety or relationship success.

## Training

Version 1 uses logistic regression from scikit-learn. It starts from genres in the 56-film catalog. A deterministic simulator creates two viewers with latent genre and style preferences, rating tendencies and a noisy degree of preference similarity. Each pair has one to twelve shared films, optional reactions and a further film held out as the target. All scores use a half-star scale from 0.5 to 5.

For each pair the training process computes the mean absolute rating difference, proportions of close and exact ratings, systematic difference in scoring, reaction overlap, and how much evidence is available. It learns how the influence of ratings and reactions varies with the number of shared films. Features exclude the target film. There are no names, identifiers, written reviews, contact details or member records in this dataset.

The model fits 50,000 synthetic pairs. A separate random seed provides 10,000 new synthetic pairs for evaluation. Standardization is fitted only on the training split and folded into the final weights. Inference in predict.ts uses the learned weights and a sigmoid function. The number of films affects the evidence term up to twelve. All common films still contribute to the averages. Profiles with no common films are excluded from suggestions.

## Results on unseen simulated pairs

| Measure | Learned model | Constant training rate |
| --- | ---: | ---: |
| Brier score, lower is better | 0.21184 | 0.23312 |
| Log loss, lower is better | 0.61044 | 0.65900 |
| ROC AUC, higher is better | 0.68127 | 0.50000 |

These figures measure how well the model learns the simulator. They are not accuracy claims for people. Scores for new profiles are particularly uncertain. Real users may choose films differently, interpret reactions differently, or rate them after discussing them. All of those can change prediction quality.

Before relying on these estimates in production, evaluate them with explicit consent, enough real observations and a holdout set separated by user and time. Compare with a constant predictor and with simple similarity baselines. Check how often pairs in each predicted probability range actually agree on a later film. Train a replacement only after evaluating the change.

## Reproduce

From the project or extracted archive root, run the following in an isolated Python environment.

```sh
python3 -m pip install -r ml/requirements.txt
python3 ml/train.py
```

The script reads films.json and writes ml/model.json. The export contains the fitted parameters and held-out results. The web app imports that file at build time. There is no continuous training on user activity.
