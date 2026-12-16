/* CONTENT: chapters 1 to 3. $...$ is LaTeX. In every quiz the first option is the correct one; the page shuffles them. */
(function (root) {
'use strict';
const R = String.raw, T = root.TOPICS = root.TOPICS || [];
root.CHAPTERS = [   // color and tint: the page; card and accent: the box on the shelf
  { name: 'Foundations', color: '#FFD15C', tint: '#FFF5DA', card: '#FFC02E', accent: '#0F8B8D' }, { name: 'Data engineering', color: '#A5D8FF', tint: '#E7F4FF', card: '#59B8FF', accent: '#E8402F' }, { name: 'Learning', color: '#FFBE93', tint: '#FFF0E6', card: '#FF8A3C', accent: '#4B2BD6' },
  { name: 'Supervised learning', color: '#FFC7DD', tint: '#FFEFF5', card: '#FF5F57', accent: '#FFE04A' }, { name: 'Unsupervised learning', color: '#A9EBCF', tint: '#E6FAF2', card: '#35C98B', accent: '#FFE04A' }, { name: 'Application', color: '#FFB3DC', tint: '#FFEAF5', card: '#FF86C8', accent: '#FFE04A' }
];

T.push({ id: 'intro', ch: 0, title: 'Introduction to machine learning', short: 'Learn a rule from examples instead of writing it by hand.',
idea: R`Nobody has a formula for which student will fail. But we have 649 students whose results are known. Machine learning searches a family of rules for the one that fits those examples best, then uses it on students it has never met. If the examples carry answers (labels), this is **supervised** learning: classification predicts a category and regression predicts a number. If there are no answers, it is **unsupervised**, and the goal is to find structure such as groups.`,
use: 'A school flags students who may need help while there is still time to act.',
symbols: [[R`x`, 'the inputs (features) of one student'], [R`y`, 'the true answer for that student'], [R`f_\theta`, R`a rule with adjustable numbers $\theta$`], [R`\hat y=f_\theta(x)`, 'the prediction'], [R`L(y,\hat y)`, 'the loss: how bad one prediction is']],
objective: R`\theta^*=\arg\min_\theta\;\frac1n\sum_{i=1}^{n}L\big(y_i,f_\theta(x_i)\big)`,
objectiveText: 'Learning means choosing the numbers that make the average loss on the examples as small as possible.',
steps: [['Take the simplest rule of all: predict the same number $c$ for everyone, with squared loss.', R`J(c)=\frac1n\sum_{i=1}^n(y_i-c)^2`], ['Differentiate with respect to $c$.', R`J'(c)=-\frac2n\sum_{i=1}^n(y_i-c)`], ['Set the derivative to zero.', R`\sum_{i=1}^n y_i-nc=0\;\Rightarrow\;c=\frac1n\sum_{i=1}^n y_i=\bar y`], ['The second derivative is positive, so this is the minimum.', R`J''(c)=2>0`]],
result: 'The best single guess under squared loss is the average. Every model in this course must beat that guess to be worth using.',
example: ['Three final grades are 8, 10 and 15.', [R`\bar y=\tfrac{8+10+15}{3}=11`, R`J(11)=\tfrac{9+1+16}{3}=8.67`, R`J(10)=\tfrac{4+0+25}{3}=9.67\quad\text{(worse, as expected)}`]],
whatif: { q: 'The rule here is one cut-off on the first grade. Suppose it sees only 10 students, not 480. How will it do on 149 unseen students?', opts: ['A few points worse', 'Useless, near 50%', 'Exactly the same'], ans: 0, set: { task: 'Classification', n: 10 }, why: 'With 10 examples it gets 87.9% right; with 480 it gets 92.6%. A rule with a single adjustable number needs very few examples. Models with many adjustable numbers need far more.' },
fails: 'It fails when the examples do not represent the cases you will meet, when the labels are wrong, or when the inputs simply do not contain the answer. If a short fixed rule already works, use the rule.',
py: R`import pandas as pd
from sklearn.model_selection import train_test_split

df = pd.read_csv("student-por.csv", sep=";")
y = (df["G3"] < 10).astype(int)          # 1 = at risk
X_train, X_test, y_train, y_test = train_test_split(
    df[["G1"]], y, test_size=0.2, stratify=y, random_state=0)

guess = (X_test["G1"] < 8.5).astype(int) # a one-number rule
print("Correct on unseen students:", (guess == y_test).mean())`,
quiz: [['Predicting a final grade from 0 to 20 as a number is', ['regression', 'classification', 'clustering'], 'The target is a number, so it is regression.'], ['What makes a problem supervised?', ['Every training example has a known answer', 'A person watches the training', 'The data are stored in a table'], 'Supervision means labels: the true output is given for each training example.'], ['Which constant prediction minimises mean squared error?', ['The mean of the targets', 'The median of the targets', 'The most common target'], R`Setting $J'(c)=0$ gives $c=\bar y$. The median minimises mean absolute error instead.`], [R`In $\theta^*=\arg\min_\theta J(\theta)$, what does $\arg\min$ return?`, [R`The value of $\theta$ where $J$ is smallest`, R`The smallest value of $J$`, R`The derivative of $J$`], R`$\min$ returns the smallest value; $\arg\min$ returns where it happens.`], ['Grouping customers by behaviour, with no predefined groups, is', ['unsupervised learning', 'classification', 'regression'], 'There are no labels to predict, so the algorithm looks for structure by itself.']] });

T.push({ id: 'math', ch: 0, title: 'Mathematical foundations', short: 'Distance, probability and optimisation: the three tools behind every model.',
idea: R`A student described by three numbers is a point in space. Once data are points, we can measure how **similar** two students are (distance), how **likely** something is given evidence (probability), and which way to move to **improve** a model (the gradient). Almost every algorithm on this site is a combination of these three tools.`,
use: 'Finding the most similar past student to a new one, as recommendation systems do with customers.',
symbols: [[R`x,z\in\mathbb R^p`, R`two students, each with $p$ features`], [R`d_p(x,z)`, R`the distance between them with power $p$`], [R`\mu,\ \sigma^2`, 'mean and variance of a feature'], [R`P(A\mid B)`, R`the probability of $A$ when $B$ is known`], [R`\nabla J(\theta)`, R`the gradient: the direction in which $J$ rises fastest`], [R`\eta`, 'the learning rate (step size)']],
objective: R`d_p(x,z)=\Big(\sum_{j}|x_j-z_j|^p\Big)^{1/p},\qquad P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)},\qquad \theta\leftarrow\theta-\eta\nabla J(\theta)`,
objectiveText: 'Three formulas to know by heart: distance, Bayes’ rule and gradient descent.',
steps: [['Distance and dot product are linked. Expand the square.', R`\lVert x-z\rVert^2=(x-z)^\top(x-z)=\lVert x\rVert^2+\lVert z\rVert^2-2x^\top z`], ['Bayes’ rule: write the joint probability in two ways.', R`P(A\cap B)=P(A\mid B)P(B)=P(B\mid A)P(A)`], ['Divide by $P(B)$.', R`P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}`], ['Why gradient descent works: expand $J$ to first order around $\\theta$.', R`J(\theta-\eta\nabla J)\approx J(\theta)-\eta\,\nabla J^\top\nabla J`], ['A squared length is never negative, so a small step lowers the loss.', R`J(\theta)-\eta\lVert\nabla J(\theta)\rVert^2\le J(\theta)`]],
result: 'A small enough step against the gradient always reduces the loss, unless the gradient is already zero.',
example: ['Two students: $x=(8,2)$ and $z=(11,6)$, as first grade and absences.', [R`d_1=|8-11|+|2-6|=7`, R`d_2=\sqrt{3^2+4^2}=5`, R`d_\infty=\max(3,4)=4`]],
whatif: { q: 'Overall, 15.4% of students are at risk. Move "You" to 6 marks, study time 1 and 14 absences, then grow the ball to radius 2.5. What share inside is at risk?', opts: ['About a third', 'About 15%, as everywhere', 'Below 5%'], ans: 0, set: { g: 6, t: 1, a: 14, p: 2 }, why: 'The share is 33.6%. Similar students tend to have similar outcomes. That single observation is the whole basis of k-nearest neighbours.' },
fails: 'Distance misleads when features use different units, because the one with the largest numbers dominates. It also weakens with many features: in high dimensions all points become almost equally far apart.',
py: R`import numpy as np

x, z = np.array([8, 2]), np.array([11, 6])
for p in (1, 2, np.inf):
    print("p =", p, "distance =", np.linalg.norm(x - z, ord=p))

# gradient descent on J(t) = (t - 3)^2
t = 0.0
for _ in range(25):
    t -= 0.2 * 2 * (t - 3)
print("minimum found at", round(t, 4))`,
quiz: [['The Manhattan distance between (1, 2) and (4, 6) is', ['7', '5', '25'], R`$|1-4|+|2-6|=3+4=7$. The Euclidean distance is 5.`], ['Gradient descent moves', ['against the gradient', 'along the gradient', 'at right angles to the gradient'], 'The gradient points uphill, so we subtract it.'], [R`If $P(A)=0.2$, $P(B\mid A)=0.5$ and $P(B)=0.25$, then $P(A\mid B)$ is`, ['0.4', '0.1', '0.5'], R`$0.5\times0.2/0.25=0.4$.`], [R`As $p$ grows in $d_p$, the distance depends more and more on`, ['the largest single gap', 'the average gap', 'the number of features'], R`In the limit, $d_\infty=\max_j|x_j-z_j|$.`], [R`If $\Sigma v=\lambda v$ for a covariance matrix $\Sigma$ and unit vector $v$, then $\lambda$ is`, [R`the variance of the data along $v$`, R`the mean of the data along $v$`, R`the length of $v$`], R`The variance along $v$ is $v^\top\Sigma v=\lambda v^\top v=\lambda$.`]] });

T.push({ id: 'data', ch: 0, title: 'Data representation', short: 'A table of rows becomes a cloud of points.',
idea: R`A model cannot read a student. It reads numbers. So we agree on a layout: **one row per student, one column per feature**. That table is the matrix $X$, and the answers are the vector $y$. Each row is also a point whose coordinates are its feature values. In the lab, watch rows leave the table and land in space.`,
use: 'Any prediction task begins here: patients by measurements, houses by size and location, emails by word counts.',
symbols: [[R`X\in\mathbb R^{n\times p}`, R`the feature matrix: $n$ rows, $p$ columns`], [R`x_i\in\mathbb R^p`, R`row $i$, one student`], [R`y\in\mathbb R^n`, 'the target, one answer per row'], [R`\bar x`, 'the vector of column means'], [R`\Sigma\in\mathbb R^{p\times p}`, 'the covariance matrix of the columns']],
objective: R`\Sigma=\frac1nX_c^\top X_c,\qquad X_c=X-\mathbf 1\bar x^\top`,
objectiveText: 'A representation has no loss to minimise. Its key summary is the covariance matrix, which records how columns vary together.',
steps: [['Centre each column by subtracting its mean.', R`(X_c)_{ij}=x_{ij}-\bar x_j`], ['Multiply column $j$ by column $k$ and add over the rows.', R`(X_c^\top X_c)_{jk}=\sum_{i=1}^n(x_{ij}-\bar x_j)(x_{ik}-\bar x_k)`], ['Divide by $n$: this is the definition of covariance.', R`\Sigma_{jk}=\frac1n\sum_{i=1}^n(x_{ij}-\bar x_j)(x_{ik}-\bar x_k)`], ['Divide by the two standard deviations to remove the units.', R`r_{jk}=\frac{\Sigma_{jk}}{\sigma_j\sigma_k}\in[-1,1]`]],
result: 'One matrix product gives every pairwise relationship in the table.',
example: ['Three students with grades 8, 10, 12 and absences 4, 2, 0. The means are 10 and 2.', [R`\Sigma_{12}=\tfrac13\big[(-2)(2)+(0)(0)+(2)(-2)\big]=-\tfrac83`, R`\sigma_1=\sigma_2=\sqrt{\tfrac{4+0+4}{3}}=1.633`, R`r=\frac{-2.667}{1.633\times1.633}=-1`]],
whatif: { q: 'Put absences left to right and the final grade bottom to top. How strong will the correlation be over all 649 students?', opts: ['Close to zero', 'Strongly negative', 'Strongly positive'], ans: 0, set: { x: 'Absences', z: 'Final grade', y: 'Study time' }, why: 'It is only -0.09. Absences feel important, yet on their own they say little about the final grade here. Always look before you assume.' },
fails: 'It goes wrong when a column contains the answer in disguise, when categories are coded as 1, 2, 3 as if they had an order, or when one row does not mean one independent observation.',
py: R`import pandas as pd

df = pd.read_csv("student-por.csv", sep=";")
X = df[["G1", "studytime", "absences"]]   # feature matrix
y = (df["G3"] < 10).astype(int)           # target vector
print("X has shape", X.shape, "and y has shape", y.shape)
print("First row as a vector:", X.iloc[0].to_numpy())
print(X.corr().round(2))`,
quiz: [['A dataset has 649 students and 30 features. Its feature matrix has shape', [R`$649\times30$`, R`$30\times649$`, R`$649\times649$`], 'Rows are observations, columns are features.'], ['Which column must never be an input when predicting the final grade?', ['The final grade itself', 'Study time', 'Age'], 'It is the answer. Using it is the most direct kind of leakage.'], ['A category with 4 unordered values is usually encoded as', ['4 columns of zeros and ones', 'the numbers 1, 2, 3, 4', 'one column holding the mean'], 'One-hot encoding avoids inventing an order between categories.'], [R`The covariance matrix of $p$ features has size`, [R`$p\times p$`, R`$n\times p$`, R`$n\times n$`], 'It has one entry for each pair of features.'], ['A correlation of 0 between two features means', ['no linear relationship', 'no relationship of any kind', 'the features are identical'], 'Correlation only measures straight-line association. A perfect circle of points has correlation 0.']] });

T.push({ id: 'pipeline', ch: 0, title: 'The scikit-learn workflow', short: 'Split, fit, transform, predict, score. Always in that order.',
idea: R`scikit-learn gives every algorithm the same three verbs: **fit** learns from training data, **transform** applies what was learned to data, and **predict** gives answers. The order matters more than the model. Test students must stay untouched until the end, otherwise the score measures memory and not learning.`,
use: 'The same few lines run in spam filters, demand forecasts and medical research code.',
symbols: [[R`X_{\text{train}},X_{\text{test}}`, 'the two parts of the split'], [R`\mu_{\text{train}},\sigma_{\text{train}}`, 'numbers the scaler learns from training rows only'], [R`g`, 'the fitted transformer'], [R`h`, 'the fitted model']],
objective: R`\hat y_{\text{test}}=h\big(g(X_{\text{test}})\big),\qquad g,h\ \text{fitted on}\ X_{\text{train}}\ \text{only}`,
objectiveText: 'The whole workflow is one composed function. Both of its parts may depend on training data only.',
steps: [['Suppose we wrongly computed the mean from all rows.', R`\mu_{\text{all}}=\frac{n_{\text{tr}}\,\mu_{\text{tr}}+n_{\text{te}}\,\mu_{\text{te}}}{n_{\text{tr}}+n_{\text{te}}}`], ['Subtract the honest mean to see the difference.', R`\mu_{\text{all}}-\mu_{\text{tr}}=\frac{n_{\text{te}}}{n}\,(\mu_{\text{te}}-\mu_{\text{tr}})`], ['So every scaled training row now contains test information.', R`x'=\frac{x-\mu_{\text{all}}}{\sigma_{\text{all}}}\ \text{depends on}\ \mu_{\text{te}}`], ['The honest version uses training numbers everywhere.', R`x'_{\text{test}}=\frac{x_{\text{test}}-\mu_{\text{tr}}}{\sigma_{\text{tr}}}`]],
result: 'The leak grows with the share of test rows and with how unusual they are. A Pipeline makes the mistake impossible.',
example: ['Training absences are 2, 4, 6. One test student has 10.', [R`\mu_{\text{tr}}=4,\ \sigma_{\text{tr}}=1.633\ \Rightarrow\ z=\tfrac{10-4}{1.633}=3.67`, R`\mu_{\text{all}}=5.5,\ \sigma_{\text{all}}=2.958\ \Rightarrow\ z=\tfrac{10-5.5}{2.958}=1.52`, 'Leakage made an extreme student look ordinary.']],
whatif: { q: 'Raise k from 15 to 41 neighbours and run all five stages. What changes most on the test set?', opts: ['The share of at-risk students found drops', 'Accuracy collapses', 'Nothing changes'], ans: 0, set: { k: 41, test: .2, scale: 'StandardScaler' }, why: 'Accuracy only slips from 88.5% to 86.9%, but the at-risk students found fall from 50% to 35%. With many neighbours the majority class wins nearly every vote. Accuracy alone would have hidden this.' },
fails: 'It fails when preprocessing is fitted before the split, when the same student appears in both parts, or when the test score is checked again and again while you adjust settings.',
py: R`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("student-por.csv", sep=";")
X, y = df[["G1", "absences"]], (df["G3"] < 10).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)

model = make_pipeline(StandardScaler(), KNeighborsClassifier(15))
model.fit(X_train, y_train)              # scaler sees training rows only
print("Test accuracy:", round(model.score(X_test, y_test), 3))`,
quiz: [['A StandardScaler should be fitted on', ['the training rows only', 'all rows', 'the test rows only'], 'Otherwise information about the test set leaks into training.'], ['Which method should you call on the test set with a fitted scaler?', ['transform', 'fit_transform', 'fit'], 'fit_transform would learn new numbers from the test data.'], ['What is the main benefit of a Pipeline inside cross-validation?', ['Preprocessing is refitted inside every fold', 'It trains faster', 'It removes the need for a test set'], 'Each fold then gets its own scaler, learned only from that fold’s training part.'], ['Why stratify the split here?', ['To keep the same share of at-risk students in both parts', 'To sort the students by grade', 'To make both parts the same size'], 'Only 15.4% are at risk, so a purely random split could leave very few in the test set.'], ['A model scores 99% on training data and 70% on test data. The honest estimate is', ['70%', '99%', '84.5%'], 'Only unseen data measure generalisation.']] });

T.push({ id: 'scrape', ch: 1, title: 'Data acquisition and web scraping', short: 'Collect data politely, then check every record.',
idea: R`Data arrive as files, database queries, APIs or web pages. **Scraping** is the last resort: download a page, find the table in its HTML, and turn text into typed values. Two rules come before any code. First, check that you are **allowed**: look for an official API, the terms of use and robots.txt. Second, **validate** every field, because pages contain typos, blanks and "n/a".`,
use: 'Collecting public statistics that are only published as web tables.',
symbols: [[R`n`, 'number of records wanted'], [R`r`, 'records on one page'], [R`\delta`, 'waiting time between requests'], [R`q`, 'probability that one cell is broken'], [R`c`, 'number of cells that must be valid in a record']],
objective: R`\text{requests}=\left\lceil\frac nr\right\rceil,\qquad \text{waiting time}=\Big(\left\lceil\frac nr\right\rceil-1\Big)\,\delta,\qquad E[\text{valid}]=n(1-q)^c`,
objectiveText: 'Before collecting anything, estimate how long a polite crawl takes and how many records will survive the checks.',
steps: [['One cell is fine with probability $1-q$.', R`P(\text{cell valid})=1-q`], ['If errors are independent, all $c$ cells are fine with probability', R`P(\text{record valid})=(1-q)^c`], ['Let $V_i=1$ if record $i$ is valid. Expectation is linear.', R`E\Big[\sum_{i=1}^nV_i\Big]=\sum_{i=1}^nE[V_i]=n(1-q)^c`], ['For small $q$ the loss is roughly proportional to $c$.', R`(1-q)^c\approx1-cq`]],
result: 'A small error rate per cell becomes a large loss when many cells must all be valid.',
example: ['649 records, 4 required cells, 2% broken cells, 50 records per page, 2 seconds between requests.', [R`(1-0.02)^4=0.922\ \Rightarrow\ 649\times0.922\approx599\ \text{valid}`, R`\lceil649/50\rceil=13\ \text{requests}`, R`(13-1)\times2=24\ \text{seconds of waiting}`]],
whatif: { q: 'The site changes from 50 records per page to 10, with the same 2 second wait. How much longer is the waiting?', opts: ['About five times longer', 'Two seconds longer', 'The same'], ans: 0, set: { rows: 10, delay: 2 }, why: 'Requests rise from 13 to 65, so the waiting rises from 24 to 128 seconds. Ask for larger pages where the site allows it, and never shorten the wait to make up for it.' },
fails: 'It fails when the page layout changes, when missing rows are not random (which biases the data), or when collection breaks the site’s rules or someone’s privacy.',
py: R`from io import StringIO
import pandas as pd

# a page we already have permission to use
html = """<table><tr><th>grade</th><th>absences</th></tr>
<tr><td>11</td><td>4</td></tr>
<tr><td>n/a</td><td>2</td></tr>
<tr><td>14</td><td>0</td></tr></table>"""

table = pd.read_html(StringIO(html), keep_default_na=False)[0]
table["grade"] = pd.to_numeric(table["grade"], errors="coerce")
clean = table[table["grade"].between(0, 20)]
print(len(table), "rows read,", len(clean), "valid")`,
quiz: [['What should you check first before scraping a site?', ['Whether an API or permission exists', 'How fast it responds', 'Which colours it uses'], 'Permission and official sources come first.'], ['Why wait between requests?', ['To avoid overloading the server', 'To make the HTML shorter', 'To improve model accuracy'], 'Rapid requests can harm the service and get you blocked.'], ['If 5% of cells are broken at random and a record needs 10 valid cells, about what share of records survive?', ['60%', '95%', '50%'], R`$0.95^{10}\approx0.599$.`], ['A grade cell contains "n/a". The safest action is to', ['mark it as missing and record the rejection', 'replace it with 0', 'guess a typical grade silently'], 'A zero would be read as a real, terrible grade.'], ['Records were lost mostly from one school. The remaining data are', ['biased', 'still a random sample', 'better than before'], 'Losing rows for a reason related to the data changes what the sample represents.']] });

T.push({ id: 'prep', ch: 1, title: 'Wrangling and preprocessing', short: 'Fill the gaps, fix the units, and know what it costs.',
idea: R`Real tables have holes and mixed units. **Imputation** fills a hole with a plausible value. **Scaling** puts features on a common footing so that a difference of one absence is not confused with a difference of one mark. Both steps change the data, so both must be learned from training rows and both should be questioned.`,
use: 'Hospital records, where many tests are only done for some patients.',
symbols: [[R`\mu,\sigma`, 'mean and standard deviation of a column'], [R`z`, 'a standardised value'], [R`m`, 'number of missing values'], [R`n`, 'number of rows']],
objective: R`z=\frac{x-\mu}{\sigma},\qquad x'=\frac{x-\min}{\max-\min}`,
objectiveText: 'Standardising gives mean 0 and spread 1. Min-max scaling squeezes values into the range from 0 to 1.',
steps: [['The mean of a standardised column is zero.', R`\bar z=\frac1n\sum\frac{x_i-\mu}{\sigma}=\frac{\mu-\mu}{\sigma}=0`], ['Its variance is one.', R`\frac1n\sum z_i^2=\frac1{\sigma^2}\cdot\frac1n\sum(x_i-\mu)^2=\frac{\sigma^2}{\sigma^2}=1`], ['Now fill $m$ of $n$ values with the observed mean $\\bar x$. The mean stays the same, and filled rows add nothing to the spread.', R`\sigma^2_{\text{new}}=\frac1n\Big[\sum_{\text{observed}}(x_i-\bar x)^2+m\cdot0\Big]`], ['The sum over the observed rows is $(n-m)\\sigma^2_{\\text{obs}}$.', R`\sigma^2_{\text{new}}=\Big(1-\frac mn\Big)\sigma^2_{\text{obs}}`]],
result: 'Mean imputation always shrinks the variance, by exactly the share that was missing.',
example: ['Absences 2, 4, 6 and one missing. The mean is 4.', [R`\sigma^2_{\text{obs}}=\tfrac{4+0+4}{3}=2.667`, R`\sigma^2_{\text{new}}=\tfrac{4+0+4+0}{4}=2`, R`\big(1-\tfrac14\big)\times2.667=2\quad\checkmark`]],
whatif: { q: 'Remove 60% of the absence records and fill them with the mean. What happens to the spread (standard deviation) of absences?', opts: ['It falls by more than a third', 'It stays the same', 'It grows'], ans: 0, set: { miss: .6, fill: 'Mean', scale: 'Standardise' }, why: R`It falls from 4.64 to 2.93. The formula agrees: $\sqrt{1-0.6}=0.63$. Real variety has been replaced by one repeated number.` },
fails: 'Imputation misleads when values are missing for a reason, for example when the weakest students skipped the survey. Min-max scaling fails with outliers: one extreme value squashes everyone else into a corner.',
py: R`import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("student-por.csv", sep=";")
X = df[["G1", "absences"]].astype(float)
X.loc[X.sample(frac=0.3, random_state=0).index, "absences"] = np.nan
train, test = X.iloc[:500], X.iloc[500:]

prep = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
prep.fit(train)                          # learn from training rows
Z = prep.transform(test)                 # apply to new rows
print("Missing before:", int(test["absences"].isna().sum()), "after:", int(np.isnan(Z).sum()))`,
quiz: [[R`A student has 10 absences; the mean is 4 and the standard deviation is 3. The z-score is`, ['2', '6', '3.33'], R`$(10-4)/3=2$.`], ['Filling 25% of a column with the observed mean multiplies the variance by', ['0.75', '1', '0.25'], R`$\sigma^2_{\text{new}}=(1-m/n)\,\sigma^2_{\text{obs}}$.`], ['Which model is least affected by feature scaling?', ['Decision tree', 'k-nearest neighbours', 'RBF support vector machine'], 'A tree only asks whether a value is above a cut-off, so units do not matter.'], ['A column has one extreme outlier. A more robust fill value is', ['the median', 'the mean', 'the maximum'], 'The median barely moves when one value is extreme.'], ['The test set has missing values. Fill them with', ['the value learned from the training set', 'the mean of the test set', 'zero'], 'Test data must be treated with training numbers only.']] });

T.push({ id: 'features', ch: 1, title: 'Feature engineering', short: 'Add the right column and a hard problem becomes a straight line.',
idea: R`Two rings, one inside the other, cannot be separated by a straight line. But give every point one extra number, its squared distance from the centre, and the outer ring rises above the inner one. Now a flat sheet separates them. The model did not become smarter. **The description of the data did.**`,
use: 'Turning a raw date into "day of the week" so a sales model can see weekly patterns.',
symbols: [[R`\phi(x)`, 'the feature map: the new description of a point'], [R`w`, 'the weights of a linear model'], [R`r`, 'the radius of the boundary circle']],
objective: R`\phi(x_1,x_2)=(x_1,\;x_2,\;x_1^2+x_2^2),\qquad \hat p=\sigma\big(w_0+w^\top\phi(x)\big)`,
objectiveText: R`The model is still logistic regression and still minimises cross-entropy. It simply receives $\phi(x)$ in place of $x$.`,
steps: [['The boundary is where the score equals zero.', R`w_0+w_1x_1+w_2x_2+w_3(x_1^2+x_2^2)=0`], ['In the lifted space, with $x_3=x_1^2+x_2^2$, this is a flat plane.', R`w_0+w_1x_1+w_2x_2+w_3x_3=0`], ['Back in the original space, take $w_1=w_2=0$ by symmetry.', R`x_1^2+x_2^2=-\frac{w_0}{w_3}`], ['That is a circle.', R`r=\sqrt{-w_0/w_3}`]],
result: 'A straight boundary in the new space is a curved boundary in the old one.',
example: [R`Take $w_0=-6$, $w_3=10$ and the other weights 0.`, [R`r=\sqrt{0.6}=0.775`, R`(0.3,0.4):\ 0.25\Rightarrow z=-3.5\Rightarrow\hat p=0.03\ \text{(inner)}`, R`(0.6,0.7):\ 0.85\Rightarrow z=2.5\Rightarrow\hat p=0.92\ \text{(outer)}`]],
whatif: { q: R`With $x_1^2+x_2^2$ as a third feature the model gets every fresh point right. Take that feature away and train again for 400 steps on $x_1$ and $x_2$ only. Where does accuracy end up?`, opts: ['Around 50%, like a coin toss', 'Around 75%', 'Almost 100%'], ans: 0, from: { lift: 'x₁, x₂ and x₁² + x₂²' }, set: { lift: 'x₁ and x₂ only', noise: .2 }, why: R`It falls from 100% to 49.9%. More training cannot help, because no straight line fits two rings. The one added column did all the work.` },
fails: 'Extra features can hurt. Each one adds room to overfit, and a feature that would not be known at prediction time is leakage, however well it scores.',
py: R`from sklearn.datasets import make_circles
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
import numpy as np

X, y = make_circles(649, factor=0.45, noise=0.06, random_state=0)
lifted = np.c_[X, (X ** 2).sum(axis=1)]  # add the squared radius
model = LogisticRegression()
print("Original features:", cross_val_score(model, X, y).mean().round(2))
print("With squared radius:", cross_val_score(model, lifted, y).mean().round(2))`,
quiz: [[R`In the lifted space $(x_1,x_2,x_1^2+x_2^2)$, a flat plane corresponds in the original space to`, ['a circle or a line', 'always a line', 'a square'], R`If $w_3\neq0$ it is a circle; if $w_3=0$ it is a line.`], ['A degree 2 polynomial expansion of 2 features, without the constant, has how many columns?', ['5', '4', '2'], R`$x_1,x_2,x_1^2,x_1x_2,x_2^2$.`], ['Predicting in September, which feature leaks?', ['Total absences for the whole year', 'Age', 'Distance to school'], 'The yearly total is not known in September.'], ['Adding 100 random columns to a small dataset usually', ['raises validation error', 'lowers validation error', 'has no effect on a linear model'], 'The model finds accidental patterns in the noise.'], ['The right way to judge a new feature is', ['cross-validation on training data', 'the training score', 'the test score, repeated until it improves'], 'Training scores never fall when features are added to least squares, and repeated use of the test set spoils it.']] });

T.push({ id: 'validation', ch: 2, title: 'Training and validation', short: 'A low training error proves nothing. Test on students the model has not met.',
idea: R`A flexible curve can pass near every training point and still be useless. To catch this, hide some students, fit on the rest, and measure the error on the hidden ones. **K-fold cross-validation** repeats this so that each student is hidden exactly once. In the lab, each slice of space is one fold.`,
use: 'Choosing the settings of any model before it is trusted with real decisions.',
symbols: [[R`f`, 'the true relationship'], [R`\hat f`, 'the fitted model, which depends on the training sample'], [R`\varepsilon`, R`noise with mean 0 and variance $\sigma^2$`], [R`K`, 'the number of folds'], [R`\lambda`, 'the ridge penalty on large coefficients']],
objective: R`\mathrm{CV}=\frac1K\sum_{f=1}^{K}\frac1{n_f}\sum_{i\in\text{fold }f}\big(y_i-\hat f^{(-f)}(x_i)\big)^2`,
objectiveText: R`Here $\hat f^{(-f)}$ is the model trained without fold $f$. Choose the settings with the lowest CV error.`,
steps: [['Let $y=f+\\varepsilon$ and let $\\bar f=E[\\hat f]$ be the average fit over many training sets. Split the error.', R`y-\hat f=\varepsilon+(f-\bar f)+(\bar f-\hat f)`], ['Square it and take the expectation. The cross terms vanish, because $E[\\varepsilon]=0$, $E[\\bar f-\\hat f]=0$ and the new noise is independent of the fit.', R`E[(y-\hat f)^2]=E[\varepsilon^2]+(f-\bar f)^2+E[(\hat f-\bar f)^2]`], ['Name the three parts.', R`=\underbrace{\sigma^2}_{\text{noise}}+\underbrace{(f-\bar f)^2}_{\text{bias}^2}+\underbrace{\mathrm{Var}(\hat f)}_{\text{variance}}`]],
result: 'Simple models have high bias, flexible models have high variance. Validation finds the balance, and nothing beats the noise.',
example: ['At one point the truth is 10 and the noise variance is 1. Three training sets give predictions 9, 11 and 13.', [R`\bar f=11,\quad \text{bias}^2=(10-11)^2=1`, R`\text{variance}=\tfrac{4+0+4}{3}=2.67`, R`\text{expected error}=1+2.67+1=4.67`]],
whatif: { q: 'With 30 training students, raise the degree from 3 to 12 and run all five folds. What happens?', opts: ['Training error falls, cross-validation error explodes', 'Both errors fall', 'Both errors rise'], ans: 0, set: { degree: 12, n: 30, lam: -6 }, why: 'Training error falls from 2.59 to 2.25, while cross-validation error jumps from 4.83 to 246.87. The curve bends to catch every training point and swings wildly in between.' },
fails: 'Random folds mislead when rows are related, such as repeated measurements of one student, or when time matters. And if you pick the best of many models by one score, that score becomes too optimistic. The labs on this site show test scores live so you can watch generalisation; a real project looks at the test set once.',
py: R`import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

df = pd.read_csv("student-por.csv", sep=";").sample(40, random_state=1)
for degree in (1, 3, 8):
    model = make_pipeline(StandardScaler(), PolynomialFeatures(degree), LinearRegression())
    mse = -cross_val_score(model, df[["G1"]], df["G3"], cv=5,
                           scoring="neg_mean_squared_error").mean()
    print("degree", degree, "CV error", round(mse, 2))`,
quiz: [['Low training error with high validation error is a sign of', ['overfitting', 'underfitting', 'a perfect model'], 'The model has learned details that do not repeat in new data.'], ['In 5-fold cross-validation each observation is used for validation', ['once', 'five times', 'never'], 'Each row belongs to exactly one fold.'], ['More training data mainly reduces', ['variance', 'bias', 'noise'], 'The fit becomes more stable. A line stays a line, so bias remains.'], [R`A very large ridge penalty $\lambda$ leads to`, ['high bias', 'high variance', 'zero noise'], 'Coefficients are pushed towards zero, so the model becomes too simple.'], ['The test set should be used', ['once, after all choices are made', 'to choose the polynomial degree', 'to fit the scaler'], 'Using it for choices turns it into training data.']] });
})(typeof window !== 'undefined' ? window : globalThis);
