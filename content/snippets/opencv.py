"""Find the shapes in a picture and draw a box around each."""

import cv2
import numpy as np

# Stands in for a photo: cv2.imread("coins.jpg")
image = np.full((300, 600, 3), 255, np.uint8)
cv2.circle(image, (150, 150), 80, (180, 90, 20), -1)
cv2.rectangle(image, (350, 80), (520, 220), (40, 140, 240), -1)

grey = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
_, mask = cv2.threshold(grey, 250, 255, cv2.THRESH_BINARY_INV)
outlines, _ = cv2.findContours(
    mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
)

boxes = sorted(cv2.boundingRect(line) for line in outlines)
for x, y, width, height in boxes:
    print(f"Shape at {x}, {y}: {width} x {height} pixels")
    corner = (x + width, y + height)
    cv2.rectangle(image, (x, y), corner, (60, 60, 60), 3)

cv2.imwrite("shapes.png", image)
