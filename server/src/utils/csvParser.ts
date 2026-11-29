import fs from "fs";
import { parse } from "csv-parse";

export interface CsvParserOptions {
  batchSize?: number;
  maxRows?: number;
  columns?: boolean | string[];
}

/**
 * Counts data rows in a CSV file quickly via raw 256KB byte-buffer streaming
 * without allocating parsed row objects.
 */
export async function countCsvDataRows(filePath: string): Promise<number> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found at path: ${filePath}`);
  }

  return new Promise<number>((resolve, reject) => {
    let lines = 0;
    let lastByte = 0x0a;
    const stream = fs.createReadStream(filePath, { highWaterMark: 256 * 1024 });

    stream.on("data", (chunk: Buffer | string) => {
      const buf = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      for (let i = 0; i < buf.length; i++) {
        if (buf[i] === 0x0a) lines++;
      }
      if (buf.length > 0) {
        lastByte = buf[buf.length - 1];
      }
    });

    stream.on("error", reject);
    stream.on("end", () => {
      // If file does not end in a trailing newline, include the final line
      if (lastByte !== 0x0a) lines++;
      // Subtract CSV header line
      resolve(Math.max(0, lines - 1));
    });
  });
}

/**
 * Creates an async iterable stream over a CSV file with automatic whitespace trimming,
 * empty line filtering, 256KB read buffers, and guaranteed file descriptor cleanup.
 */
export async function* parseCsvStream<T = Record<string, string>>(
  filePath: string,
  options: CsvParserOptions = {}
): AsyncGenerator<T, void, unknown> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found at path: ${filePath}`);
  }

  const fileStream = fs.createReadStream(filePath, {
    highWaterMark: 256 * 1024,
  });

  const parser = fileStream.pipe(
    parse({
      columns: options.columns ?? true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      bom: true,
    })
  );

  let rowCount = 0;
  try {
    for await (const record of parser) {
      rowCount++;
      if (options.maxRows && rowCount > options.maxRows) {
        break;
      }
      yield record as T;
    }
  } finally {
    parser.destroy();
    fileStream.destroy();
  }
}
