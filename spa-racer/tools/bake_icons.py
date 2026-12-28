"""Makes the smaller icon and the one with a safe margin for Android from public/brand/icon.png. Needs Pillow."""
from pathlib import Path
from PIL import Image

brand = Path(__file__).resolve().parent.parent / 'public' / 'brand'
icon = Image.open(brand / 'icon.png').convert('RGB')
icon.resize((192, 192), Image.LANCZOS).save(brand / 'icon-192.png', optimize=True)
# Android may cut the icon to a circle of 80 percent of its width.
margin = Image.new('RGB', icon.size, icon.getpixel((4, 4)))
small = icon.resize((380, 380), Image.LANCZOS)
margin.paste(small, ((icon.width - 380) // 2, (icon.height - 380) // 2))
margin.save(brand / 'icon-maskable.png', optimize=True)
