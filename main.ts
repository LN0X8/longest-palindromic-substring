import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, parse } from "node:path";

const LF = 0x0a;
const DIGIT_ZERO = 0x30;
const MAX_ANSWER_LINE_BYTES = 20;
const INITIAL_OUTPUT_BUFFER_SIZE = 4096;
const SEP = -1;
const LEFT_GUARD = -2;
const RIGHT_GUARD = -3;
const INITIAL_MAX_LINE_LENGTH = 5000;

let transformed = new Int32Array(INITIAL_MAX_LINE_LENGTH * 2 + 3);
let radii = new Int32Array(INITIAL_MAX_LINE_LENGTH * 2 + 3);
transformed.fill(SEP);
transformed[0] = LEFT_GUARD;

function ensureCapacity(lineLength: number): void {
  const required = lineLength * 2 + 3;
  if (required <= transformed.length) {
    return;
  }
  transformed = new Int32Array(required);
  radii = new Int32Array(required);
  transformed.fill(SEP);
  transformed[0] = LEFT_GUARD;
}

/**
 * Computes the length of the longest palindromic substring in `buf[start..end)`
 * in O(n) time using Manacher's algorithm over raw byte values.
 */
function longestPalindromicSubstringLength(buf: Uint8Array, start: number, end: number): number {
  const n = end - start;
  if (n <= 2) {
    return n === 2 && buf[start] !== buf[start + 1] ? 1 : n;
  }

  ensureCapacity(n);

  // Odd indices in `transformed` permanently hold SEP (-1), and index 0 holds LEFT_GUARD (-2).
  // Populate even indices 2..2n with the raw bytes and 2n+2 with RIGHT_GUARD (-3).
  for (let i = 0; i < n; i++) {
    transformed[i * 2 + 2] = buf[start + i];
  }
  transformed[n * 2 + 2] = RIGHT_GUARD;

  const lastCenter = n * 2 + 1;
  let center = 0;
  let right = 0;
  let best = 1;

  for (let i = 1; i <= lastCenter; i++) {
    let radius = i < right ? Math.min(right - i, radii[2 * center - i]) : 0;

    while (transformed[i - radius - 1] === transformed[i + radius + 1]) {
      radius++;
    }

    radii[i] = radius;

    if (i + radius > right) {
      center = i;
      right = i + radius;
    }

    if (radius > best) {
      best = radius;
    }
  }

  return best;
}

function findSingleInputFile(inputDir: string): string {
  const entries = readdirSync(inputDir);
  const files = entries.filter((name) => statSync(join(inputDir, name)).isFile());
  if (files.length !== 1) {
    throw new Error(`Expected exactly 1 file in ${inputDir}, found ${files.length}`);
  }
  return files[0];
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  const inputFileName = findSingleInputFile(inputDir);
  const inputPath = join(inputDir, inputFileName);
  const outputFileName = `${parse(inputFileName).name}.out`;
  const outputPath = join(outputDir, outputFileName);

  const data = readFileSync(inputPath);
  let outBuf = new Uint8Array(INITIAL_OUTPUT_BUFFER_SIZE);
  let outPos = 0;

  function appendAnswer(value: number): void {
    if (outPos + MAX_ANSWER_LINE_BYTES > outBuf.length) {
      const next = new Uint8Array(outBuf.length * 2);
      next.set(outBuf.subarray(0, outPos));
      outBuf = next;
    }

    if (value === 0) {
      outBuf[outPos++] = DIGIT_ZERO;
    } else {
      const start = outPos;
      let n = value;
      while (n > 0) {
        const next = Math.floor(n / 10);
        outBuf[outPos++] = DIGIT_ZERO + (n - next * 10);
        n = next;
      }
      for (let l = start, r = outPos - 1; l < r; l++, r--) {
        const tmp = outBuf[l];
        outBuf[l] = outBuf[r];
        outBuf[r] = tmp;
      }
    }
    outBuf[outPos++] = LF;
  }

  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === LF) {
      appendAnswer(longestPalindromicSubstringLength(data, lineStart, i));
      lineStart = i + 1;
    }
  }

  // Handle a final line even if the input file lacked a trailing LF.
  if (lineStart < data.length) {
    appendAnswer(longestPalindromicSubstringLength(data, lineStart, data.length));
  }

  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  writeFileSync(outputPath, outBuf.subarray(0, outPos));
}

main();
