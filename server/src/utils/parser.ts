import { extname } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import mammoth from 'mammoth';
import { ApiError, MAX_FILE_BYTES, MAX_TEXT_CHARS } from '../config/config.ts';

export function documentFilename(filename: string, kind: 'pdf' | 'docx'): string {
  const safe = filename.replace(/[\\/\u0000-\u001f]/g, '_');
  const suffix = `.${kind}`;
  const stem = safe.slice(0, -extname(safe).length);
  return `${stem.slice(0, 200 - suffix.length)}${suffix}`;
}

export function validateDocument(buffer: Buffer, filename: string, mime: string): 'pdf' | 'docx' {
  if (!buffer.length || buffer.length > MAX_FILE_BYTES) throw new ApiError(400, 'Choose a nonempty PDF or DOCX file no larger than 4 MB.');
  const ext = extname(filename).toLowerCase();
  if (ext === '.pdf' && ['application/pdf', 'application/octet-stream'].includes(mime)) {
    if (buffer.subarray(0, 5).toString() !== '%PDF-') throw new ApiError(400, 'This file does not contain a valid PDF header.');
    return 'pdf';
  }
  if (ext !== '.docx' || !['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream', 'application/zip'].includes(mime)) {
    throw new ApiError(400, 'Only PDF and DOCX files are supported.');
  }
  if (buffer.length < 4 || buffer.readUInt32LE(0) !== 0x04034b50) throw new ApiError(400, 'This file does not contain a valid DOCX archive.');
  // Read the central directory before decompression; reject oversized or malformed ZIPs.
  let eocd = -1;
  for (let p = buffer.length - 22; p >= Math.max(0, buffer.length - 65557); p--) {
    if (buffer.readUInt32LE(p) === 0x06054b50) { eocd = p; break; }
  }
  if (eocd < 0) throw new ApiError(400, 'The DOCX archive is incomplete.');
  const entries = buffer.readUInt16LE(eocd + 10);
  let position = buffer.readUInt32LE(eocd + 16);
  const centralStart = position;
  let expanded = 0;
  let documentFound = false;
  if (entries > 2000 || entries === 0 || position >= eocd) throw new ApiError(400, 'This DOCX archive is unsupported.');
  for (let i = 0; i < entries; i++) {
    if (position + 46 > eocd || buffer.readUInt32LE(position) !== 0x02014b50) throw new ApiError(400, 'The DOCX archive is malformed.');
    if (buffer.readUInt16LE(position + 8) & 1) throw new ApiError(400, 'Password-protected DOCX files are not supported.');
    const method = buffer.readUInt16LE(position + 10);
    const compressedSize = buffer.readUInt32LE(position + 20);
    const size = buffer.readUInt32LE(position + 24);
    const nameLength = buffer.readUInt16LE(position + 28);
    const extraLength = buffer.readUInt16LE(position + 30);
    const commentLength = buffer.readUInt16LE(position + 32);
    const next = position + 46 + nameLength + extraLength + commentLength;
    if (next > eocd || size === 0xffffffff) throw new ApiError(400, 'The DOCX archive is unsupported.');
    const name = buffer.subarray(position + 46, position + 46 + nameLength).toString('utf8');
    if (name === 'word/document.xml') documentFound = true;
    expanded += size;
    if (expanded > 16 * 1024 * 1024) throw new ApiError(400, 'The DOCX expands beyond the supported 16 MB limit.');
    const local = buffer.readUInt32LE(position + 42);
    if (local + 30 > centralStart || buffer.readUInt32LE(local) !== 0x04034b50 || ![0, 8].includes(method) || buffer.readUInt16LE(local + 8) !== method || (buffer.readUInt16LE(local + 6) & 1)) throw new ApiError(400, 'The DOCX archive is unsupported.');
    const localNameLength = buffer.readUInt16LE(local + 26);
    const dataStart = local + 30 + localNameLength + buffer.readUInt16LE(local + 28);
    if (dataStart + compressedSize > centralStart || buffer.subarray(local + 30, local + 30 + localNameLength).toString('utf8') !== name) throw new ApiError(400, 'The DOCX archive is malformed.');
    // A forged central-directory size must not bypass the expansion limit.
    try {
      const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
      const actual = method === 0 ? compressed.length : inflateRawSync(compressed, { maxOutputLength: Math.max(1, size) }).length;
      if (actual !== size) throw new Error('Size mismatch');
    } catch { throw new ApiError(400, 'The DOCX archive contains invalid or oversized compressed content.'); }
    position = next;
  }
  if (!documentFound) throw new ApiError(400, 'This archive is not a Word DOCX document.');
  return 'docx';
}

export async function parseDocument(buffer: Buffer, filename: string, mime: string): Promise<string> {
  const kind = validateDocument(buffer, filename, mime);
  let text: string;
  try {
    if (kind === 'docx') {
      text = (await mammoth.extractRawText({ buffer })).value;
    } else {
      const { PDFParse } = await import('pdf-parse');
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        const info = await parser.getInfo();
        if (info.total > 30) throw new ApiError(422, 'CV PDFs must contain no more than 30 pages.');
        text = (await parser.getText()).text;
      } finally { await parser.destroy(); }
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(422, 'The document could not be read. Use an unprotected file containing selectable text.');
  }
  text = text.replace(/\u0000/g, '').trim();
  if (text.replace(/\s/g, '').length < 40) throw new ApiError(422, 'No usable CV text was found. Scanned or image-only CVs need OCR before uploading.');
  if (text.length > MAX_TEXT_CHARS) throw new ApiError(422, 'This CV exceeds the 100,000 character processing limit. Shorten it and upload again.');
  return text;
}
