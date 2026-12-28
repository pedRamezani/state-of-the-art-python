"""Stop adding trees once they no longer help."""

from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

features, target = load_breast_cancer(return_X_y=True)
rest_x, test_x, rest_y, test_y = train_test_split(
    features, target, random_state=0
)
train_x, check_x, train_y, check_y = train_test_split(
    rest_x, rest_y, random_state=0
)

# With an NVIDIA GPU, add device="cuda".
model = XGBClassifier(
    n_estimators=1_000, early_stopping_rounds=10
)
checks = [(check_x, check_y)]
model.fit(train_x, train_y, eval_set=checks, verbose=False)

print("Stopped early:", model.best_iteration < 999)
print("Better than 90%:", model.score(test_x, test_y) > 0.9)
