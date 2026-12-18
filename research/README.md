# Double Take rating agreement study

This is a reproducible offline research comparison. The user-supplied MovieLens 1M dataset is excluded. To run locally, provide the original ZIP with movies.dat, users.dat and ratings.dat.

Use Python 3.12 in an isolated environment. From this directory run

```sh
python -m pip install -r requirements.txt
python evaluate.py "/path/to/archive _2_.zip"
```

The script fits a rating-only logistic regression in memory and writes aggregate metrics to results.json. It compares these with a constant probability and Double Take’s synthetic model with reaction features disabled. No source rows, per-user predictions, real-data model weights or viewer identifiers are saved. The synthetic model file contains Double Take’s previous parameters. The catalog is the list of titles in Double Take, used only to check coverage.

A fixed random seed selects user-disjoint training and test groups. Each pair contributes one example. A single member may appear in several pairs within the same group, so pairs are not independent. The results describe viewers with sufficient shared rating history, using whole stars and no reaction tags. The same simulated training target is assessed using real later ratings. They cannot predict dating success.

See [MovieLens 1M terms](https://files.grouplens.org/datasets/movielens/ml-1m-README.txt) for the conditions on research use, attribution, redistribution and commercial use.

F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context. ACM Transactions on Interactive Intelligent Systems 5, 4, Article 19. https://doi.org/10.1145/2827872
