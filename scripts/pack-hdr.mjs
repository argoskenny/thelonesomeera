import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

// Radiance scanlines contain four RLE planes. Keep every RGBE byte, but
// decorrelate adjacent samples and colour channels before transport.
export function packHDR(source) {
  const size = /-Y (\d+) \+X (\d+)\n/.exec(source.toString("ascii", 0, 1024));
  if (!size) throw new Error("Expected a Radiance -Y +X header");
  const height = Number(size[1]), width = Number(size[2]);
  const pixels = width * height;
  const planes = Buffer.alloc(pixels * 4);
  const header = source.subarray(0, size.index + size[0].length);
  let cursor = header.length;
  for (let y = 0; y < height; y++) {
    if (source.readUInt16BE(cursor) !== 0x0202 || source.readUInt16BE(cursor + 2) !== width) {
      throw new Error("Expected RLE scanline");
    }
    cursor += 4;
    for (let c = 0; c < 4; c++) {
      let offset = c * pixels + y * width;
      const end = offset + width;
      while (offset < end) {
        const code = source[cursor++];
        const count = code > 128 ? code - 128 : code;
        if (!count || offset + count > end || cursor >= source.length) throw new Error("Bad RLE run");
        if (code > 128) planes.fill(source[cursor++], offset, offset + count);
        else {
          source.copy(planes, offset, cursor, cursor + count);
          cursor += count;
        }
        offset += count;
      }
    }
  }
  if (cursor !== source.length) throw new Error("Wrong HDR length");
  for (let i = 0; i < pixels; i++) {
    planes[i] -= planes[pixels + i];
    planes[2 * pixels + i] -= planes[pixels + i];
  }
  for (let i = planes.length - 1; i > 0; i--) planes[i] -= planes[i - 1];
  const prefix = Buffer.alloc(2);
  prefix.writeUInt16LE(header.length);
  return gzipSync(Buffer.concat([prefix, header, planes]), { level: 3 });
}

export function packedHDR(...files) {
  return {
    name: "packed-hdr",
    apply: "build",
    config: () => ({ define: { __PACKED_HDR__: "true" } }),
    buildStart() {
      for (const file of files) {
        const source = packHDR(readFileSync(join("public", file)));
        this.emitFile({ type: "asset", fileName: file + ".bin", source });
      }
    },
  };
}
