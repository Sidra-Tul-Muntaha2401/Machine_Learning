"""validate.py : repeat the website's early-warning experiment with scikit-learn and compare.

Run:  python validate.py
Needs student-por.csv and js_results.json in the same folder.
js_results.json comes from the website: Early warning page, "Download results".
"""
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

HERE = Path(__file__).parent
NUMERIC = ["age", "Medu", "Fedu", "traveltime", "studytime", "failures", "famrel", "freetime", "goout", "Dalc", "Walc", "health"]
BINARY = ["school", "address", "famsize", "Pstatus", "schoolsup", "famsup", "paid", "activities", "nursery", "higher", "internet", "romantic"]
NOMINAL = ["Mjob", "Fjob", "reason", "guardian"]


# ---- the same seeded generator as ml.js, so both programs split the students identically ----
def rng(seed):
    a, mask = seed, 0xFFFFFFFF
    def imul(x, y):
        return (x * y) & mask
    def draw():
        nonlocal a
        a = (a + 0x6D2B79F5) & mask
        t = imul(a ^ (a >> 15), a | 1)
        t ^= (t + imul(t ^ (t >> 7), t | 61)) & mask
        return ((t ^ (t >> 14)) & mask) / 4294967296
    return draw


def shuffled(ids, draw):
    ids = list(ids)
    for i in range(len(ids) - 1, 0, -1):
        j = math.floor(draw() * (i + 1))
        ids[i], ids[j] = ids[j], ids[i]
    return ids


def stratified_split(y, fraction, seed):
    draw, train, test = rng(seed), [], []
    for c in (0, 1):
        ids = shuffled(np.flatnonzero(y == c), draw)
        n = math.floor(len(ids) * fraction + 0.5)
        test += ids[:n]
        train += ids[n:]
    return sorted(train), sorted(test)


def stratified_folds(y, k, seed):
    draw, fold, nxt = rng(seed), np.empty(len(y), int), 0
    for c in (0, 1):
        for i in shuffled(np.flatnonzero(y == c), draw):
            fold[i] = nxt % k
            nxt += 1
    return fold


def build(name, o, numeric, seed=0):
    """One scikit-learn pipeline with the settings the website reports."""
    prep = ColumnTransformer([
        ("num", StandardScaler(), numeric),
        ("bin", OneHotEncoder(drop="first", handle_unknown="ignore"), BINARY),
        ("nom", OneHotEncoder(handle_unknown="ignore"), NOMINAL),
    ], sparse_threshold=0)
    model = {
        "Majority class": lambda: DummyClassifier(strategy="prior"),
        "Logistic regression": lambda: LogisticRegression(C=o["C"], max_iter=5000, tol=1e-10),
        "k-nearest neighbours": lambda: KNeighborsClassifier(o["k"], algorithm="brute"),
        "Naive Bayes": lambda: GaussianNB(var_smoothing=o["smoothing"]),
        "Support vector machine": lambda: SVC(C=o["C"]),
        "Decision tree": lambda: DecisionTreeClassifier(max_depth=o["maxDepth"], min_samples_leaf=o["minLeaf"], random_state=seed),
        "Random forest": lambda: RandomForestClassifier(100, max_depth=o["maxDepth"], min_samples_leaf=o["minLeaf"], random_state=seed),
    }[name]()
    return make_pipeline(prep, model)


def raw_score(model, X):
    return model.decision_function(X) if hasattr(model[-1], "decision_function") and isinstance(model[-1], SVC) else model.predict_proba(X)[:, 1]


def main():
    data = pd.read_csv(HERE / "student-por.csv", sep=";")
    y = (data.G3 < 10).to_numpy().astype(int)
    js = json.loads((HERE / "js_results.json").read_text())
    train, test = stratified_split(y, 0.2, 461)
    fold = stratified_folds(y[train], 5, 2026)
    worst = 0.0
    for mode, title in (("start", "Start of term (no grades)"), ("after", "After first period (G1)")):
        assert test == js[mode]["split"]["test"], "The two programs split the students differently."
        numeric = NUMERIC + (["G1"] if mode == "after" else [])
        X, ytr, yte = data[numeric + BINARY + NOMINAL], y[train], y[test]
        XTr, XTe = X.iloc[train], X.iloc[test]
        print(f"\n{title}: {len(train)} training students, {len(test)} test students, {yte.sum()} of them at risk")
        print(f"{'model':<24}{'':>9}{'CV PR-AUC':>10}{'ROC-AUC':>9}{'PR-AUC':>8}{'recall':>8}{'precis.':>8}{'F1':>7}")
        for m in js[mode]["models"]:
            t = m["test"]
            ours = [m["cvAP"], t["auc"], t["ap"], t["recall"], t["precision"], t["f1"]]

            def run(seed):
                oof = np.empty(len(train))
                for f in range(5):
                    a, b = np.flatnonzero(fold != f), np.flatnonzero(fold == f)
                    oof[b] = raw_score(build(m["name"], m["opts"], numeric, seed).fit(XTr.iloc[a], ytr[a]), XTr.iloc[b])
                p = raw_score(build(m["name"], m["opts"], numeric, seed).fit(XTr, ytr), XTe)
                cv = average_precision_score(ytr, oof)
                if m["name"] == "Support vector machine":  # Platt scaling on out-of-fold scores, as on the website
                    platt = LogisticRegression(C=1e4, tol=1e-10, max_iter=5000).fit(oof[:, None], ytr)
                    p = platt.predict_proba(p[:, None])[:, 1]
                hit = p >= m["threshold"] - 1e-9
                sk = [cv, roc_auc_score(yte, p), average_precision_score(yte, p), recall_score(yte, hit), precision_score(yte, hit, zero_division=0), f1_score(yte, hit)]
                return max(abs(a - b) for a, b in zip(sk, ours)), sk

            # Two splits can lower impurity by exactly the same amount. scikit-learn then picks one at random,
            # so for the single tree we look for a seed that breaks the ties the way the website does.
            gap, sk = min((run(s) for s in (range(20) if m["name"] == "Decision tree" else [0])), key=lambda r: r[0])
            if m["name"] != "Random forest":
                worst = max(worst, gap)
            print(f"{m['name']:<24}{'website':>9}" + "".join(f"{v:>{w}.3f}" for v, w in zip(ours, (10, 9, 8, 8, 8, 7))))
            print(f"{'':<24}{'sklearn':>9}" + "".join(f"{v:>{w}.3f}" for v, w in zip(sk, (10, 9, 8, 8, 8, 7))) + f"   largest gap {gap:.3f}")
    print(f"\nLargest gap over every model except the random forest: {worst:.4f}")
    print("The random forest uses different random numbers in the two programs, so its trees differ.")


if __name__ == "__main__":
    main()
