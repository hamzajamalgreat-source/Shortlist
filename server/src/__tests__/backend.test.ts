import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Server } from 'node:http';
import { type AddressInfo } from 'node:net';
import { deflateRawSync } from 'node:zlib';
import { createApp } from '../app.ts';
import { documentFilename, validateDocument, parseDocument } from '../utils/parser.ts';
import { validateEvidence } from '../utils/extractor.ts';
import { type Config } from '../config/config.ts';
import { type Candidate, type JobInput, type Profile } from '../../../shared/types/schema.ts';
import { type SupabaseClient } from '@supabase/supabase-js';

const servers: Server[] = [];
afterEach(async () => { await Promise.all(servers.splice(0).map(server => new Promise<void>(resolve => { server.closeAllConnections(); server.close(() => resolve()); }))); });
const settings: Config = { supabaseUrl: 'https://example.supabase.co', supabaseKey: 'public-key', xaiKey: 'test', xaiModel: 'test-model', openaiKey: '', openaiModel: 'gpt-4o', groqKey: '', groqModel: 'openai/gpt-oss-120b', clientOrigin: 'http://localhost:5173', port: 0 };
async function run(options: Parameters<typeof createApp>[0] = {}) {
  const app = createApp({ settings, ...options });
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>(resolve => server.once('listening', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
const validId = 'b3c1418d-760f-4948-9cce-37dca18a1f29';
const ownerId = '6bb0ba3b-30bb-4f9d-92ea-a46eca97a891';
const profile: Profile = { schemaVersion: '1.0', name: 'Avery Morgan', headline: '', skills: [{ name: 'React', evidence: 'React products' }], experience: [], education: { relation: 'not_stated', qualification: '', evidence: '' }, projects: [], warnings: [] };
const job: JobInput = { title: 'Frontend Engineer', department: 'Product', location: 'Remote', employment: 'Full-time', description: 'Build accessible React products.', requiredSkills: ['React'], preferredSkills: [], minYears: 0, educationRequirement: '', technologies: ['React'], requiredTasks: [], preferredTasks: [], mandatory: [{ id: 'react', type: 'skill', value: 'React' }], weights: { skills: 100, experience: 0, projects: 0, education: 0 } };
const candidate: Candidate = { id: validId, job_id: '76ff2df0-19af-438d-88ca-f11801dd1727', owner_id: ownerId, filename: 'sample.pdf', storage_path: `${ownerId}/76ff2df0-19af-438d-88ca-f11801dd1727/${validId}.pdf`, status: 'Uploaded', eligibility: 'Needs Review', profile: null, score: null, source_text: null, error: null, review_status: 'Unreviewed', created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z' };

function mockDatabase(results: unknown[]) {
  const writes: Record<string, unknown>[] = [];
  const db = {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: ownerId } }, error: null }) },
    from: vi.fn().mockImplementation(() => {
      const result = results.shift();
      const query = { select: vi.fn(), eq: vi.fn(), or: vi.fn(), update: vi.fn(), maybeSingle: vi.fn(), single: vi.fn() };
      query.select.mockReturnValue(query); query.eq.mockReturnValue(query); query.or.mockReturnValue(query);
      query.update.mockImplementation((value: Record<string, unknown>) => { writes.push(value); return query; });
      query.maybeSingle.mockResolvedValue({ data: result, error: null }); query.single.mockResolvedValue({ data: result, error: null });
      return query;
    }),
    storage: { from: vi.fn().mockReturnValue({ download: vi.fn().mockResolvedValue({ data: new Blob([new Uint8Array(samplePdf('Avery Morgan builds accessible React products with TypeScript and Node.js.'))]), error: null }) }) },
  };
  return { db, writes };
}

function storedZip(files: Record<string, string>): Buffer {
  const local: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const [name, value] of Object.entries(files)) {
    const filename = Buffer.from(name), content = Buffer.from(value), compressed = deflateRawSync(content);
    let crc = 0xffffffff;
    for (const byte of content) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
    crc = (crc ^ 0xffffffff) >>> 0;
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50); header.writeUInt16LE(20, 4); header.writeUInt16LE(8, 8); header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18); header.writeUInt32LE(content.length, 22); header.writeUInt16LE(filename.length, 26);
    local.push(header, filename, compressed);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6); directory.writeUInt16LE(8, 10); directory.writeUInt32LE(crc, 16);
    directory.writeUInt32LE(compressed.length, 20); directory.writeUInt32LE(content.length, 24); directory.writeUInt16LE(filename.length, 28); directory.writeUInt32LE(offset, 42);
    central.push(directory, filename); offset += header.length + filename.length + compressed.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}

function samplePdf(text: string): Buffer {
  const stream = `BT /F1 12 Tf 50 750 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let body = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(body)); body += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = Buffer.byteLength(body);
  body += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(value => `${String(value).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body);
}

