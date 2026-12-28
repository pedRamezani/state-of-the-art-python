"""Turn a large picture into a small one with a caption."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

# A gradient stands in for a photo: Image.open("photo.jpg")
photo = Image.linear_gradient("L").resize((1600, 900))
photo = ImageOps.colorize(photo, "midnightblue", "orange")

photo.thumbnail((640, 640))
draw = ImageDraw.Draw(photo)
draw.text((24, 24), "Sunset", fill="white", font_size=48)
photo.save("sunset.png")

print("Size:", photo.size)
print("Saved:", Path("sunset.png").exists())
