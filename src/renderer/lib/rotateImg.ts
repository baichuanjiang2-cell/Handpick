export default function rotateImg(img: ImageData, angle: number): ImageData {
    const data = rotatePixels(img.data, img.width, img.height, angle);
    if (data === img.data) return img;
    const normalized = ((angle % 360) + 360) % 360;
    const width = normalized === 180 ? img.width : img.height;
    const height = normalized === 180 ? img.height : img.width;
    return new ImageData(data, width, height);
}

let rotatePixelsNative: typeof rotatePixels | undefined;

export function rotatePixels(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    angle: number,
): Uint8ClampedArray {
    if (rotatePixelsNative) {
        return rotatePixelsNative(data, width, height, angle);
    }
    const normalized = ((angle % 360) + 360) % 360;
    if (normalized === 0) return data;
    if (normalized !== 90 && normalized !== 180 && normalized !== 270) {
        throw new Error("只支持90度的旋转");
    }

    const output = new Uint8ClampedArray(width * height * 4);
    const outputWidth = normalized === 180 ? width : height;
    const outputHeight = normalized === 180 ? height : width;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const targetX =
                normalized === 90
                    ? height - y - 1
                    : normalized === 180
                      ? width - x - 1
                      : y;
            const targetY =
                normalized === 90
                    ? x
                    : normalized === 180
                      ? height - y - 1
                      : width - x - 1;
            const sourceIndex = (y * width + x) * 4;
            const targetIndex = (targetY * outputWidth + targetX) * 4;
            output[targetIndex] = data[sourceIndex];
            output[targetIndex + 1] = data[sourceIndex + 1];
            output[targetIndex + 2] = data[sourceIndex + 2];
            output[targetIndex + 3] = data[sourceIndex + 3];
        }
    }

    return output;
}

// >>> fast-anything: src.renderer.lib.rotateImg.rotatePixels >>>
// Uses the verified Rust port. FAST_ANYTHING_DISABLE=1 runs the JavaScript above instead.
// Undo with:  fast-anything disable src.renderer.lib.rotateImg.rotatePixels
if (!process.env.FAST_ANYTHING_DISABLE) {
    try {
        const { createRequire } = process.getBuiltinModule("node:module");
        rotatePixelsNative = createRequire(import.meta.url)(
            "../../../.fast/lib/fa_src_renderer_lib_rotateimg_rotatepixels.node",
        ).rotatePixels;
    } catch {}
}
// <<< fast-anything: src.renderer.lib.rotateImg.rotatePixels <<<
