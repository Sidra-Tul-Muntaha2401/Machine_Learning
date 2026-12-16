# Machine Learning

An interactive site for MATH 461, Fundamentals of Machine Learning (CASPAM, Bahauddin Zakariya University).

By Sidra-Tul-Muntaha, BSM-23-02.

Every dot on the site is one of 649 real students. The same dots spell the title, travel through 19 topics, and end in a system that predicts which students may need help.

## Run it

Open `index.html` in a current version of Chrome, Edge, Firefox or Safari. No installation, server or internet connection is needed. To publish it, put `index.html` in the root of a GitHub Pages repository.

## What is inside

| Part | What it does |
|---|---|
| 19 topics in 6 chapters | Idea, symbols, objective, derivation, worked example, live 3D lab, prediction to test, limits, Python code, five questions |
| Early-warning system | Data explorer, CSV upload, seven models, test results, cost of mistakes, prediction for one student |
| Exam practice | 95 questions with explanations and a list of topics to revisit |

## Data

Student Performance (Portuguese language course) by P. Cortez and A. Silva, 2008, from the [UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/320/student+performance), CC BY 4.0. It has 649 students, 33 columns and no missing values. A student is **at risk** when the final grade G3 is below 10 out of 20: 100 students, 15.4%.

Most labs use these students. Feature engineering, manifold learning and face detection use synthetic data, and say so on screen. The scraping and preprocessing labs add simulated faults to the real records, and also say so.

## Method

1. A stratified split with a fixed seed: 519 students for training, 130 for testing.
2. Encoding and scaling are learned from training rows only, and again inside each of five cross-validation folds.
3. Settings and the model are chosen by cross-validated PR-AUC. The threshold is the one with the best cross-validated F1.
4. The test set is used only for the final table. No setting, model or threshold is chosen with it.

During development the tuning ranges were widened once, because several best settings sat at the edge of the range. This happened after an early test table had been seen. The random forest's settings and results did not change.

Left out on purpose: G2 (arrives too late), absences (one undated total, so it may include later weeks) and sex (checked for fairness, never used as an input). G1 is used only in the "After first period" mode.

## Results on the 130 test students

Random forest, chosen by cross-validation in both modes. Brackets are 95% bootstrap intervals.

| Mode | Recall, at risk | F1, at risk | Precision | PR-AUC | ROC-AUC | Accuracy |
|---|---|---|---|---|---|---|
| Start of term | 0.70 (0.48 to 0.89) | 0.49 (0.32 to 0.64) | 0.38 | 0.40 | 0.82 | 77.7% |
| After first period | 0.80 (0.60 to 0.95) | 0.70 (0.51 to 0.83) | 0.62 | 0.60 | 0.93 | 89.2% |
| Always predict "pass" | 0.00 | 0.00 | 0.00 | 0.15 | 0.50 | 84.6% |

## Checked against scikit-learn

All algorithms are written by hand in JavaScript. `validate.py` repeats the experiment with scikit-learn on the same split and prints both sets of numbers.

```
pip install numpy pandas scikit-learn
python validate.py
```

It needs `student-por.csv` and `js_results.json` beside it. To make a fresh `js_results.json`, open the Early warning page and choose "Download results".

Measured with scikit-learn 1.9.1: for every model except the random forest, the largest difference in any metric is 0.0005.

- **Decision tree:** two possible splits are exactly tied. scikit-learn picks between them at random, so the script looks for a seed that makes the same choice.
- **Random forest:** the two programs draw different random numbers, so the trees differ. The largest difference is 0.028.

## Limits

- The data come from two Portuguese schools and one subject.
- Only 20 test students are at risk, so the intervals are wide and the best models cannot be separated with confidence.
- In the "After first period" mode, cross-validated recall is 93% at one school and 62% at the other. That gap must be explained or repaired before any real use.
- The models find associations, not causes. A teacher makes the decision.

## Reading the code

Open `index.html` in an editor and search for these script names: `app-ml` (all algorithms, with the equation above each one), `app-data` (checks every value), `app-labs` (the 19 labs), `app-scene` (the 3D dots), `app-content1` and `app-content2` (teaching text), `app-app` (pages and menu), `app-project` (the early-warning system).

Libraries, all included in the file: Three.js, Plotly, KaTeX, Papa Parse. Typefaces: Dela Gothic One and Atkinson Hyperlegible Next.
