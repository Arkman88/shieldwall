"""Slice supplied machine sheets into transparent frames without repainting their poses."""
from argparse import ArgumentParser
from hashlib import sha256
from json import dumps
from pathlib import Path
from PIL import Image

PROFILES = {
    'quarry': {
        'asset_id': 'indeks-quarry',
        'size': (2048, 768), 'rows': [('walk', 10, 220), ('attack', 270, 480), ('hit', 525, 740)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'ground_alpha_threshold': 200,
        'grid_width': 256, 'excluded': None,
    },
    'furnace': {
        'asset_id': 'indeks-furnace',
        'size': (2048, 768), 'rows': [('walk', 0, 245), ('attack', 256, 505), ('hit', 515, 765)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'bulldozer': {
        'asset_id': 'indeks-bulldozer',
        'size': (2048, 768), 'rows': [('walk', 0, 225), ('attack', 250, 485), ('hit', 510, 745)],
        'columns': 7, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 110,
        'ground_alpha_threshold': 200,
        'grid_width': 256,
        'cuts': {name: [0, 267, 523, 778, 1034, 1290, 1544, 1800, 2048] for name in ['walk', 'attack', 'hit']},
        'excluded': 'Eighth column: blade tips reach the right canvas edge and are clipped in the source.',
    },
    'singularity': {
        'asset_id': 'nvidra-singularity',
        'size': (2048, 768), 'rows': [('walk', 5, 210), ('attack', 260, 480), ('hit', 520, 750)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 90,
        'grid_width': 256, 'excluded': None,
    },
    'prism': {
        'asset_id': 'nvidra-prism',
        'size': (1536, 1024), 'rows': [('walk', 65, 290), ('attack', 390, 615), ('hit', 715, 945)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 0,
        'grid_width': 192, 'excluded': None,
    },
    'argus': {
        'asset_id': 'nvidra-argus',
        'size': (1536, 1024), 'rows': [('walk', 75, 310), ('attack', 390, 635), ('hit', 725, 950)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 80,
        'grid_width': 192, 'excluded': None,
    },
    'proboy': {
        'size': (1774, 887), 'rows': [('walk', 80, 270), ('attack', 370, 550), ('hit', 630, 835)],
        'columns': 7, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 0,
        'excluded': 'Eighth column in each row: right edge is clipped in the source.',
    },
    'repair-drone': {
        'asset_id': 'nvidra-repair-drone', 'ground_y': 256,
        'size': (2048, 768), 'rows': [('walk', 15, 235), ('attack', 275, 500), ('hit', 535, 750)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'excluded': None,
    },
    'energy-platform': {
        'asset_id': 'nvidra-energy-platform',
        'size': (2048, 768), 'rows': [('walk', 5, 245), ('attack', 256, 512), ('hit', 530, 750)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'grid_width': 256,
        'cuts': {'attack': [0, 256, 512, 768, 1005, 1280, 1563, 1792, 2048]},
        'excluded': None,
    },
    'command-machine': {
        'asset_id': 'nvidra-command-machine',
        'size': (2048, 768), 'rows': [('walk', 10, 245), ('attack', 260, 505), ('hit', 525, 755)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'grid_width': 256,
        'cuts': {'attack': [0, 256, 512, 768, 1024, 1280, 1547, 1792, 2048]},
        'excluded': None,
    },
    'heavy-mech': {
        'asset_id': 'nvidra-heavy-mech',
        'size': (2048, 768), 'rows': [('walk', 5, 245), ('attack', 270, 505), ('hit', 525, 755)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'grid_width': 256,
        'cuts': {'attack': [0, 256, 512, 768, 1024, 1280, 1566, 1792, 2048]},
        'excluded': None,
    },
    'mobile-mech': {
        'asset_id': 'nvidra-mobile-mech',
        'size': (2048, 768), 'rows': [('walk', 10, 235), ('attack', 275, 490), ('hit', 535, 745)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'long-range-platform': {
        'asset_id': 'nvidra-long-range-platform',
        'size': (2048, 768), 'rows': [('walk', 5, 245), ('attack', 270, 500), ('hit', 530, 755)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'heavy-assault': {
        'asset_id': 'nvidra-heavy-assault',
        'size': (2048, 768), 'rows': [('walk', 5, 245), ('attack', 265, 500), ('hit', 525, 755)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'anti-armor-platform': {
        'asset_id': 'nvidra-anti-armor-platform',
        'size': (2048, 768), 'rows': [('walk', 15, 225), ('attack', 280, 485), ('hit', 545, 740)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'impulse-interceptor': {
        'asset_id': 'nvidra-impulse-interceptor',
        'size': (2048, 768), 'rows': [('walk', 30, 230), ('attack', 285, 490), ('hit', 540, 745)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'assault-platform': {
        'asset_id': 'nvidra-assault-platform',
        'size': (2048, 768), 'rows': [('walk', 0, 250), ('attack', 260, 505), ('hit', 515, 765)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 256, 'excluded': None,
    },
    'latka': {
        'size': (1536, 1024), 'rows': [('walk', 140, 290), ('attack', 425, 615), ('hit', 780, 935)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 90,
        'grid_width': 192, 'excluded': None,
    },
    'gorn': {
        'size': (1536, 1024), 'rows': [('walk', 115, 285), ('attack', 440, 610), ('hit', 750, 935)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 90,
        'grid_width': 192,
        'cuts': {'attack': [0, 200, 391, 583, 777, 975, 1169, 1352, 1536]},
        'excluded': None,
    },
    'kochevnik': {
        'size': (1536, 1024), 'rows': [('walk', 105, 280), ('attack', 440, 615), ('hit', 755, 950)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 90,
        'grid_width': 192, 'excluded': None,
    },
    'taran': {
        'size': (1536, 1024), 'rows': [('walk', 110, 285), ('attack', 445, 620), ('hit', 745, 945)],
        'columns': 7, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 95,
        'grid_width': 192,
        'cuts': {
            'attack': [0, 199, 391, 584, 779, 972, 1161, 1352, 1536],
            'hit': [0, 199, 393, 585, 778, 970, 1160, 1353, 1536],
        },
        'excluded': 'Eighth column in each row: right edge is clipped in the source.',
    },
    'ryvok': {
        'size': (1536, 1024), 'rows': [('walk', 105, 285), ('attack', 455, 625), ('hit', 770, 945)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 95,
        'grid_width': 192,
        'cuts': {
            'walk': [0, 201, 391, 585, 778, 965, 1165, 1352, 1536],
            'attack': [0, 202, 396, 587, 780, 973, 1166, 1352, 1536],
        },
        'excluded': None,
    },
    'kasseta': {
        'size': (1536, 1024), 'rows': [('walk', 125, 300), ('attack', 400, 620), ('hit', 760, 945)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 192, 'excluded': None,
    },
    'pritsel': {
        'size': (1536, 1024), 'rows': [('walk', 110, 265), ('attack', 425, 580), ('hit', 745, 915)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 100,
        'grid_width': 192, 'excluded': None,
    },
    'molot': {
        'size': (1536, 1024), 'rows': [('walk', 70, 285), ('attack', 345, 630), ('hit', 720, 950)],
        'columns': 8, 'input': 'spritesheet.png', 'original': 'spritesheet.png', 'ground_width': 70,
        'grid_width': 192, 'cuts': {'attack': [0, 201, 391, 582, 774, 963, 1156, 1348, 1536]},
        'excluded': None,
    },
    'rezak': {
        'size': (1536, 1024), 'rows': [('walk', 80, 285), ('attack', 360, 625), ('hit', 740, 935)],
        'columns': 8, 'input': 'transparent-sheet.png', 'original': 'original.png', 'ground_width': 100,
        'excluded': None,
    },
}
parser = ArgumentParser(description=__doc__)
parser.add_argument('machine', choices=PROFILES)
parser.add_argument('source', type=Path)
args = parser.parse_args()
profile = PROFILES[args.machine]
root = Path(__file__).resolve().parents[2]
asset_id = profile.get('asset_id', f'indeks-{args.machine}')
output = root / f'public/assets/{asset_id}'
source_directory = root / f'assets/sources/{asset_id}'
processed = source_directory / profile['input']
original = source_directory / profile['original']
preview = root / f'diagnostics/{args.machine}-preview'
input_image = Image.open(args.source)
canvas_size = 320
ground_y = profile.get('ground_y', 288)
records = []
sequences = {}

if input_image.size == profile['size'] and 'A' in input_image.getbands():
    sheet = input_image.convert('RGBA')

    output.mkdir(parents=True, exist_ok=True)
    source_directory.mkdir(parents=True, exist_ok=True)
    preview.mkdir(parents=True, exist_ok=True)
    processed.write_bytes(args.source.read_bytes())
    for name, top, bottom in profile['rows']:
        band = sheet.crop((0, top, sheet.width, bottom))
        segmentation = band.getchannel('A').point(lambda value: 255 if value > 48 else 0)
        occupied = [x for x in range(sheet.width) if segmentation.crop((x, 0, x + 1, band.height)).getbbox() is not None]
        runs = []
        frames = []
        cuts = profile.get('cuts', {}).get(name)

        for x in occupied:
            if len(runs) > 0 and x == runs[-1][1]:
                runs[-1][1] = x + 1
            else:
                runs.append([x, x + 1])
        if cuts is not None:
            runs = [[cuts[index], cuts[index + 1]] for index in range(len(cuts) - 1)]
        if len(runs) == 8:
            for index, (left, right) in enumerate(runs[:profile['columns']]):
                rectangle = (left, top, right, bottom) if cuts is not None else (max(0, left - 3), top, min(sheet.width, right + 3), bottom)
                cell = sheet.crop(rectangle)
                alpha = cell.getchannel('A')
                solid_mask = alpha.point(lambda value: 255 if value > 48 else 0)
                solid_bounds = solid_mask.getbbox()
                ground_bounds = solid_bounds
                canvas = Image.new('RGBA', (canvas_size, canvas_size))
                filename = f'{name}_{index + 1:02d}.png'

                if profile['ground_width'] > 0:
                    # Anchor the rear chassis, not the saw's sparks or the raised cutting arm.
                    ground_mask = alpha.point(lambda value: 255 if value > profile.get('ground_alpha_threshold', 48) else 0)

                    ground_bounds = ground_mask.crop((0, 0, profile['ground_width'], cell.height)).getbbox()
                if solid_bounds is not None and ground_bounds is not None:
                    grid_width = profile.get('grid_width', 0)
                    anchor_x = int(canvas_size / 2 - (index * grid_width + grid_width / 2 - rectangle[0])) if grid_width > 0 else 64 - solid_bounds[0]
                    offset = (anchor_x, ground_y - ground_bounds[3])
                    cleaned_alpha = alpha.point(lambda value: value if value >= 21 else 0)

                    cell.putalpha(cleaned_alpha)
                    canvas.paste(cell, offset)
                    canvas.save(output / filename)
                    frames.append(canvas)
                    records.append({'file': filename, 'sourceRectangle': rectangle, 'offset': offset})
                else:
                    raise ValueError(f'empty-frame:{name}:{index}')
            frames[0].save(preview / f'{name}.gif', save_all=True, append_images=frames[1:], duration=100 if name == 'walk' else 85, loop=0, disposal=2)
            sequences[name] = [record['file'] for record in records if record['file'].startswith(name + '_')]
        else:
            raise ValueError(f'expected-eight-columns:{name}:{len(runs)}; check the alpha background')
    contact = Image.new('RGBA', (canvas_size * profile['columns'], canvas_size * 3), (28, 38, 48, 255))

    for row_index, (name, _, _) in enumerate(profile['rows']):
        for column_index, filename in enumerate(sequences[name]):
            frame = Image.open(output / filename)

            contact.alpha_composite(frame, (column_index * canvas_size, row_index * canvas_size))
    contact.save(preview / 'contact.png')
    manifest = {
        'source': str(original.relative_to(root)), 'sourceSha256': sha256(original.read_bytes()).hexdigest(),
        'processedSource': str(processed.relative_to(root)), 'processedSourceSha256': sha256(processed.read_bytes()).hexdigest(),
        'sourceSize': list(sheet.size), 'frameSize': [canvas_size, canvas_size], 'groundY': ground_y,
        'visualScale': 2, 'baseWorldSize': 2.5, 'missingAnimations': ['block', 'death'],
        'excluded': profile['excluded'],
        'processing': 'Crop, shared chassis baseline, invisible alpha cleanup and transparent padding; no per-frame resizing.',
        'backgroundRemoval': 'imagegen; prompt stored beside original.png' if profile['input'] == 'transparent-sheet.png' else 'Source has alpha already.',
        'frames': records,
    }
    (output / 'manifest.json').write_text(dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(f'Extracted {len(records)} complete {args.machine} frames; preserved original SHA256 {manifest["sourceSha256"]}')
else:
    raise ValueError(f'expected RGBA {profile["size"]}; received {input_image.mode} {input_image.size}; remove any opaque background first')
