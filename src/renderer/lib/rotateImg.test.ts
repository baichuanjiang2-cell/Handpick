import { describe, expect, it } from "vitest";

import rotateImg from "./rotateImg";

class TestImageData {
    constructor(
        public data: Uint8ClampedArray,
        public width: number,
        public height: number,
    ) {}
}

Object.defineProperty(globalThis, "ImageData", {
    value: TestImageData,
    configurable: true,
});

function image(width: number, height: number) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        data[i * 4] = i;
        data[i * 4 + 1] = i + 1;
        data[i * 4 + 2] = i + 2;
        data[i * 4 + 3] = 255;
    }
    return new ImageData(data, width, height);
}

describe("rotateImg", () => {
    it("returns the original image for a full turn", () => {
        const input = image(2, 3);
        expect(rotateImg(input, 0)).toBe(input);
        expect(rotateImg(input, 360)).toBe(input);
    });

    it("rotates pixels clockwise by 90 degrees", () => {
        const input = image(3, 2);
        const output = rotateImg(input, 90);
        expect([output.width, output.height]).toEqual([2, 3]);
        expect(Array.from(output.data)).toEqual([
            3, 4, 5, 255, 0, 1, 2, 255, 4, 5, 6, 255, 1, 2, 3, 255, 5, 6, 7,
            255, 2, 3, 4, 255,
        ]);
    });

    it("rotates pixels by 180 and 270 degrees", () => {
        const input = image(2, 2);
        expect(Array.from(rotateImg(input, 180).data)).toEqual([
            3, 4, 5, 255, 2, 3, 4, 255, 1, 2, 3, 255, 0, 1, 2, 255,
        ]);
        expect(Array.from(rotateImg(input, 270).data)).toEqual([
            1, 2, 3, 255, 3, 4, 5, 255, 0, 1, 2, 255, 2, 3, 4, 255,
        ]);
    });

    it("normalizes negative angles and rejects other angles", () => {
        const input = image(2, 2);
        expect(rotateImg(input, -90).data).toEqual(rotateImg(input, 270).data);
        expect(() => rotateImg(input, 45)).toThrow("只支持90度的旋转");
    });
});
