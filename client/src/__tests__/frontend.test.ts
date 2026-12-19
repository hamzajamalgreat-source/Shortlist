import { describe, expect, it } from 'vitest';
import { csvCell } from '../utils/api';
import { sampleCandidates, sampleJob } from '../utils/demo';
import { jobInputSchema, profileSchema } from '../../../shared/types/schema';
describe('CSV export safety', () => {
    it('quotes commas, quotes, and newlines without losing their content', () => {
        expect(csvCell('Alice, "Engineer"\nRemote')).toBe('"Alice, ""Engineer""\nRemote"');
    });
    it.each(['=HYPERLINK("https://example.com")', ' +SUM(A1:A2)', '-1+1', '@SUM(A1)', '\t=1'])('neutralizes spreadsheet formula prefix %s', value => {
        expect(csvCell(value).startsWith('"\'')).toBe(true);
    });
    it('preserves ordinary values', () => {
        expect(csvCell('Amelia Bennett')).toBe('"Amelia Bennett"');
        expect(csvCell(94.5)).toBe('"94.5"');
        expect(csvCell(null)).toBe('""');
    });
});
describe('fictional demo fixtures', () => {
    it('uses schema-valid profiles and real deterministic scores', () => {
        expect(jobInputSchema.safeParse(sampleJob).success).toBe(true);
        const candidates = sampleCandidates();
        expect(candidates).toHaveLength(8);
        for (const candidate of candidates) {
            expect(profileSchema.safeParse(candidate.profile).success).toBe(true);
            expect(candidate.score?.eligibility).toBe(candidate.eligibility);
            expect(candidate.source_text).toContain(candidate.profile!.name);
        }
    });
    it('keeps missing experience and unmet experience out of the shortlist', () => {
        const candidates = sampleCandidates();
        const noDates = candidates.find(c => c.profile?.name === 'Noah Patel')!;
        const tooJunior = candidates.find(c => c.profile?.name === 'James Wilson')!;
        expect(noDates.eligibility).toBe('Needs Review');
        expect(noDates.rank).toBeNull();
        expect(tooJunior.eligibility).toBe('Not Eligible');
        expect(tooJunior.rank).toBeNull();
        expect(candidates.filter(c => c.rank).every(c => c.eligibility === 'Eligible')).toBe(true);
    });
});
