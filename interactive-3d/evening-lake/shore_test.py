from PIL import Image
import numpy as np
from pathlib import Path

img = np.array(Image.open(Path(__file__).parent / "coast.webp").convert("RGB"), dtype=int)
region = img[1900:2100, 1200:2270]
green = np.mean((region[:, :, 1] > region[:, :, 0] + 8) & (region[:, :, 1] > region[:, :, 2] - 14))
print("forested shore", green)
assert green > 0.16, "no hillside beneath the village"
