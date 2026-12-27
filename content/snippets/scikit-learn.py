"""Train a classifier and test it on unseen flowers."""

from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

features, species = load_iris(return_X_y=True)
train_x, test_x, train_y, test_y = train_test_split(
    features, species, random_state=0, stratify=species
)

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(train_x, train_y)

print("Flowers tested:", len(test_y))
print("Better than 90%:", model.score(test_x, test_y) > 0.9)
