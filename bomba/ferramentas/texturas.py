# Reduz as texturas CC0 da Poly Haven: python3 bomba/ferramentas/texturas.py <pasta com tex/ e ceu.jpg>
import sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; e = sys.argv[1]
L = dict(areia='sand_01', reboco='rough_plaster_broken', amarelo='yellow_plaster', bloco='sandstone_blocks_05', piso='red_sandstone_pavement', madeira='wood_planks', tabua='old_planks_02', zinco='corrugated_iron_02')
for n, k in L.items():
    Image.open(f'{e}/tex/{k}_d.jpg').convert('RGB').resize((1024, 1024) if n in ('areia', 'reboco') else (512, 512), 1).save(f'bomba/a/{n}.webp', quality=78); Image.open(f'{e}/tex/{k}_n.jpg').convert('RGB').resize((512, 512), 1).save(f'bomba/a/{n}_n.webp', quality=82)
c = Image.open(f'{e}/ceu.jpg').convert('RGB'); c = c.resize((2048, 1024), 1).crop((0, 0, 2048, 560)); c.save('bomba/a/ceu.webp', quality=82)
