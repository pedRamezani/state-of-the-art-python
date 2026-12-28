"""Predict prices from a table with gaps and categories."""

import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor
from sklearn.model_selection import train_test_split

random = np.random.default_rng(0)
homes = pd.DataFrame({
    "rooms": random.integers(1, 7, 2_000),
    "age": random.uniform(0, 100, 2_000),
    "area": random.choice(["city", "coast"], 2_000),
})
price = 50 * homes["rooms"] - homes["age"]
price += 80 * (homes["area"] == "coast")

# LightGBM takes the table as it is, without preparation.
homes.loc[::10, "age"] = np.nan
homes["area"] = homes["area"].astype("category")

train_x, test_x, train_y, test_y = train_test_split(
    homes, price, random_state=0
)
model = LGBMRegressor(verbose=-1).fit(train_x, train_y)

print("Homes tested:", len(test_y))
print("R² above 0.9:", model.score(test_x, test_y) > 0.9)
