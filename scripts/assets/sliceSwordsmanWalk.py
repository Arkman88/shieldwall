"""Slice the supplied 4x2 walk sheet without regenerating or repainting poses."""
from argparse import ArgumentParser
from hashlib import sha256
from json import dumps
from pathlib import Path
from PIL import Image

parser = ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
output = root / 'public/assets/swordsman'
preview = root / 'diagnostics/swordsman-preview'
sheet = Image.open(args.source).convert('RGBA')
reference = Image.open(output / '01_idle.png').convert('RGBA')
reference_mask = reference.getchannel('A').point(lambda value: 255 if value > 127 else 0)
reference_bounds = reference_mask.getbbox()
frames = []
records = []

if sheet.size == (1536, 1024) and reference_bounds is not None:
    reference_head = reference_mask.crop((0, reference_bounds[1], 512, reference_bounds[1] + 60)).getbbox()
    reference_anchor_x = (reference_head[0] + reference_head[2]) // 2
    output.mkdir(parents=True, exist_ok=True)
    preview.mkdir(parents=True, exist_ok=True)
    for index in range(8):
        column = index % 4
        row = index // 4
        cell = sheet.crop((column * 384, row * 512, (column + 1) * 384, (row + 1) * 512))
        mask = cell.getchannel('A').point(lambda value: 255 if value > 127 else 0)
        bounds = mask.getbbox()
        canvas = Image.new('RGBA', (512, 512))
        name = f'{index + 9:02d}_walk_{index + 1:02d}.png'

        if bounds is not None:
            head = mask.crop((0, bounds[1], 384, bounds[1] + 60)).getbbox()
            anchor_x = (head[0] + head[2]) // 2
            offset = (reference_anchor_x - anchor_x, reference_bounds[1] - bounds[1])

            # Keep one scale and stable helmet height; never resize each stride to its bounding box.
            canvas.paste(cell, offset)
            canvas.save(output / name)
            frames.append(canvas)
            records.append({'file': name, 'source_cell': [column, row], 'offset': list(offset)})
        else:
            raise ValueError(f'Empty walk cell: {index}')

    preview_frames = []
    for frame in frames:
        background = Image.new('RGB', (512, 512), '#24282c')

        background.paste(frame, (0, 0), frame)
        preview_frames.append(background)

    preview_frames[0].save(preview / 'walk.gif', save_all=True, append_images=preview_frames[1:], duration=100, loop=0, disposal=2)
    (output / 'walk-manifest.json').write_text(dumps({'source': args.source.name, 'source_sha256': sha256(args.source.read_bytes()).hexdigest(), 'frame_size': [512, 512], 'fps_reference': 10, 'alignment': 'idle helmet anchor; fixed scale; original alpha preserved', 'frames': records}, indent=2) + '\n')
    print(f'Saved {len(frames)} frames and {preview / "walk.gif"}')
else:
    raise ValueError('Expected a 1536x1024 sheet and a nonempty idle reference')
