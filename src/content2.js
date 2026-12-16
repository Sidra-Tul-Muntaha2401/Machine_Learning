/* CONTENT: chapters 4 to 6. In every quiz the first option is the correct one; the page shuffles them. */
(function (root) {
'use strict';
const R = String.raw, T = root.TOPICS = root.TOPICS || [];

T.push({ id: 'knn', ch: 3, title: 'k-nearest neighbours', short: 'Ask the k most similar students and take a vote.',
idea: R`To judge a new student, find the **k most similar** past students and count how many were at risk. There is no training: the data are the model. A small k listens to a few close neighbours and reacts to every quirk. A large k asks a crowd, and the crowd mostly repeats the majority.`,
use: 'Suggesting a product because the customers most like you bought it.',
symbols: [[R`N_k(x)`, R`the set of the $k$ training points closest to $x$`], [R`d(x,x_i)`, 'the distance to training point i'], [R`y_i`, '1 if that student was at risk, 0 otherwise'], [R`V`, 'volume of the ball that just contains the neighbours']],
objective: R`\hat p(x)=\frac1k\sum_{i\in N_k(x)}y_i,\qquad \hat y=\mathbf 1[\hat p(x)\ge0.5]`,
objectiveText: R`There is no loss to minimise while fitting. The only choice is $k$ (and the distance), made by cross-validation.`,
steps: [['Draw a ball around $x$ that holds $k$ points, $k_1$ of them at risk. Estimate each density by count over volume.', R`P(x\mid1)\approx\frac{k_1}{n_1V},\qquad P(x)\approx\frac{k}{nV}`], ['The prior is the overall share at risk.', R`P(1)\approx\frac{n_1}{n}`], ['Apply Bayes’ rule.', R`P(1\mid x)=\frac{P(x\mid1)P(1)}{P(x)}\approx\frac{\frac{k_1}{n_1V}\cdot\frac{n_1}{n}}{\frac{k}{nV}}`], ['Everything cancels except the counts.', R`P(1\mid x)\approx\frac{k_1}{k}`]],
result: 'The vote share is not a trick. It is an estimate of the true probability near x.',
example: ['A new student is at (8, 12). Neighbours: (6, 12) at risk, (7, 10) at risk, (9, 14) passed, (8, 9) at risk, (12, 12) passed.', [R`d=2,\;\;\sqrt{1+4}=2.24,\;\;\sqrt{1+4}=2.24,\;\;3,\;\;4`, R`k=3:\ \hat p=\tfrac{1+1+0}{3}=0.67\Rightarrow\text{at risk}`, R`k=5:\ \hat p=\tfrac{1+1+0+1+0}{5}=0.6\Rightarrow\text{at risk}`]],
whatif: { q: 'A student has 8 marks and 12 absences. With k = 9 the verdict is "at risk". Raise k to 41. What is the new verdict?', opts: ['Likely to pass', 'Still at risk', 'The vote is tied'], ans: 0, set: { k: 41, g: 8, a: 12, metric: 'Euclidean' }, why: 'It flips to "likely to pass", and the share of at-risk students found in the test set drops from 70% to 35%. A wide vote includes many ordinary students, so the rare class is outvoted.' },
fails: 'It struggles with many features, with unscaled features, and with rare classes. Every prediction compares against every stored student, so it is slow on large data.',
py: R`import pandas as pd
from sklearn.model_selection import cross_val_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("student-por.csv", sep=";")
X, y = df[["G1", "absences"]], (df["G3"] < 10).astype(int)
for k in (1, 9, 41):
    model = make_pipeline(StandardScaler(), KNeighborsClassifier(k))
    recall = cross_val_score(model, X, y, cv=5, scoring="recall").mean()
    print("k =", k, "finds", round(100 * recall), "% of at-risk students")`,
quiz: [['With k equal to the whole training set, kNN always predicts', ['the majority class', 'the nearest point’s class', 'at random'], 'Everyone votes every time, so the larger class always wins.'], ['Very small k usually gives', ['low bias and high variance', 'high bias and low variance', 'low bias and low variance'], 'It follows the training points closely, including their noise.'], ['Why is an odd k convenient with two classes?', ['Votes cannot tie', 'It is faster', 'It removes noise'], 'An odd number of votes always has a majority.'], ['When does kNN do most of its work?', ['When predicting', 'When training', 'When splitting the data'], 'Training only stores the data.'], ['Why scale features before kNN?', ['Otherwise the feature with the largest numbers controls the distance', 'kNN cannot read decimals', 'Scaling reduces the number of points'], 'Distance adds up gaps, so units matter.']] });

T.push({ id: 'nb', ch: 3, title: 'Naive Bayes', short: 'Start with a prior belief, then multiply in each piece of evidence.',
idea: R`Before seeing any grades, a student has some chance of being at risk: the **prior**. Each piece of evidence multiplies that belief up or down. The method is called naive because it treats the pieces of evidence as **independent once the class is known**. Two grades from the same student clearly are not, yet the ranking it gives is often good.`,
use: 'The classic spam filter, which multiplies the evidence of each word in an email.',
symbols: [[R`P(c)`, R`prior probability of class $c$`], [R`P(x_j\mid c)`, R`likelihood of feature $j$ in class $c$`], [R`\mu_{cj},\sigma^2_{cj}`, R`mean and variance of feature $j$ in class $c$`], [R`P(c\mid x)`, 'posterior: belief after the evidence']],
objective: R`P(c\mid x)=\frac{P(c)\prod_jP(x_j\mid c)}{\sum_{c'}P(c')\prod_jP(x_j\mid c')},\qquad P(x_j\mid c)=\frac{1}{\sqrt{2\pi\sigma_{cj}^2}}\,e^{-\frac{(x_j-\mu_{cj})^2}{2\sigma_{cj}^2}}`,
objectiveText: 'Training maximises the likelihood of the data, which has a closed-form answer: the class shares, means and variances.',
steps: [['Start from Bayes’ rule.', R`P(c\mid x)=\frac{P(x\mid c)P(c)}{P(x)}`], ['Naive assumption: features are independent given the class.', R`P(x\mid c)=\prod_{j=1}^pP(x_j\mid c)`], ['Find the best mean. Write the Gaussian log-likelihood of one feature in class $c$.', R`\ell(\mu)=-\frac{n_c}2\ln(2\pi\sigma^2)-\frac1{2\sigma^2}\sum_{i\in c}(x_i-\mu)^2`], ['Differentiate and set to zero.', R`\ell'(\mu)=\frac1{\sigma^2}\sum_{i\in c}(x_i-\mu)=0\Rightarrow\hat\mu=\frac1{n_c}\sum_{i\in c}x_i`], ['Compare classes in logs so tiny products do not underflow.', R`\hat y=\arg\max_c\Big[\ln P(c)+\sum_j\ln P(x_j\mid c)\Big]`]],
result: 'Training is just counting and averaging, which is why it is so fast.',
example: [R`The prior for at risk is 0.2. First grades follow $N(8,2^2)$ for at-risk students and $N(12,2^2)$ for the others. A student scores 9.`, [R`P(9\mid\text{risk})=0.1995\,e^{-1/8}=0.176,\quad P(9\mid\text{pass})=0.1995\,e^{-9/8}=0.0648`, R`0.2\times0.176=0.0352,\qquad0.8\times0.0648=0.0518`, R`P(\text{risk}\mid9)=\frac{0.0352}{0.0352+0.0518}=0.40`]],
whatif: { q: 'A student has grades 9 and 10. With a 16% prior the final belief is 32.5%. What does a 50% prior give?', opts: ['About 72%', 'About 50%', 'Still about 33%'], ans: 0, set: { prior: .5, g: 9, h: 10 }, why: R`It rises to 71.6%. The evidence is unchanged, but the odds are multiplied by the prior odds: from $0.16/0.84=0.19$ to $1$. Rare conditions need strong evidence.` },
fails: 'Correlated features are counted twice, so its probabilities are often too extreme even when its ranking is fine. The bell curve is also a poor fit for skewed columns such as absences.',
py: R`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB

df = pd.read_csv("student-por.csv", sep=";")
X, y = df[["G1", "G2"]], (df["G3"] < 10).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)

model = GaussianNB().fit(X_train, y_train)
new = pd.DataFrame({"G1": [9], "G2": [10]})
print("Class means:\n", model.theta_.round(2))
print("P(at risk) =", model.predict_proba(new)[0, 1].round(3))`,
quiz: [['The naive assumption says the features are', ['independent given the class', 'independent of the class', 'all normally distributed'], 'The Gaussian shape is a separate choice. The naive part is conditional independence.'], ['Why add logarithms in place of multiplying probabilities?', ['To avoid numerical underflow', 'To change the ranking of classes', 'To remove the prior'], 'A product of many small numbers becomes zero on a computer. Logs keep the same ordering.'], ['Two features are exact copies of each other. Naive Bayes will', ['count the same evidence twice', 'ignore one of them', 'fail to train'], 'It multiplies both likelihoods as if they were new information.'], [R`Prior 0.1. Evidence is 9 times more likely under "at risk". The posterior is`, ['0.5', '0.9', '0.1'], R`Prior odds $0.1/0.9=1/9$. Times 9 gives odds of 1, so the probability is 0.5.`], ['The maximum likelihood estimate of a Gaussian mean is', ['the sample mean', 'the sample median', 'zero'], R`Setting $\ell'(\mu)=0$ gives the average.`]] });

T.push({ id: 'linear', ch: 3, title: 'Linear regression', short: 'Fit the sheet that leaves the shortest total of squared misses.',
idea: R`Give each feature a weight, add them up, and you have a prediction. With two features the model is a flat sheet. Learning tilts and lifts that sheet until the vertical gaps to the points, the **residuals**, are as small as possible overall. You can solve it exactly with algebra or roll downhill with gradient descent. Both reach the same sheet.`,
use: 'Estimating a house price from its size, age and location.',
symbols: [[R`\beta`, 'the weights, with the intercept first'], [R`X`, 'the feature matrix with a leading column of ones'], [R`e=y-X\beta`, 'the residuals'], [R`\eta`, 'the learning rate'], [R`R^2`, 'share of the variation explained']],
objective: R`J(\beta)=\frac1n\lVert y-X\beta\rVert^2=\frac1n\sum_{i=1}^n\big(y_i-x_i^\top\beta\big)^2`,
objectiveText: 'Mean squared error. It is a convex bowl, so there is one lowest point and no false bottoms.',
steps: [['Expand the squared length.', R`nJ(\beta)=y^\top y-2\beta^\top X^\top y+\beta^\top X^\top X\beta`], ['Take the gradient.', R`\nabla J(\beta)=\frac2nX^\top(X\beta-y)`], ['Set it to zero: the normal equations.', R`X^\top X\hat\beta=X^\top y\;\Rightarrow\;\hat\beta=(X^\top X)^{-1}X^\top y`], ['Or step downhill repeatedly.', R`\beta\leftarrow\beta-\eta\,\frac2nX^\top(X\beta-y)`], [R`The error $\beta-\hat\beta$ is multiplied by $I-\eta H$ with $H=\frac2nX^\top X$, so it shrinks only if`, R`0<\eta<\frac{2}{\lambda_{\max}(H)}`]],
result: R`The residuals of the best fit are at right angles to every column of $X$. Above the limit on $\eta$, gradient descent diverges.`,
example: ['Points (1, 2), (2, 3) and (3, 5). The means are 2 and 3.333.', [R`\beta_1=\frac{(-1)(-1.333)+0+(1)(1.667)}{1+0+1}=1.5`, R`\beta_0=3.333-1.5\times2=0.333`, R`\mathrm{MSE}=\tfrac13(0.167^2+0.333^2+0.167^2)=0.056`]],
whatif: { q: 'The learning rate 0.5 settles in about 55 updates. What will 0.6 do?', opts: ['The loss grows without limit', 'It settles a little faster', 'It settles at a worse answer'], ans: 0, from: { rate: .5 }, set: { rate: .6, use: 'Both earlier grades' }, why: R`After 26 updates the training error passes one million. The two grades are highly correlated, so $\lambda_{\max}(H)\approx3.7$ and the limit is $2/3.7\approx0.54$. The value 0.6 is on the wrong side of it.` },
fails: 'It fails when the relationship bends, when a few outliers pull the sheet (errors are squared), and when features nearly repeat each other, which makes individual weights unstable.',
py: R`import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

df = pd.read_csv("student-por.csv", sep=";")
X_train, X_test, y_train, y_test = train_test_split(
    df[["G1", "G2"]], df["G3"], test_size=0.2, random_state=0)

model = LinearRegression().fit(X_train, y_train)
pred = model.predict(X_test)
print("Weights:", model.coef_.round(2), "intercept:", round(model.intercept_, 2))
print("Test MSE:", round(mean_squared_error(y_test, pred), 2), "R2:", round(r2_score(y_test, pred), 2))`,
quiz: [['The normal equations are', [R`$X^\top X\beta=X^\top y$`, R`$X\beta=y$`, R`$X^\top\beta=y$`], 'They come from setting the gradient of the squared error to zero.'], ['Why does squared error react strongly to outliers?', ['A residual twice as long counts four times', 'It ignores small residuals', 'It removes the sign'], 'Squaring makes large misses dominate the sum.'], [R`$R^2=0$ on a test set means the model is`, ['no better than predicting the mean of that set', 'perfect', 'always wrong'], R`$R^2=1-\mathrm{SS}_{res}/\mathrm{SS}_{tot}$, which is 0 when both sums are equal.`], ['Gradient descent on this loss has', ['no local minima other than the global one', 'many local minima', 'no minimum'], 'The loss is convex.'], [R`Predictions 10 and 14, true values 12 and 13. The MSE is`, ['2.5', '1.5', '5'], R`$(4+1)/2=2.5$.`]] });

T.push({ id: 'logistic', ch: 3, title: 'Logistic regression', short: 'Bend a straight line into a probability.',
idea: R`A weighted sum can be any number, but a probability must lie between 0 and 1. The **sigmoid** curve bends one into the other. In the lab the flat sheet bends into an S-shaped hillside: at the bottom are students who will almost surely pass, at the top those who probably will not. The **threshold** decides how high up the hill someone must be before you raise a flag.`,
use: 'Estimating the chance that a customer will leave next month.',
symbols: [[R`z=w^\top x+b`, 'the score (log-odds)'], [R`\sigma(z)`, 'the sigmoid function'], [R`\hat p`, 'predicted probability of being at risk'], [R`t`, 'decision threshold']],
objective: R`J(w,b)=-\frac1n\sum_{i=1}^n\Big[y_i\ln\hat p_i+(1-y_i)\ln(1-\hat p_i)\Big],\qquad \hat p=\sigma(z)=\frac1{1+e^{-z}}`,
objectiveText: 'Binary cross-entropy. A confident wrong answer costs far more than an unsure one.',
steps: [['Each label is a coin toss with probability $\\hat p_i$. Write both cases in one expression.', R`P(y_i\mid x_i)=\hat p_i^{\,y_i}(1-\hat p_i)^{1-y_i}`], ['Multiply over students, take the logarithm, change the sign and average: this is the loss above.', R`J=-\frac1n\ln\prod_iP(y_i\mid x_i)`], ['The sigmoid has a tidy derivative.', R`\sigma'(z)=\frac{e^{-z}}{(1+e^{-z})^2}=\sigma(z)\big(1-\sigma(z)\big)`], ['Chain rule for one student.', R`\frac{\partial J_i}{\partial z}=\frac{\hat p-y}{\hat p(1-\hat p)}\cdot\hat p(1-\hat p)=\hat p-y`], ['Multiply by the input and average.', R`\nabla_wJ=\frac1n\sum_i(\hat p_i-y_i)\,x_i`]],
result: 'The gradient is simply prediction minus truth, times the input. The awkward terms cancel exactly.',
example: [R`One at-risk student ($y=1$) has standardised grade $-2$. The weights are $b=-2$, $w=-1.5$ and $\eta=0.5$.`, [R`z=-2+3=1,\quad\hat p=\sigma(1)=0.731,\quad J=-\ln0.731=0.313`, R`\nabla_b=0.731-1=-0.269,\quad\nabla_w=(-0.269)(-2)=0.538`, R`b=-1.866,\;w=-1.769\Rightarrow z=1.672,\;\hat p=0.842`]],
whatif: { q: 'Count each at-risk student five times while training. What happens on the test set?', opts: ['More at-risk students are found, with more false alarms', 'Both recall and precision rise', 'Nothing, because the data are the same'], ans: 0, set: { weight: 5, t: .5, rate: 1 }, why: 'Recall rises from 70% to 80% while precision falls from 73.7% to 50%. Lowering the threshold to 0.2 gives the same trade. You are choosing which mistake you prefer, not removing mistakes.' },
fails: R`The boundary is always straight in the given features, so curved patterns need engineered features. If the classes separate perfectly, the weights grow forever unless you add a penalty.`,
py: R`import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import train_test_split

df = pd.read_csv("student-por.csv", sep=";")
X, y = df[["G1", "absences"]], (df["G3"] < 10).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)

p = LogisticRegression().fit(X_train, y_train).predict_proba(X_test)[:, 1]
for t in (0.5, 0.2):
    flag = p >= t
    print("threshold", t, "recall", round(recall_score(y_test, flag), 2),
          "precision", round(precision_score(y_test, flag), 2))`,
quiz: [[R`$\sigma(0)$ equals`, ['0.5', '0', '1'], R`$1/(1+e^0)=1/2$.`], ['The gradient of cross-entropy with respect to the score $z$ is', [R`$\hat p-y$`, R`$y-\hat p^2$`, R`$\hat p(1-\hat p)$`], 'The derivative of the sigmoid cancels the denominator.'], ['Lowering the decision threshold', ['can only raise recall or leave it unchanged', 'can only raise precision', 'changes the weights'], 'More students are flagged, so more of the true cases are caught.'], [R`An at-risk student ($y=1$) receives $\hat p=0.01$. The loss is about`, ['4.6', '0.01', '0.99'], R`$-\ln0.01=4.605$.`], ['The decision boundary of plain logistic regression is', ['linear in the features', 'always S-shaped', 'a circle'], R`$\hat p=t$ means $w^\top x+b$ equals a constant, which is a straight line.`]] });

T.push({ id: 'svm', ch: 3, title: 'Support vector machines', short: 'Find the widest street between two groups.',
idea: R`Many lines can separate two groups. The SVM picks the one in the middle of the **widest street**. Only the students at the edge of the street, or on the wrong side of it, hold it in place. They are the **support vectors**. Move anyone else and nothing changes. The penalty C says how much a violation costs.`,
use: 'Sorting documents by topic, where there are many features and few examples.',
symbols: [[R`w,b`, 'direction and position of the boundary'], [R`t_i\in\{-1,+1\}`, R`label ($+1$ means at risk)`], [R`\xi_i`, 'how far student i violates the margin'], [R`C`, 'cost of a violation'], [R`\alpha_i`, 'influence of student i in the dual'], [R`K(x,x')`, 'kernel: similarity in a lifted space']],
objective: R`\min_{w,b}\;\tfrac12\lVert w\rVert^2+C\sum_{i=1}^n\max\big(0,\;1-t_i(w^\top x_i+b)\big)`,
objectiveText: 'The first term widens the street. The second, the hinge loss, charges for every student inside it or on the wrong side.',
steps: [['The distance from a point to the line $w^\\top x+b=0$ is', R`\frac{|w^\top x+b|}{\lVert w\rVert}`], ['Scale $w$ so the closest points satisfy $|w^\\top x+b|=1$. The full street is then', R`\text{margin}=\frac2{\lVert w\rVert}`], ['Widening the street means shrinking $\\lVert w\\rVert$. Add a multiplier $\\alpha_i\\ge0$ for each constraint.', R`\mathcal L=\tfrac12\lVert w\rVert^2-\sum_i\alpha_i\big[t_i(w^\top x_i+b)-1\big]`], ['Set the derivatives to zero.', R`w=\sum_i\alpha_it_ix_i,\qquad\sum_i\alpha_it_i=0`], ['Substitute back. The data appear only in dot products, so any kernel can replace them.', R`\max_\alpha\sum_i\alpha_i-\tfrac12\sum_{i,j}\alpha_i\alpha_jt_it_jK(x_i,x_j),\quad0\le\alpha_i\le C`]],
result: R`The upper limit $C$ comes from the soft margin. Students with $\alpha_i=0$ have no effect on the answer.`,
example: [R`Take $w=(1,1)$, $b=-3$, $C=1$ and three points.`, [R`(3,2),\ t=+1:\ f=2\Rightarrow\text{hinge}=0`, R`(2,1.5),\ t=+1:\ f=0.5\Rightarrow0.5;\qquad(2,2),\ t=-1:\ f=1\Rightarrow2`, R`J=\tfrac12(2)+0.5+2=3.5,\qquad\text{margin}=2/\sqrt2=1.41`]],
whatif: { q: R`Lower the penalty from $C=1$ to $C=0.01$. What happens?`, opts: ['More support vectors, and most at-risk students are missed', 'Fewer support vectors and better recall', 'The boundary stops existing'], ans: 0, set: { c: -2, kernel: 'Linear' }, why: 'Support vectors rise from 81 to 156 and the at-risk students found fall from 75% to 15%. When mistakes are cheap, the widest street wins, even if it runs over the smaller class.' },
fails: 'It needs scaled features and careful tuning, becomes slow with many thousands of rows, and gives a score, not a probability. It also neglects a rare class unless its errors are weighted.',
py: R`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

df = pd.read_csv("student-por.csv", sep=";")
X, y = df[["G1", "G2"]], (df["G3"] < 10).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)
for C in (0.01, 1):
    model = make_pipeline(StandardScaler(), SVC(kernel="linear", C=C)).fit(X_train, y_train)
    print("C =", C, "support vectors:", model[-1].n_support_.sum(),
          "accuracy:", round(model.score(X_test, y_test), 3))`,
quiz: [[R`If $\lVert w\rVert=4$, the margin width is`, ['0.5', '2', '8'], R`$2/\lVert w\rVert=2/4$.`], ['Removing a training point that is not a support vector', ['leaves the boundary unchanged', 'moves the boundary slightly', 'makes the margin zero'], R`Its $\alpha_i$ is 0, so it does not enter $w$.`], [R`The hinge loss of a correct point with $t\,f(x)=1.7$ is`, ['0', '0.7', '1.7'], R`$\max(0,1-1.7)=0$.`], [R`Increasing $C$ tends to`, ['narrow the margin and fit the training data more closely', 'widen the margin', 'remove the kernel'], 'Violations cost more, so the model works harder to avoid them.'], ['What does the kernel trick avoid?', ['Computing the lifted coordinates explicitly', 'Using labels', 'Solving an optimisation problem'], 'It computes the dot product in the lifted space directly from the original points.']] });

T.push({ id: 'tree', ch: 3, title: 'Decision trees', short: 'Twenty questions, chosen by arithmetic.',
idea: R`A tree asks yes-or-no questions: is the first grade at most 8.5? Each answer leads to another question until a group is nearly pure. The art is choosing the question. The tree tries **every possible cut on every feature** and keeps the one that lowers impurity the most. You can read the result aloud, which few other models allow.`,
use: 'Loan decisions, where the bank must be able to explain the reason.',
symbols: [[R`p`, 'share of at-risk students in a group'], [R`G(p),H(p)`, 'Gini impurity and entropy'], [R`n_L,n_R`, 'group sizes after a split'], [R`\Delta`, 'impurity removed by the split']],
objective: R`\Delta=I(p)-\frac{n_L}nI(p_L)-\frac{n_R}nI(p_R),\qquad G(p)=2p(1-p),\quad H(p)=-p\log_2p-(1-p)\log_2(1-p)`,
objectiveText: R`At each group, choose the feature and cut-off with the largest $\Delta$. This is greedy: each choice is the best right now, not necessarily in the long run.`,
steps: [['Draw a random student and guess the class at random, using the group’s own shares. The chance of being wrong is', R`G=\sum_cp_c(1-p_c)=1-\sum_cp_c^2`], ['With two classes this becomes', R`G=1-p^2-(1-p)^2=2p(1-p)`], ['It is zero for a pure group and largest for an even mix.', R`G'(p)=2-4p=0\Rightarrow p=\tfrac12,\quad G=\tfrac12`], ['The parent’s share is the weighted mean of the children’s shares.', R`p=\frac{n_L}np_L+\frac{n_R}np_R`], [R`$G$ is concave, so by Jensen’s inequality a split never increases impurity.`, R`G(p)\ge\frac{n_L}nG(p_L)+\frac{n_R}nG(p_R)`]],
result: 'Training impurity can always be pushed lower, and that is exactly why an unlimited tree overfits.',
example: ['A group of 10 has 4 at risk. A cut gives a left group of 4 with 3 at risk and a right group of 6 with 1.', [R`G=2(0.4)(0.6)=0.48`, R`G_L=2(0.75)(0.25)=0.375,\quad G_R=2(\tfrac16)(\tfrac56)=0.278`, R`\Delta=0.48-0.4(0.375)-0.6(0.278)=0.163`]],
whatif: { q: 'Allow depth 7 and groups as small as one student. Compared with depth 3, what happens?', opts: ['Training accuracy rises, test accuracy falls', 'Both rise', 'Both fall'], ans: 0, set: { depth: 7, leaf: 1, criterion: 'Gini' }, why: 'Training accuracy rises from 92.3% to 94.0% while test accuracy falls from 92.3% to 88.5%. The extra questions describe individual students, not general rules.' },
fails: 'A small change in the data can change the first question, and then everything below it. Trees draw slanted boundaries as clumsy staircases and cannot predict beyond the range they have seen.',
py: R`import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text

df = pd.read_csv("student-por.csv", sep=";")
X, y = df[["G1", "absences"]], (df["G3"] < 10).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=0)

tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X_train, y_train)
print(export_text(tree, feature_names=list(X.columns)))
print("Test accuracy:", round(tree.score(X_test, y_test), 3))`,
quiz: [['The Gini impurity of a group with 5 at risk and 5 not is', ['0.5', '0', '1'], R`$2\times0.5\times0.5=0.5$, the maximum for two classes.`], ['The entropy of a pure group is', ['0', '1', '0.5'], 'There is no uncertainty left.'], ['Tree boundaries on two features are made of', ['lines parallel to the axes', 'circles', 'lines at any angle'], 'Each question looks at one feature only.'], ['Which setting reduces overfitting?', ['A smaller maximum depth', 'A smaller minimum group size', 'More depth'], 'Fewer questions means a simpler model.'], ['Choosing splits one at a time is called greedy because', ['it does not look ahead to later splits', 'it uses all the memory', 'it always finds the best tree'], 'The best first question may not lead to the best whole tree.']] });

T.push({ id: 'forest', ch: 3, title: 'Random forests', short: 'One tree is jumpy. A crowd of different trees is steady.',
idea: R`Trees are unstable, and that can be turned into a strength. Grow many trees, each on a **random resample** of the students and with **random features** at every split, then average them. Each tree makes its own mistakes, and the mistakes partly cancel. As a bonus, each tree skips about a third of the students, so they can be used to test it for free.`,
use: 'Predicting demand from a table of mixed business data, with little tuning.',
symbols: [[R`B`, 'number of trees'], [R`p_b(x)`, 'prediction of tree b'], [R`\rho`, 'correlation between the predictions of two trees'], [R`\sigma^2`, 'variance of a single tree'], [R`\text{OOB}`, 'out-of-bag: students a tree did not see']],
objective: R`\hat p(x)=\frac1B\sum_{b=1}^Bp_b(x),\qquad p_b\ \text{grown on a bootstrap sample}`,
objectiveText: 'Each tree still minimises impurity greedily. The forest itself is just an average.',
steps: [['Let each tree have variance $\\sigma^2$ and each pair of trees covariance $\\rho\\sigma^2$.', R`\mathrm{Var}\Big(\frac1B\sum_bT_b\Big)=\frac1{B^2}\Big[B\sigma^2+B(B-1)\rho\sigma^2\Big]`], ['Simplify.', R`=\rho\sigma^2+\frac{1-\rho}B\sigma^2`], ['More trees remove the second term only.', R`B\to\infty:\quad\mathrm{Var}\to\rho\sigma^2`], ['Random features lower $\\rho$. And a student is missed by one bootstrap sample with probability', R`\Big(1-\frac1n\Big)^n\to e^{-1}\approx0.368`]],
result: 'Adding trees never removes the part caused by trees being alike. That is why the forest forces them to differ.',
example: [R`Let $\sigma^2=4$ and $\rho=0.3$.`, [R`B=1:\ 4`, R`B=10:\ 0.3(4)+\tfrac{0.7}{10}(4)=1.48`, R`B=100:\ 0.3(4)+\tfrac{0.7}{100}(4)=1.228\quad(\text{limit }1.2)`]],
whatif: { q: 'With depth 10, going from 1 tree to 40 lowers the out-of-bag error from 0.082 to 0.065. What will 80 trees give?', opts: ['Almost the same, about 0.064', 'About half, near 0.03', 'A higher error, because it overfits'], ans: 0, set: { trees: 80, depth: 10, mf: '1 (random)' }, why: R`It gives 0.064. Only the term $\frac{1-\rho}{B}\sigma^2$ shrinks with more trees, and by 40 trees it is already small.` },
fails: 'It is harder to explain than one tree, cannot predict beyond the range of the training data, and may ignore a rare class unless the threshold or weights are adjusted.',
py: R`import pandas as pd
from sklearn.ensemble import RandomForestClassifier

df = pd.read_csv("student-por.csv", sep=";")
X = df[["G1", "absences", "failures", "studytime", "age"]]
y = (df["G3"] < 10).astype(int)

forest = RandomForestClassifier(300, max_depth=6, oob_score=True, random_state=0).fit(X, y)
print("Out-of-bag accuracy:", round(forest.oob_score_, 3))
for name, v in sorted(zip(X.columns, forest.feature_importances_), key=lambda t: -t[1]):
    print(name, round(v, 2))`,
quiz: [['A bootstrap sample of n students is drawn', ['with replacement', 'without replacement', 'only from the test set'], 'That is why some students appear twice and others not at all.'], ['About what share of students is left out of one large bootstrap sample?', ['37%', '50%', '10%'], R`$(1-1/n)^n\to e^{-1}=0.368$.`], ['Trying random features at each split mainly', ['makes the trees less alike', 'makes each tree more accurate', 'reduces the number of trees'], R`It lowers the correlation $\rho$ between trees.`], ['As the number of trees grows, the variance of the forest approaches', [R`$\rho\sigma^2$`, '0', R`$\sigma^2$`], 'The shared part of the variance cannot be averaged away.'], ['The out-of-bag error is useful because', ['it estimates test error without a separate validation set', 'it is always zero', 'it measures training speed'], 'Each student is judged only by trees that never saw them.']] });

T.push({ id: 'pca', ch: 4, title: 'Principal component analysis', short: 'Find the direction in which the cloud is longest.',
idea: R`Three grades from the same student mostly repeat one another, so the cloud of points is long and thin like a cigar. PCA finds its longest direction, then the next longest at right angles, and so on. Keep the first few and you have fewer numbers per student with little lost. In the lab, the red arrow is swung into place by **multiplying it by the covariance matrix** again and again.`,
use: 'Compressing hundreds of correlated sensor readings into a handful.',
symbols: [[R`\Sigma`, 'covariance matrix of the standardised data'], [R`v_j`, 'unit vector: principal direction j'], [R`\lambda_j`, 'variance along that direction'], [R`z=V_q^\top x`, R`the $q$ new coordinates`], [R`\hat x=V_qz`, 'the reconstruction']],
objective: R`\max_{v}\;v^\top\Sigma v\quad\text{subject to}\quad v^\top v=1`,
objectiveText: 'Find the unit direction with the largest variance. This is the same as finding the line with the smallest squared reconstruction error.',
steps: [['The variance of centred data along $v$ is', R`\frac1n\sum_i(v^\top x_i)^2=v^\top\Big(\frac1n\sum_ix_ix_i^\top\Big)v=v^\top\Sigma v`], ['Add a Lagrange multiplier for the length of $v$.', R`\mathcal L=v^\top\Sigma v-\lambda(v^\top v-1)`], ['Set the gradient to zero: an eigenvector equation.', R`2\Sigma v-2\lambda v=0\Rightarrow\Sigma v=\lambda v`], ['The variance achieved is the eigenvalue, so take the largest.', R`v^\top\Sigma v=\lambda v^\top v=\lambda`], ['Why repeated multiplication finds it: write the start as $\\sum_jc_jv_j$.', R`\Sigma^mv=\sum_jc_j\lambda_j^mv_j\approx c_1\lambda_1^mv_1`]],
result: R`The share of variance kept by $q$ components is $\sum_{j\le q}\lambda_j\big/\sum_j\lambda_j$.`,
example: [R`Two standardised grades with correlation 0.8.`, [R`\Sigma=\begin{pmatrix}1&0.8\\0.8&1\end{pmatrix}\Rightarrow\lambda_1=1.8,\ \lambda_2=0.2,\ v_1=\tfrac1{\sqrt2}(1,1)`, R`\text{variance kept}=1.8/2=90\%`, R`x=(1,0.5):\ z=\tfrac{1.5}{\sqrt2}=1.06,\quad\hat x=(0.75,0.75)`]],
whatif: { q: 'One component keeps 91.3% of the variance of the three grades. Switch to study time, absences and going out. How much does one component keep now?', opts: ['About 40%', 'About 90%', 'About 5%'], ans: 0, set: { use: 'Study time, absences, going out', q: 1, flat: 1 }, why: 'Only 39.6%, barely above the 33.3% of three unrelated columns. PCA compresses repetition. Where columns do not repeat each other, there is nothing to compress.' },
fails: 'It only sees straight directions, it is dominated by features with large units unless you standardise, and the direction with the most variance is not always the one that separates the classes.',
py: R`import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("student-por.csv", sep=";")
for cols in (["G1", "G2", "G3"], ["studytime", "absences", "goout"]):
    Z = StandardScaler().fit_transform(df[cols])
    pca = PCA().fit(Z)
    print(cols, "variance kept:", pca.explained_variance_ratio_.round(3))`,
quiz: [['The first principal component is the direction of', ['largest variance', 'best class separation', 'smallest variance'], 'PCA never looks at the labels.'], [R`Eigenvalues 3, 1 and 1. Keeping one component retains`, ['60%', '33%', '75%'], R`$3/(3+1+1)=0.6$.`], ['Principal directions are', ['at right angles to each other', 'parallel', 'always along the original axes'], 'Eigenvectors of a symmetric matrix can be chosen orthogonal.'], ['Why standardise first when units differ?', ['So that no feature dominates just because of its units', 'So that eigenvalues become zero', 'Because PCA needs labels'], 'Variance depends on units.'], [R`Power iteration is slow when`, [R`$\lambda_1$ and $\lambda_2$ are close`, R`$\lambda_1$ is much larger than $\lambda_2$`, 'the data are centred'], R`The unwanted part shrinks like $(\lambda_2/\lambda_1)^m$.`]] });

T.push({ id: 'manifold', ch: 4, title: 'Manifold learning', short: 'Unroll a curved sheet without tearing it.',
idea: R`An ant walking on a rolled-up carpet thinks the world is flat. The straight line between two layers is short, but the ant’s path is long. Manifold methods take the ant’s view. **Isomap** measures paths through neighbours. **LLE** remembers how each point is built from its neighbours. Classical **MDS** keeps straight-line distances, so it cannot unroll anything.`,
use: 'Exploring images of one object seen from many angles, where the angle is the hidden coordinate.',
symbols: [[R`D`, 'matrix of pairwise distances'], [R`J=I-\frac1n\mathbf 1\mathbf 1^\top`, 'the centring matrix'], [R`B`, 'matrix of dot products'], [R`w_{ij}`, 'weight of neighbour j when rebuilding point i'], [R`z_i`, 'new low-dimensional coordinates']],
objective: R`\text{MDS: }\min_Z\lVert B-ZZ^\top\rVert_F^2,\qquad\text{LLE: }\min_Z\sum_i\Big\lVert z_i-\sum_jw_{ij}z_j\Big\rVert^2`,
objectiveText: 'Isomap uses the MDS objective, but with shortest-path distances in place of straight lines.',
steps: [['For centred points, squared distances contain dot products.', R`d_{ij}^2=\lVert x_i\rVert^2+\lVert x_j\rVert^2-2x_i^\top x_j`], ['Subtract the row and column means and add back the overall mean. The squared lengths cancel.', R`B_{ij}=-\tfrac12\big(d_{ij}^2-\overline{d_{i\cdot}^2}-\overline{d_{\cdot j}^2}+\overline{d_{\cdot\cdot}^2}\big)=x_i^\top x_j`], ['In matrix form, then factorise by eigenvalues.', R`B=-\tfrac12JD^{(2)}J=V\Lambda V^\top`], ['The two largest eigenvalues give the best flat map.', R`z_i=\big(\sqrt{\lambda_1}\,v_{1i},\;\sqrt{\lambda_2}\,v_{2i}\big)`], ['Isomap changes one thing: the distance.', R`d_{ij}=\min_{\text{paths }i\to j}\ \sum_{(a,b)\in\text{path}}\lVert x_a-x_b\rVert`]],
result: 'Choose the distance that matches the surface and ordinary linear algebra does the unrolling.',
example: ['Three points sit on a bent wire. Neighbouring gaps are 3 and 4, and the straight line between the ends is 5.', [R`\text{Isomap path}:\ d_{13}=3+4=7,\ \text{not}\ 5`, R`D^{(2)}=\begin{pmatrix}0&9&49\\9&0&16\\49&16&0\end{pmatrix}`, R`z=(-3.33,\,-0.33,\,3.67):\ \text{the wire, straightened}`]],
whatif: { q: 'With 6 neighbours, Isomap unrolls the sheet well. Use 14 neighbours. What happens to its agreement with the true distances?', opts: ['It falls sharply', 'It improves', 'It stays the same'], ans: 0, set: { method: 'Isomap', k: 14 }, why: 'The correlation drops to 0.35. With 14 neighbours, some links jump from one layer of the roll to the next. One false shortcut is enough to ruin thousands of path lengths.' },
fails: 'Results depend heavily on the neighbour count, and gaps in the data can split the graph into pieces. Distances between far-apart groups in such pictures often mean little.',
py: R`from sklearn.datasets import make_swiss_roll
from sklearn.manifold import Isomap, LocallyLinearEmbedding
from scipy.stats import spearmanr

X, t = make_swiss_roll(649, random_state=0)   # t is the true position
for k in (6, 30):
    Z = Isomap(n_neighbors=k, n_components=2).fit_transform(X)
    print("Isomap, k =", k, "order recovered:", round(abs(spearmanr(Z[:, 0], t)[0]), 2))
Z = LocallyLinearEmbedding(n_neighbors=10, n_components=2, random_state=0).fit_transform(X)
print("LLE output shape:", Z.shape)`,
quiz: [['Isomap replaces straight-line distance with', ['shortest-path distance through neighbours', 'Manhattan distance', 'correlation'], 'That approximates the distance along the surface.'], ['Too many neighbours in Isomap can', ['create shortcuts between layers', 'disconnect the graph', 'make it identical to LLE'], 'Too few neighbours disconnect it; too many create shortcuts.'], ['LLE preserves', ['how each point is rebuilt from its neighbours', 'all pairwise distances', 'class labels'], 'It keeps the local reconstruction weights.'], ['Classical MDS on Euclidean distances gives the same picture as', ['PCA', 'k-means', 'LLE'], R`$B=X_cX_c^\top$ shares its eigenvalues with the covariance structure used by PCA.`], ['The Swiss roll is hard for PCA because', ['the sheet is curved', 'it has too few points', 'it has no variance'], 'A linear projection lays different layers on top of each other.']] });

T.push({ id: 'kmeans', ch: 4, title: 'k-means clustering', short: 'Join the nearest centre, move the centre, repeat.',
idea: R`Drop k centres into the cloud. Every student joins the nearest one. Every centre moves to the average of its students. Repeat until nobody switches. No labels are used, so the groups mean only what you can argue they mean. The final answer depends on where the centres start, so careful work runs it several times.`,
use: 'Customer segmentation: groups with similar buying habits receive different offers.',
symbols: [[R`\mu_j`, 'centre of cluster j'], [R`c(i)`, 'the cluster student i belongs to'], [R`J`, 'inertia: total squared distance to the centres'], [R`s(i)`, 'silhouette of student i, from -1 to 1']],
objective: R`J=\sum_{i=1}^n\big\lVert x_i-\mu_{c(i)}\big\rVert^2`,
objectiveText: 'Choose both the assignments and the centres to make the total squared distance small.',
steps: [['Fix the centres. Each term is smallest at the nearest centre, so assigning cannot raise $J$.', R`c(i)=\arg\min_j\lVert x_i-\mu_j\rVert^2`], ['Fix the assignments and differentiate for one centre.', R`\frac{\partial J}{\partial\mu_j}=-2\sum_{i\in C_j}(x_i-\mu_j)=0`], ['The best centre is the mean, so updating cannot raise $J$ either.', R`\mu_j=\frac1{|C_j|}\sum_{i\in C_j}x_i`], ['$J$ never rises, and there are finitely many assignments. So it must stop.', R`J_0\ge J_1\ge J_2\ge\dots\ge0`]],
result: 'It always stops, but at a local minimum. The best answer overall is not guaranteed.',
example: ['Values 2, 4, 10, 12 with starting centres 2 and 4.', [R`\{2\},\{4,10,12\}:\ J=0+0+36+64=100`, R`\mu=(2,\,8.67)\Rightarrow\{2,4\},\{10,12\}`, R`\mu=(3,\,11):\ J=1+1+1+1=4\quad\text{settled}`]],
whatif: { q: 'With k = 4 and random start 1, the final inertia is 794.6. k-means++ chooses its starting centres more carefully. From its first start, will it end lower?', opts: ['No, it ends higher here', 'Yes, it always ends lower', 'It gives exactly the same result'], ans: 0, set: { k: 4, init: 'k-means++', seed: 1 }, why: 'This time it ends at 902.3, which is worse. k-means++ is better on average, not every time. That is why real software runs several starts and keeps the best.' },
fails: 'It assumes round groups of similar size. It struggles with long shapes, unequal sizes and outliers, and it always returns k groups even when there are none.',
py: R`import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("student-por.csv", sep=";")
Z = StandardScaler().fit_transform(df[["G1", "studytime", "absences"]])
for k in (2, 3, 4, 5):
    model = KMeans(k, n_init=10, random_state=0).fit(Z)
    print("k =", k, "inertia", round(model.inertia_), "silhouette", round(silhouette_score(Z, model.labels_), 2))`,
quiz: [['After the assignment step, each centre moves to', ['the mean of its points', 'the nearest point', 'a random point'], 'The mean minimises the squared distance.'], [R`Inertia always falls as $k$ increases to $n$. Therefore the best $k$`, ['cannot be chosen by the lowest inertia alone', 'is always n', 'is always 2'], R`With $k=n$ the inertia is 0 and nothing has been learned.`], ['k-means is sensitive to', ['the starting centres', 'the order of the columns', 'the names of the clusters'], 'Different starts can reach different local minima.'], ['A silhouette close to 1 means a point is', ['much closer to its own cluster than to others', 'on the border', 'in the wrong cluster'], R`$s=(b-a)/\max(a,b)$ is near 1 when $a$ is much smaller than $b$.`], ['k-means is a poor choice for', ['two interlocking half-moons', 'three round, well-separated groups', 'standardised data'], 'It can only cut space with straight borders halfway between centres.']] });

T.push({ id: 'face', ch: 5, title: 'Face detection pipeline', short: 'Slide a window, measure light and dark, ask a classifier.',
idea: R`This final topic connects everything. A picture is a **data matrix** of brightness. A window slides over it. At each stop we compute a few **engineered features** (are the eyes darker than the cheeks?), hand them to a **logistic regression**, and compare the probability with a **threshold**. Detection says where a face is. It does not say whose face it is.`,
use: 'The square that a phone camera draws around faces so it can focus on them.',
symbols: [[R`I(r,c)`, 'brightness of the pixel in row r, column c'], [R`A(r,c)`, 'integral image: the sum of all pixels above and to the left'], [R`\phi(W)`, 'three light-minus-dark features of window W'], [R`s`, 'stride: pixels moved per step'], [R`\mathrm{IoU}`, 'overlap of two boxes divided by their union']],
objective: R`\hat p(W)=\sigma\big(w_0+w^\top\phi(W)\big),\qquad\text{report }W\text{ if }\hat p(W)\ge t`,
objectiveText: 'The classifier is trained with cross-entropy on 300 generated patches, half of them cartoon faces, and checked on 100 others.',
steps: [['Define the integral image.', R`A(r,c)=\sum_{i<r}\sum_{j<c}I(i,j)`], ['Build it in one pass.', R`A(r+1,c+1)=I(r,c)+A(r,c+1)+A(r+1,c)-A(r,c)`], ['The sum over any rectangle needs only four look-ups.', R`\sum_{i=r_0}^{r_1-1}\sum_{j=c_0}^{c_1-1}I=A(r_1,c_1)-A(r_0,c_1)-A(r_1,c_0)+A(r_0,c_0)`], ['Count the windows of size $w$ in an $H\\times W$ image.', R`\Big(\Big\lfloor\frac{H-w}s\Big\rfloor+1\Big)\Big(\Big\lfloor\frac{W-w}s\Big\rfloor+1\Big)`]],
result: 'The cost of a feature does not depend on its size, which made real-time detection possible on early hardware.',
example: [R`The image is $\begin{pmatrix}1&2\\3&4\end{pmatrix}$. Recover the bottom-right pixel.`, [R`A(2,2)=10,\quad A(1,2)=3,\quad A(2,1)=4,\quad A(1,1)=1`, R`10-3-4+1=4\quad\checkmark`, R`25\times26\ \text{image},\ w=7,\ s=1:\ 19\times20=380\ \text{windows}`]],
whatif: { q: 'Moving the window two pixels at a time makes the scan about four times faster. How many of the three faces will it find?', opts: ['None', 'All three', 'Two'], ans: 0, set: { stride: 2, t: .5, noise: .05 }, why: 'None. The features expect the eyes in exactly the right rows, and each face here sits at an odd row or column that the larger step skips. Speed was bought with every detection.' },
fails: 'This toy detector knows one face size, one angle and cartoon faces only. Real detectors are trained on thousands of photographs and must be tested across skin tones, ages and lighting, because error rates can differ between groups.',
py: R`import numpy as np

I = np.array([[1, 2, 0], [3, 4, 1], [2, 2, 5]])
A = np.zeros((4, 4))
A[1:, 1:] = I.cumsum(0).cumsum(1)        # integral image

def box(r0, c0, r1, c1):                 # sum of rows r0..r1-1, columns c0..c1-1
    return A[r1, c1] - A[r0, c1] - A[r1, c0] + A[r0, c0]

print("Four look-ups:", box(1, 1, 3, 3), " direct sum:", I[1:3, 1:3].sum())`,
quiz: [['Face detection answers which question?', ['Where is a face?', 'Whose face is it?', 'How does the person feel?'], 'Naming the person is recognition, a different task with far greater privacy risks.'], ['With an integral image, the sum over a rectangle needs', ['4 look-ups', 'one look-up per pixel', '2 look-ups'], 'One for each corner.'], [R`A $20\times20$ image, a $5\times5$ window and stride 5 give how many windows?`, ['16', '25', '256'], R`$(\lfloor15/5\rfloor+1)^2=4^2=16$.`], ['Raising the detection threshold usually', ['reduces false alarms and may miss faces', 'finds more faces', 'speeds up the scan'], 'It is the same trade between precision and recall as in every classifier.'], ['Several overlapping windows fire on one face. The usual fix is to', ['keep the strongest and drop the ones that overlap it', 'average the whole image', 'lower the threshold'], 'This is called non-maximum suppression.']] });
})(typeof window !== 'undefined' ? window : globalThis);