describe('API authentication and ownership', () => {
  it('reports configuration without accessing a private database', async () => {
    const clientFactory = vi.fn();
    const base = await run({ clientFactory });
    const response = await fetch(`${base}/api/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ configured: true, extractorConfigured: true });
    expect(clientFactory).not.toHaveBeenCalled();
  });
  it('requires authentication before workspace or upload access', async () => {
    const clientFactory = vi.fn();
    const base = await run({ clientFactory });
    expect((await fetch(`${base}/api/workspace`)).status).toBe(401);
    expect((await fetch(`${base}/api/jobs/${validId}/candidates`, { method: 'POST' })).status).toBe(401);
    expect(clientFactory).not.toHaveBeenCalled();
  });
  it('rejects an invalid bearer session using verified getUser', async () => {
    const getUser = vi.fn().mockResolvedValue({ data: { user: null }, error: { message: 'invalid' } });
    const factory = vi.fn().mockReturnValue({ auth: { getUser } } as unknown as SupabaseClient);
    const base = await run({ clientFactory: factory });
    const response = await fetch(`${base}/api/workspace`, { headers: { Authorization: 'Bearer invalid-jwt' } });
    expect(response.status).toBe(401);
    expect(getUser).toHaveBeenCalledWith('invalid-jwt');
    expect(factory.mock.calls[0][2].global.headers.Authorization).toBe('Bearer invalid-jwt');
  });
  it('checks both record id and owner before signing a CV URL', async () => {
    const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) };
    query.select.mockReturnValue(query); query.eq.mockReturnValue(query);
    const storage = { from: vi.fn() };
    const db = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: ownerId } }, error: null }) }, from: vi.fn().mockReturnValue(query), storage };
    const base = await run({ clientFactory: vi.fn().mockReturnValue(db as unknown as SupabaseClient) });
    const response = await fetch(`${base}/api/candidates/${validId}/file`, { headers: { Authorization: 'Bearer session' } });
    expect(response.status).toBe(404);
    expect(query.eq).toHaveBeenCalledWith('id', validId);
    expect(query.eq).toHaveBeenCalledWith('owner_id', ownerId);
    expect(storage.from).not.toHaveBeenCalled();
  });
  it('rejects invalid job weights before any write', async () => {
    const from = vi.fn();
    const db = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: ownerId } }, error: null }) }, from };
    const base = await run({ clientFactory: vi.fn().mockReturnValue(db as unknown as SupabaseClient) });
    const response = await fetch(`${base}/api/jobs`, { method: 'POST', headers: { Authorization: 'Bearer session', 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Engineer', department: 'Product', location: 'Remote', employment: 'Full-time', description: 'Build and maintain a React product.', requiredSkills: [], preferredSkills: [], minYears: 0, educationRequirement: '', technologies: [], requiredTasks: [], preferredTasks: [], mandatory: [], weights: { skills: 60, experience: 20, projects: 20, education: 20 } }) });
    expect(response.status).toBe(400);
    expect((await response.json() as { error: string }).error).toContain('100%');
    expect(from).not.toHaveBeenCalled();
  });
  it('claims processing, reads the saved CV and persists deterministic scores', async () => {
    const { db, writes } = mockDatabase([candidate, { id: candidate.job_id, owner_id: ownerId, criteria: job, created_at: candidate.created_at }, { id: candidate.id }, { ...candidate, status: 'Checking' }, { ...candidate, status: 'Scored' }]);
    const extract = vi.fn().mockResolvedValue(profile);
    const base = await run({ clientFactory: vi.fn().mockReturnValue(db as unknown as SupabaseClient), extract });
    const response = await fetch(`${base}/api/candidates/${validId}/process`, { method: 'POST', headers: { Authorization: 'Bearer session' } });
    expect(response.status).toBe(200);
    expect(writes.map(value => value.status)).toEqual(['Extracting', 'Checking', 'Scored']);
    expect(writes[0]).toMatchObject({ profile: null, score: null, eligibility: 'Needs Review', review_status: 'Unreviewed' });
    expect(extract).toHaveBeenCalledOnce();
    expect(writes[2].score).toMatchObject({ final: 100, eligibility: 'Eligible', asOf: '2026-11' });
    expect(writes[1].source_text).toContain('React products');
  });
  it('does not call paid extraction when another request already owns the processing claim', async () => {
    const { db } = mockDatabase([candidate, { id: candidate.job_id, owner_id: ownerId, criteria: job, created_at: candidate.created_at }, null]);
    const extract = vi.fn();
    const base = await run({ clientFactory: vi.fn().mockReturnValue(db as unknown as SupabaseClient), extract });
    const response = await fetch(`${base}/api/candidates/${validId}/process`, { method: 'POST', headers: { Authorization: 'Bearer session' } });
    expect(response.status).toBe(409);
    expect(extract).not.toHaveBeenCalled();
    expect(db.storage.from).not.toHaveBeenCalled();
  });
});

describe('document and evidence validation', () => {
  it('preserves the validated extension when shortening long uploaded filenames', () => {
    const filename = documentFilename(`${'a'.repeat(250)}.DOCX`, 'docx');
    expect(filename.length).toBe(200);
    expect(filename.endsWith('.docx')).toBe(true);
    expect(documentFilename('folder\\sample.PDF', 'pdf')).toBe('folder_sample.pdf');
  });
  it('reads selectable text from a real PDF document', async () => {
    const text = 'Avery Morgan builds accessible React products with TypeScript and Node.js.';
    await expect(parseDocument(samplePdf(text), 'sample.pdf', 'application/pdf')).resolves.toContain(text);
  });
  it('reads a Word DOCX document and rejects excessive expanded ZIP size', async () => {
    const text = 'Avery Morgan builds accessible React products with TypeScript and Node.js.';
    const buffer = storedZip({
      '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      '_rels/.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      'word/document.xml': `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`,
    });
    await expect(parseDocument(buffer, 'sample.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')).resolves.toContain(text);
    const oversized = Buffer.from(buffer);
    const directory = oversized.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
    oversized.writeUInt32LE(17 * 1024 * 1024, directory + 24);
    expect(() => validateDocument(oversized, 'sample.docx', 'application/octet-stream')).toThrow('16 MB');
    const forged = Buffer.from(buffer);
    forged.writeUInt32LE(1, directory + 24);
    expect(() => validateDocument(forged, 'sample.docx', 'application/octet-stream')).toThrow('compressed content');
  });
  it('rejects empty, renamed, tiny, unsupported and oversized documents', () => {
    expect(() => validateDocument(Buffer.alloc(0), 'cv.pdf', 'application/pdf')).toThrow('nonempty');
    expect(() => validateDocument(Buffer.from('not PDF'), 'cv.pdf', 'application/pdf')).toThrow('PDF header');
    expect(() => validateDocument(Buffer.from('x'), 'cv.docx', 'application/octet-stream')).toThrow('DOCX archive');
    expect(() => validateDocument(Buffer.from('x'), 'cv.exe', 'application/octet-stream')).toThrow('Only PDF');
    expect(() => validateDocument(Buffer.alloc(4 * 1024 * 1024 + 1), 'cv.pdf', 'application/pdf')).toThrow('4 MB');
  });
  it('turns parser failures into an actionable error without upstream details', async () => {
    await expect(parseDocument(Buffer.from('%PDF-not-a-valid-document'), 'cv.pdf', 'application/pdf')).rejects.toThrow('selectable text');
  });
  it('requires literal evidence and the skill name, including known aliases', () => {
    const base: Profile = { schemaVersion: '1.0', name: 'Candidate', headline: '', skills: [{ name: 'React', evidence: 'Built with React.js' }], experience: [], education: { relation: 'not_stated', qualification: '', evidence: '' }, projects: [], warnings: [] };
    expect(() => validateEvidence(base, 'Built with React.js and TypeScript')).not.toThrow();
    expect(() => validateEvidence(base, 'No project details')).toThrow('does not match');
    expect(() => validateEvidence({ ...base, skills: [{ name: 'Python', evidence: 'Built with React.js' }] }, 'Built with React.js')).toThrow('not named');
  });
  it('rejects contradictory employment dates before scoring', () => {
    const profile: Profile = { schemaVersion: '1.0', name: 'Candidate', headline: '', skills: [], experience: [{ company: 'Acme', start: '2025-01', end: '2024-01', relevant: true, evidence: 'Worked at Acme' }], education: { relation: 'not_stated', qualification: '', evidence: '' }, projects: [], warnings: [] };
    expect(() => validateEvidence(profile, 'Worked at Acme')).toThrow('end date');
  });
  it('distinguishes C, C++ and C# when validating named skill evidence', () => {
    const base: Profile = { schemaVersion: '1.0', name: 'Candidate', headline: '', skills: [], experience: [], education: { relation: 'not_stated', qualification: '', evidence: '' }, projects: [], warnings: [] };
    for (const [name, evidence] of [['C', 'Built with C++'], ['C', 'Built with C#'], ['C++', 'Built with C#'], ['C#', 'Built with C++'], ['C', 'Built with C.js'], ['JavaScript', 'Built with Node.js']]) {
      expect(() => validateEvidence({ ...base, skills: [{ name, evidence }] }, evidence)).toThrow('not named');
    }
    for (const name of ['C', 'C++', 'C#']) {
      const evidence = `Built with ${name}, then tested the product.`;
      expect(() => validateEvidence({ ...base, skills: [{ name, evidence }] }, evidence)).not.toThrow();
      const sentenceEvidence = `Built with ${name}.`;
      expect(() => validateEvidence({ ...base, skills: [{ name, evidence: sentenceEvidence }] }, sentenceEvidence)).not.toThrow();
    }
  });
});
