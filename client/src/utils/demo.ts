import type { Candidate, Job, Profile, WorkspaceData } from '../../../shared/types/schema';
import { scoreCandidate, rankCandidates } from '../../../shared/scoring/scoring';
const KEY = 'shortlist-demo-v1';
export const sampleJob: Job = {
    id: 'demo-job-1', owner_id: 'demo', created_at: '2026-11-12T09:00:00Z', title: 'Senior Frontend Developer', department: 'Engineering', location: 'Remote', employment: 'Full-time',
    description: 'Build accessible, responsive web experiences with React and TypeScript. Collaborate with design, maintain component systems, and improve application performance.',
    requiredSkills: ['React', 'TypeScript', 'CSS', 'Accessibility'], preferredSkills: ['Next.js', 'Figma', 'Testing'], minYears: 3, educationRequirement: 'Bachelor degree in Computer Science or related field', technologies: ['React', 'TypeScript', 'CSS'], requiredTasks: ['Build accessible web interfaces'], preferredTasks: ['Maintain a design system'], weights: { skills: 40, experience: 25, projects: 25, education: 10 }, mandatory: [{ id: 'react', type: 'skill', value: 'React' }, { id: 'experience', type: 'experience', value: 3 }],
};
export function sampleCandidates(job: Job = sampleJob): Candidate[] {
    const people = [
        { name: 'Amelia Bennett', headline: 'Senior Frontend Engineer', skills: ['React', 'TypeScript', 'CSS', 'Accessibility', 'Next.js', 'Figma', 'Testing'], start: '2020-03', edu: 'meets', role: true, detail: true, tech: ['React', 'TypeScript', 'CSS'], required: true },
        { name: 'Daniel Kim', headline: 'Frontend Developer', skills: ['React', 'TypeScript', 'CSS', 'Accessibility', 'Testing'], start: '2021-05', edu: 'meets', role: true, detail: true, tech: ['React', 'TypeScript', 'CSS'], required: true },
        { name: 'Sofia Martinez', headline: 'UI Engineer & Design Systems', skills: ['React', 'TypeScript', 'CSS', 'Accessibility', 'Figma'], start: '2022-01', edu: 'related', role: true, detail: true, tech: ['React', 'TypeScript', 'CSS'], required: true },
        { name: 'Oliver Chen', headline: 'Full Stack Developer', skills: ['React', 'TypeScript', 'CSS', 'Next.js'], start: '2021-07', edu: 'meets', role: true, detail: false, tech: ['React', 'TypeScript'], required: true },
        { name: 'Aisha Rahman', headline: 'React Developer', skills: ['React', 'CSS', 'Accessibility', 'Testing'], start: '2022-11', edu: 'meets', role: true, detail: true, tech: ['React', 'CSS'], required: true },
        { name: 'James Wilson', headline: 'Frontend Developer', skills: ['React', 'TypeScript', 'CSS'], start: '2024-01', edu: 'meets', role: true, detail: false, tech: ['React', 'TypeScript'], required: false },
        { name: 'Lily Thompson', headline: 'Product Engineer', skills: ['TypeScript', 'CSS', 'Accessibility', 'Figma'], start: '2020-06', edu: 'not_stated', role: true, detail: true, tech: ['TypeScript', 'CSS'], required: true },
        { name: 'Noah Patel', headline: 'Frontend Engineer', skills: ['React', 'TypeScript', 'CSS', 'Accessibility'], start: '2021-09', edu: 'meets', role: true, detail: true, tech: ['React', 'TypeScript', 'CSS'], required: true },
    ];
    const list = people.map((person, i) => {
        const skillEvidence = person.skills.map(s => `Used ${s} to build production web interfaces.`);
        const expEvidence = `Frontend engineering at ${['Northstar', 'Atlas', 'Studio Nine', 'Orbit', 'Bloom', 'Canvas', 'Forma', 'Linear Labs'][i]}, ${person.start} to 2026-10, working on accessible web interfaces.`;
        const techEvidence = `Built the customer portal using ${person.tech.join(', ')}.`;
        const requiredEvidence = person.required ? 'Built accessible web interfaces with keyboard navigation and screen-reader support.' : '';
        const roleEvidence = person.role ? 'Led frontend implementation and collaborated with product designers.' : '';
        const detailEvidence = person.detail ? 'Reduced page load time by 32 percent through code splitting and image optimization.' : '';
        const eduEvidence = person.edu === 'not_stated' ? '' : person.edu === 'meets' ? 'Bachelor of Science in Computer Science.' : 'Diploma in Software Engineering.';
        const profile: Profile = { schemaVersion: '1.0', name: person.name, headline: person.headline, skills: person.skills.map((name, n) => ({ name, evidence: skillEvidence[n] })), experience: i === 7 ? [] : [{ company: ['Northstar', 'Atlas', 'Studio Nine', 'Orbit', 'Bloom', 'Canvas', 'Forma', 'Linear Labs'][i], start: person.start, end: '2026-10', relevant: true, evidence: expEvidence }], education: { relation: person.edu as Profile['education']['relation'], qualification: eduEvidence, evidence: eduEvidence }, projects: [{ name: ['Commerce platform', 'Customer workspace', 'Accessible component library', 'Analytics dashboard', 'Learning platform', 'Portfolio system', 'Product workspace', 'Team dashboard'][i], technologies: person.tech, technologyEvidence: techEvidence, requiredTaskEvidence: requiredEvidence, preferredTaskEvidence: 'Maintained a design system shared across product teams.', roleEvidence, detailEvidence, description: [techEvidence, requiredEvidence, roleEvidence, detailEvidence].filter(Boolean).join(' ') }], warnings: i === 7 ? ['Employment dates were not stated. Confirm relevant experience before shortlisting.'] : [] };
        const score = scoreCandidate(job, profile, '2026-11');
        const source = [person.name, person.headline, ...skillEvidence, i === 7 ? 'Employment dates not provided.' : expEvidence, eduEvidence, techEvidence, requiredEvidence, 'Maintained a design system shared across product teams.', roleEvidence, detailEvidence].join('\n\n');
        return { id: `demo-${job.id}-${i + 1}`, job_id: job.id, owner_id: 'demo', filename: `${person.name.toLowerCase().replaceAll(' ', '_')}_cv.pdf`, storage_path: '', status: 'Scored', eligibility: score.eligibility, profile, score, source_text: source, error: null, review_status: i === 1 ? 'Reviewed' : 'Unreviewed', created_at: `2026-11-${String(12 + i % 5).padStart(2, '0')}T10:00:00Z`, updated_at: '2026-11-17T10:00:00Z' } as Candidate;
    });
    return rankCandidates(list);
}
export function seedDemo(): WorkspaceData { return { jobs: [sampleJob], candidates: sampleCandidates() }; }
export function loadDemo(): WorkspaceData {
    try {
        const saved = localStorage.getItem(KEY);
        if (saved) {
            const data = JSON.parse(saved);
            if (Array.isArray(data.jobs) && Array.isArray(data.candidates))
                return data;
        }
    }
    catch { /* Invalid local demo data is replaced with the documented sample workspace. */ }
    return seedDemo();
}
export function saveDemo(data: WorkspaceData) { localStorage.setItem(KEY, JSON.stringify(data)); }
