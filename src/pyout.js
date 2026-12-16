/* printed output of every Python example, captured by running them with scikit-learn 1.9.1 */
window.PYOUT = {
 "data": "X has shape (649, 3) and y has shape (649,)\nFirst row as a vector: [0 2 4]\n             G1  studytime  absences\nG1         1.00       0.26     -0.15\nstudytime  0.26       1.00     -0.12\nabsences  -0.15      -0.12      1.00",
 "face": "Four look-ups: 12.0  direct sum: 12",
 "features": "Original features: 0.48\nWith squared radius: 1.0",
 "forest": "Out-of-bag accuracy: 0.912\nG1 0.65\nfailures 0.14\nabsences 0.1\nage 0.07\nstudytime 0.04",
 "intro": "Correct on unseen students: 0.9307692307692308",
 "kmeans": "k = 2 inertia 1360 silhouette 0.29\nk = 3 inertia 1033 silhouette 0.3\nk = 4 inertia 803 silhouette 0.31\nk = 5 inertia 695 silhouette 0.31",
 "knn": "k = 1 finds 53 % of at-risk students\nk = 9 finds 58 % of at-risk students\nk = 41 finds 50 % of at-risk students",
 "linear": "Weights: [0.15 0.92] intercept: -0.48\nTest MSE: 0.99 R2: 0.86",
 "logistic": "threshold 0.5 recall 0.7 precision 0.82\nthreshold 0.2 recall 0.85 precision 0.65",
 "manifold": "Isomap, k = 6 order recovered: 1.0\nIsomap, k = 30 order recovered: 0.16\nLLE output shape: (649, 2)",
 "math": "p = 1 distance = 7.0\np = 2 distance = 5.0\np = inf distance = 4.0\nminimum found at 3.0",
 "nb": "Class means:\n [[12.05 12.28]\n [ 7.79  7.38]]\nP(at risk) = 0.296",
 "pca": "['G1', 'G2', 'G3'] variance kept: [0.913 0.061 0.025]\n['studytime', 'absences', 'goout'] variance kept: [0.396 0.311 0.294]",
 "pipeline": "Test accuracy: 0.931",
 "prep": "Missing before: 47 after: 0",
 "scrape": "3 rows read, 2 valid",
 "svm": "C = 0.01 support vectors: 154 accuracy: 0.854\nC = 1 support vectors: 86 accuracy: 0.923",
 "tree": "|--- G1 <= 8.50\n|   |--- G1 <= 7.50\n|   |   |--- class: 1\n|   |--- G1 >  7.50\n|   |   |--- class: 1\n|--- G1 >  8.50\n|   |--- G1 <= 9.50\n|   |   |--- class: 0\n|   |--- G1 >  9.50\n|   |   |--- class: 0\n\nTest accuracy: 0.931",
 "validation": "degree 1 CV error 4.9\ndegree 3 CV error 4.66\ndegree 8 CV error 826.08"
};
