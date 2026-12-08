"""
Subject segmentation used by the asset pipeline.

    python scripts/segment.py <model> <input image> <output mask.png>

<model> is any rembg session name, e.g. birefnet-portrait (best for hair),
birefnet-general, isnet-general-use. The mask is a soft 8-bit alpha matte.
"""
import sys
from pathlib import Path

from PIL import Image


def main():
    if len(sys.argv) == 2 and sys.argv[1] == "--list":
        from rembg.sessions import sessions_names

        print(sessions_names)
        return
    model, src, dst = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    from rembg import new_session, remove

    session = new_session(model)
    img = Image.open(src).convert("RGB")
    mask = remove(img, session=session, only_mask=True, post_process_mask=False)
    mask.save(dst)
    print(f"{model}: {src.name} -> {dst} {mask.size}")


if __name__ == "__main__":
    main()
