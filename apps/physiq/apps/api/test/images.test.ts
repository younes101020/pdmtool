import { describe, expect, it } from "vitest";
import { detectImageContentType, MAX_PHOTO_BYTES } from "../src/images.js";

describe("photo content validation", () => {
  it("recognizes JPEG, PNG, and WEBP by their file signatures", () => {
    expect(detectImageContentType(Buffer.from([0xff, 0xd8, 0xff, 0x00]))).toBe("image/jpeg");
    expect(
      detectImageContentType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    ).toBe("image/png");
    expect(detectImageContentType(Buffer.from("RIFFxxxxWEBP"))).toBe("image/webp");
    expect(detectImageContentType(Buffer.from("not an image"))).toBeNull();
  });

  it("uses the required 10 MB per-photo server limit", () => {
    expect(MAX_PHOTO_BYTES).toBe(10 * 1024 * 1024);
  });
});
