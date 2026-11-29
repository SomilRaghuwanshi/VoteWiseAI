import fs from "fs";
import { parse } from "csv-parse";

export interface CsvParserOptions {
  batchSize?: number;
  maxRows?: number;
  columns?: boolean | string[];
}

/**
 * Creates an async iterable stream over a CSV file with automatic whitespace trimming
 * and empty line filtering.
 */
export async function* parseCsvStream<T = Record<string, string>>(
  filePath: string,
  options: CsvParserOptions = {}
): AsyncGenerator<T, void, unknown> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found at path: ${filePath}`);
  }

  const parser = fs.createReadStream(filePath).pipe(
    parse({
      columns: options.columns ?? true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
      bom: true,
    })
  );

  let rowCount = 0;
  for await (const record of parser) {
    rowCount++;
    if (options.maxRows && rowCount > options.maxRows) {
      break;
    }
    yield record as T;
  }
}
