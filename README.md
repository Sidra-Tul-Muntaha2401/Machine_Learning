# Machine Learning

An interactive website for MATH 461, Fundamentals of Machine Learning. It teaches 19 topics through mathematics and live experiments, then uses the methods in five working tools on four real datasets.

| | |
|---|---|
| Student | Sidra-tul-Muntaha, BSM-23-02, BS Mathematics, Semester VII |
| Course | MATH 461, Prof. Dr. Imran Javaid, CASPAM, Bahauddin Zakariya University, Multan |
| Website | https://sidra-tul-muntaha2401.github.io/Machine_Learning/ |
| Repository | https://github.com/Sidra-Tul-Muntaha2401/Machine_Learning |

Two stories run through the site. **ShopSense** is an invented shop that wants to understand its customers. The **649 students** are real, and the question there is who needs help before it is too late.

There are three ways to browse: product boxes on two shelves (Home), a wall that makes room for the cursor (Learn) and a ring of cards (Experiment).

## Purpose and learning objectives

The site teaches all 19 topics of MATH 461 through mathematics and live experiments, and turns the methods into five working tools. After working through it you should be able to:

1. state the objective that each algorithm optimises, and derive its key result;
2. prepare data without letting test information leak into training;
3. predict how a result changes when a setting changes, then test your prediction;
4. compare models fairly and choose the right measure of success;
5. recognise overfitting and explain when a method fails;
6. use a trained model to support a real decision, and state its limits.

## Run it

Open `index.html` in a current version of Chrome, Edge, Firefox or Safari. It needs no installation, server, account, API key or internet connection.

## Where to find each requirement

The bar has four tabs: Learn, Experiment, Apply and About. Python and the assessment centre are under Experiment, and the dataset repository is under Apply. Each tab page links to its sections. The four study areas open from the line under any topic title, such as “in supervised learning”.

