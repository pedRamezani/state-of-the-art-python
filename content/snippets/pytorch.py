"""Fit a line with gradient descent."""

import torch
from torch import nn

x = torch.linspace(0, 1, 100).unsqueeze(1)
y = 3 * x + 2

model = nn.Linear(1, 1)
optimizer = torch.optim.Adam(model.parameters(), lr=0.1)

for _ in range(500):
    loss = nn.functional.mse_loss(model(x), y)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()

print(model.weight.item(), model.bias.item())
