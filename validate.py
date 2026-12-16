"""validate.py : repeat the website's early-warning experiment with scikit-learn and compare.

Run:  python validate.py
Needs js_results.json and the folder data/ beside it.
js_results.json comes from the website: Algorithm comparison workbench, "Download all results".
"""
import json
import math
import re
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import average_precision_score, f1_score, mean_absolute_error, precision_score, r2_score, recall_score, roc_auc_score
from sklearn.naive_bayes import GaussianNB, MultinomialNB
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.svm import SVC, LinearSVC
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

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


def words(text):
    """The same rule as tokens() in ml.js."""
    text = re.sub(r"\d(?:[\s-]?\d){4,}", "#####", text.lower())
    return ["longnumber" if t == "#####" else "number" if t[0].isdigit() else t for t in re.findall(r"#####|[a-z]+|[£$€]|[0-9]+", text)]


def check_spam(js):
    lines = (HERE / "data" / "sms-spam.tsv").read_text(encoding="utf-8").strip().split("\n")
    y = np.array([int(line.split("\t", 1)[0] == "spam") for line in lines])
    text = np.array([line.split("\t", 1)[1] for line in lines], dtype=object)
    train, test = stratified_split(y, 0.2, 461)
    assert test == js["split"]["test"], "The two programs split the messages differently."
    print(f"\nSpam: {len(train)} training messages, {len(test)} test messages, {y[test].sum()} of them spam")
    print(f"{'model':<24}{'':>9}{'PR-AUC':>9}{'precis.':>9}{'recall':>9}{'F1':>8}")
    worst = 0.0
    for m in js["models"][1:]:
        o, bayes = m["opts"], m["name"] == "Naive Bayes"
        vec = (CountVectorizer if bayes else TfidfVectorizer)(tokenizer=words, token_pattern=None, lowercase=False, min_df=3)
        model = {"Naive Bayes": lambda: MultinomialNB(alpha=o["alpha"]), "Logistic regression": lambda: LogisticRegression(C=o["C"], max_iter=5000, tol=1e-8),
                 "Support vector machine": lambda: LinearSVC(C=o["C"], loss="hinge", max_iter=200000, tol=1e-5), "k-nearest neighbours": lambda: KNeighborsClassifier(o["k"], metric="cosine", algorithm="brute")}[m["name"]]()
        model.fit(vec.fit_transform(text[train]), y[train])
        X = vec.transform(text[test])
        score, cut = (model.decision_function(X), 0) if isinstance(model, LinearSVC) else (model.predict_proba(X)[:, 1], 0.5)
        hit = score >= cut
        sk = [average_precision_score(y[test], score), precision_score(y[test], hit), recall_score(y[test], hit), f1_score(y[test], hit)]
        worst = max(worst, compare(m["name"], [m["test"][k] for k in ("ap", "precision", "recall", "f1")], sk, (9, 9, 9, 8)))
    print(f"Largest gap: {worst:.4f}")


def check_demand(js):
    d = pd.read_csv(HERE / "data" / "bike-days.csv")
    X = np.column_stack([np.arange(len(d)), d.temp, d.humidity, d.wind, d.workingday, d.holiday, d.weather == 2, d.weather >= 3, d.season == 2, d.season == 3, d.season == 4]).astype(float)
    y = d.rentals.to_numpy()
    for protocol in ("time", "shuffled"):
        j = js[protocol]
        train, test = j["split"]["train"], j["split"]["test"]
        print(f"\nBike demand, {protocol}: {len(train)} training days, {len(test)} test days")
        print(f"{'model':<28}{'':>9}{'MAE':>9}{'R2':>8}")
        for m in j["models"]:
            o = m["opts"]
            Z = np.column_stack([X, X[:, 1] ** 2, X[:, 2] ** 2, X[:, 1] * X[:, 2]]) if m["name"] == "Linear with squared weather" else X
            model = {"Average of the past": lambda: DummyRegressor(), "k-nearest neighbours": lambda: make_pipeline(StandardScaler(), KNeighborsRegressor(o["k"], algorithm="brute")),
                     "Regression tree": lambda: DecisionTreeRegressor(max_depth=o["maxDepth"], min_samples_leaf=5, random_state=0), "Random forest": lambda: RandomForestRegressor(80, max_depth=o["maxDepth"], min_samples_leaf=2, max_features=6, random_state=0)
                     }.get(m["name"], lambda: make_pipeline(StandardScaler(), Ridge(alpha=max(o["lambda"], 1e-9))))()
            p = model.fit(Z[train], y[train]).predict(Z[test])
            compare(m["name"], [m["test"]["mae"], m["test"]["r2"]], [mean_absolute_error(y[test], p), r2_score(y[test], p)], (9, 8), 28)


def compare(name, ours, sk, widths, first=24):
    gap = max(abs(a - b) for a, b in zip(sk, ours))
    print(f"{name:<{first}}{'website':>9}" + "".join(f"{v:>{w}.3f}" for v, w in zip(ours, widths)))
    print(f"{'':<{first}}{'sklearn':>9}" + "".join(f"{v:>{w}.3f}" for v, w in zip(sk, widths)) + f"   largest gap {gap:.3f}")
    return gap


def main():
    data = pd.read_csv(HERE / "data" / "student-por.csv", sep=";")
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
    check_spam(js["spam"])
    check_demand(js["demand"])


if __name__ == "__main__":
    main()
