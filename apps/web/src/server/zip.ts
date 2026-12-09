/**
 * A ZIP archive written as a stream, files stored as they are (photos and PDFs are compressed
 * already, and a plan's text is small). Enough of the format for every unzip tool: a local header
 * before each file, a central directory and its end record after; names in UTF-8. No ZIP64, so the
 * whole archive stays under 4 GB, far above a plan's 100 MB of papers.
 */
import { crc32 } from "node:zlib";

interface Written {
  name: Buffer;
  crc: number;
  size: number;
  offset: number;
  time: number;
  date: number;
}

/** MS-DOS time and date, as ZIP keeps them. */
function dos(d: Date): { time: number; date: number } {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

export class ZipWriter {
  private written: Written[] = [];
  private offset = 0;
  private readonly when = dos(new Date());

  constructor(private readonly push: (chunk: Uint8Array) => void) {}

  private emit(b: Buffer) {
    this.push(new Uint8Array(b));
    this.offset += b.length;
  }

  /** Adds one file. Each name must be unique; folders are made from the slashes in it. */
  add(path: string, data: Buffer): void {
    const name = Buffer.from(path, "utf8");
    const crc = crc32(data) >>> 0;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4); // version needed
    h.writeUInt16LE(0x0800, 6); // names are UTF-8
    h.writeUInt16LE(0, 8); // stored
    h.writeUInt16LE(this.when.time, 10);
    h.writeUInt16LE(this.when.date, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(data.length, 18);
    h.writeUInt32LE(data.length, 22);
    h.writeUInt16LE(name.length, 26);
    h.writeUInt16LE(0, 28);
    this.written.push({ name, crc, size: data.length, offset: this.offset, ...this.when });
    this.emit(h);
    this.emit(name);
    this.emit(data);
  }

  /** Writes the central directory; nothing may be added after. */
  finish(): void {
    const start = this.offset;
    for (const f of this.written) {
      const c = Buffer.alloc(46);
      c.writeUInt32LE(0x02014b50, 0);
      c.writeUInt16LE(20, 4); // made by
      c.writeUInt16LE(20, 6); // needed
      c.writeUInt16LE(0x0800, 8);
      c.writeUInt16LE(0, 10);
      c.writeUInt16LE(f.time, 12);
      c.writeUInt16LE(f.date, 14);
      c.writeUInt32LE(f.crc, 16);
      c.writeUInt32LE(f.size, 20);
      c.writeUInt32LE(f.size, 24);
      c.writeUInt16LE(f.name.length, 28);
      c.writeUInt32LE(f.offset, 42);
      this.emit(c);
      this.emit(f.name);
    }
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(this.written.length, 8);
    end.writeUInt16LE(this.written.length, 10);
    end.writeUInt32LE(this.offset - start, 12);
    end.writeUInt32LE(start, 16);
    this.emit(end);
  }
}