| Required section | Address |
|---|---|
| Homepage: title and topics | `#home` |
| Student details | `#about` |
| Purpose and learning objectives | [below](#purpose-and-learning-objectives) |
| ML and mathematical foundations | `#foundations` |
| Data laboratory | `#data-lab` |
| Supervised learning | `#supervised` |
| Unsupervised learning | `#unsupervised` |
| ShopSense labs | `#shopsense` |
| Visualization gallery | `#visuals` |
| Animation laboratory | `#animations` |
| Simulation laboratory | `#simulations` |
| What-if playground | `#whatif` |
| Algorithm comparison workbench | `#compare` |
| Real-world applications | `#applications` |
| Digital artifact gallery | `#tools` |
| Python and scikit-learn laboratory | `#python` |
| Dataset repository | `#datasets` |
| Assessment centre | `#practice` |
| Semester project | `#project` |
| References | [below](#references) |
| AI-use declaration | [below](#ai-use-and-original-contribution) |

| Deliverable | Required | On the site |
|---|---|---|
| Course topics | 19 | 19, numbered as in the competition guide |
| Interactive 2D and 3D views | 10 and 5 | 19 labs, each with a 3D view to turn and zoom and a flat 2D view |
| Algorithm animations | 8 | 18 labs with play, pause, step and reset. Manifold learning moves between whole embeddings instead |
| Computational simulations | 10 | 19 labs, and 6 ShopSense labs, that recalculate after every change |
| What-if scenarios | 10 | 19 prepared scenarios, 18 questions in the ShopSense labs, and any pair of settings side by side |
| Functional digital artifacts | 5 | 5: early-warning system, message checker, demand estimator, segmentation studio, dimension studio |
| Real-world datasets | 3 | 4 |
| Model comparison experiments | 3 | 4 |
| Assessment questions | 30 | 95 with explanations, and 13 kinds of numerical exercise with new numbers each time |
| Python examples | 10 | 19, each shown with its real output |
| End-to-end project | 1 | 1 |

Each topic page covers what, why, how, where and when, the objective and its derivation, a worked example, the live lab, a prediction to test, Python, evaluation, limits and five questions.

| Method | Parameters you can change |
|---|---|
| kNN | k, distance, query point |
| Naive Bayes | prior, feature values |
| Linear regression | noise, learning rate, sample size, features |
| Logistic regression | threshold, coefficients, learning rate, class weight |
| SVM | C, kernel (linear, RBF, lifted features), gamma, dataset |
| Decision tree | depth, impurity measure, smallest group |
| Random forest | number of trees, depth, features tried |
| PCA | components, scaling, columns |
| Manifold learning | method (MDS, Isomap, LLE), neighbours |
| k-means | k, starting centres, noise, dataset |
| Face detection | window size, detection threshold, step, camera noise |

## Data

All four come from the [UCI Machine Learning Repository](https://archive.ics.uci.edu), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| File in `data/` | Content | Source | Changes made |
|---|---|---|---|
| `student-por.csv` | 649 students, 33 columns | Cortez and Silva (2008), [Student Performance](https://archive.ics.uci.edu/dataset/320/student+performance) | none |
| `sms-spam.tsv` | 5,143 messages, 626 spam | Almeida, Gómez Hidalgo and Yamakami (2011), [SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection) | long numbers masked, exact repeats removed |
| `bike-days.csv` | 731 days | Fanaee-T and Gama (2013), [Bike Sharing](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) | weather converted to ordinary units, columns that add up to the target removed |
| `wholesale.csv` | 440 customers | Cardoso (2013), [Wholesale Customers](https://archive.ics.uci.edu/dataset/292/wholesale+customers) | none |

`prepare_data.py` makes these files from the originals. The six ShopSense labs use generated customers with a fixed seed. Some other labs also use synthetic data (two rings, the Swiss roll, round groups, half-moons, cartoon faces) or add simulated faults or noise to real records. Each one says so on screen.

## Semester project: who needs help before it is too late?

A student is **at risk** when the final grade G3 is below 10 out of 20: 100 of 649 students, 15.4%.

1. A stratified split with a fixed seed: 519 students for training, 130 for testing.
2. Encoding and scaling are learned from training rows only, and again inside each of five cross-validation folds.
3. Three engineered features were tried by cross-validation. None helped, so none is used.
4. Settings and the model are chosen by cross-validated PR-AUC. The threshold is the one with the best cross-validated F1.
5. The test set is used only for the final table. No setting, model or threshold is chosen with it.

During development the tuning ranges were widened once, because several best settings sat at the edge of the range. This happened after an early test table had been seen. The random forest's settings and results did not change.

Left out on purpose: G2 (arrives too late), absences (one undated total, so it may include later weeks) and sex (checked for fairness, never used as an input). G1 is used only in the "After first period" mode.

Random forest, chosen by cross-validation in both modes. Brackets are 95% bootstrap intervals.

| Mode | Recall, at risk | F1, at risk | Precision | PR-AUC | ROC-AUC | Accuracy |
|---|---|---|---|---|---|---|
| Start of term | 0.70 (0.48 to 0.89) | 0.49 (0.32 to 0.64) | 0.38 | 0.40 | 0.82 | 77.7% |
| After first period | 0.80 (0.60 to 0.95) | 0.70 (0.51 to 0.83) | 0.62 | 0.60 | 0.93 | 89.2% |
| Always predict "pass" | 0.00 | 0.00 | 0.00 | 0.15 | 0.50 | 84.6% |

## The other model comparisons

| Contest | Protocol | Result |
|---|---|---|
| Spam or normal? | Stratified 80/20 split, 1,028 test messages, 5-fold tuning | The SVM finds 115 of 125 spam messages and flags none of the 903 normal ones (F1 0.958). Naive Bayes finds 117 but flags 12 normal ones. |
| How many bikes? | Trained on the past, tested on the last 146 days | The random forest's average error is 852 rentals, against 2,281 for the past average. With shuffled days it would be 405, which is why time order matters. |
| Which customer groups? | k-means with two groups, three ways to prepare the data | Raw spending has the better silhouette (0.51) but no agreement with the real sales channel (adjusted Rand index −0.03). Logarithms give 0.29 and 0.51. |

## Checked against scikit-learn

The algorithms are written out in JavaScript in `src/ml.js`, without a machine learning library. `validate.py` repeats the student, spam and bike experiments with scikit-learn on the same splits and prints both sets of numbers.

```
pip install numpy pandas scikit-learn
python validate.py
```

It reads `data/` and `js_results.json`. For a fresh `js_results.json`, open the comparison workbench and choose "Download all results".

Measured with scikit-learn 1.9.1:

- **Students:** the largest difference in any metric is 0.0005, random forest excluded. Two splits of the decision tree are exactly tied and scikit-learn picks between them at random, so the script looks for a seed that makes the same choice.
- **Spam:** the largest difference is 0.0007.
- **Bikes:** every model except the forest agrees to three decimals.
- **Random forests** draw different random numbers in the two programs, so their trees differ. The largest differences are 0.028 (students) and 34 rentals of average error (bikes).

## Code

| Path | Content |
|---|---|
| `index.html` | The finished site, built from the files below |
| `src/ml.js` | Every algorithm, with its equation above it |
| `src/labs.js` | The 19 live labs |
| `src/scene.js` | Drawing and moving the points, in 3D and flat |
| `src/stage.js` | The card pictures, and the shop, ring and wall |
| `src/shop.js` | The six ShopSense labs |
| `src/content1.js`, `content2.js`, `extra.js` | Teaching text, questions, glossary, exercises |
| `src/app.js`, `sections.js`, `project.js`, `tools.js` | Pages, menu, semester project, tools |
| `src/data.js` | Reading and checking data files |
| `build.mjs` | Joins everything into `index.html` |
| `tests/browser.mjs` | Opens the site in Chrome, offline, and uses every control, question and page |

```
npm install
npm run build
npm test
```

`npm test` needs Chrome. The tests ran in Chrome on Linux without a graphics card, at desktop and phone sizes.

Libraries: Three.js, Plotly, KaTeX and Papa Parse (MIT). Typefaces: Bagel Fat One and Instrument Sans (SIL Open Font License). All are included in `index.html`. The wall and the ring follow the ideas of “Moments” and “Dimension” on [motionin.design](https://motionin.design), rebuilt with original code.

## AI use and original contribution

AI assistance was used, and it was substantial. The site was developed with Claude, an AI assistant made by Anthropic.

**The AI** wrote the program code and the Python script, drafted the explanations, derivations, questions and exercises, proposed and built the visual design, moved the six ShopSense labs into this site and corrected five explanations that did not match what they calculate, and ran the tests and the comparison with scikit-learn.

**The student** set the goal, scope and requirements from the course prototype and the competition guide, chose the design references, edited the written brief the site was built from, chose the name and approved the source of the student dataset. She supplied the ML Studio page with the ShopSense labs, had it checked against the competition guide, rejected three earlier designs, chose this mix of three browsing ideas, and decided to reuse the four public datasets instead of making up data.

"Written out" or "hand-written" here means step by step without a machine learning library. It does not mean without AI.

## Limits

- These are educational demonstrations, not production systems.
- The student data come from two Portuguese schools and one subject. Only 20 test students are at risk, so the intervals are wide and the best models cannot be separated with confidence.
- In the "After first period" mode, cross-validated recall is 93% at one school and 62% at the other. That gap must be explained or repaired before any real use.
- The spam messages are in English and older than 2012. Newer tricks can pass.
- The bike data cover one city and two years.
- The face detector is trained on generated cartoon patches. It teaches the pipeline and does not recognise real faces.
- The models find associations, not causes. A person makes the decision.

## References

1. Prof. Dr. Imran Javaid. MATH 461 Machine Learning Studio (course prototype), CASPAM, 2026. Used for topic coverage and notation.
2. Hastie, T., Tibshirani, R. and Friedman, J. (2009). The Elements of Statistical Learning, 2nd edition. Springer.
3. Pedregosa, F. et al. (2011). Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research 12, 2825–2830.
4. Breiman, L. (2001). Random Forests. Machine Learning 45, 5–32.
5. Platt, J. (1998). Sequential Minimal Optimization: A Fast Algorithm for Training Support Vector Machines. Microsoft Research.
6. Tenenbaum, J. B., de Silva, V. and Langford, J. C. (2000). A Global Geometric Framework for Nonlinear Dimensionality Reduction. Science 290, 2319–2323.
7. Roweis, S. T. and Saul, L. K. (2000). Nonlinear Dimensionality Reduction by Locally Linear Embedding. Science 290, 2323–2326.
8. Viola, P. and Jones, M. (2001). Rapid Object Detection using a Boosted Cascade of Simple Features. CVPR 2001.
9. Arthur, D. and Vassilvitskii, S. (2007). k-means++: The Advantages of Careful Seeding. SODA 2007.

The four datasets are cited in the Data section above and on the dataset repository page of the site.

## Acknowledgements

Thanks to Prof. Dr. Imran Javaid for the course and its prototype studio, to the researchers who published their data, and to the authors of the open-source libraries.
