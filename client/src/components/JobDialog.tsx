import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FileText, LoaderCircle, Plus, Sparkles, Upload } from 'lucide-react';
import { jobInputSchema, type JobInput, type Weights } from '../../../shared/types/schema';
import { api } from '../utils/api';

const errorMessage = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong. Please retry.';

// Animated SVG progress circle shown while AI is parsing the job description.
// It ticks up over ~25 seconds (typical Groq response time) so the user always
// sees forward motion. The circle never reaches 100% until parsing completes.
function ParseProgress({ elapsed }: { elapsed: number }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  // Logarithmic curve: fast early progress, slows near 90%
  const pct = Math.min(90, Math.round(90 * (1 - Math.exp(-elapsed / 20))));
  const offset = circumference * (1 - pct / 100);
  return (
    <div className="parse-progress-wrap" role="status" aria-label={`Parsing ${pct}%`}>
      <svg width="72" height="72" viewBox="0 0 72 72" className="parse-progress-svg">
        <circle cx="36" cy="36" r={radius} className="parse-progress-track" />
        <circle
          cx="36" cy="36" r={radius}
          className="parse-progress-fill"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s linear' }}
        />
      </svg>
      <div className="parse-progress-label">
        <span className="parse-pct">{pct}%</span>
        <span className="parse-pct-sub">Reading…</span>
      </div>
    </div>
  );
}

export function JobDialog({ onClose, onSubmit, busy, token }: {
  onClose: () => void;
  onSubmit: (input: JobInput) => Promise<void>;
  busy: boolean;
  token: string;
}) {
  const [error, setError] = useState('');
  const [parsing, setParsing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [mode, setMode] = useState<'form' | 'paste' | 'upload'>('form');
  const [parseText, setParseText] = useState('');
  const [parseFile, setParseFile] = useState<File | null>(null);
  const [prefill, setPrefill] = useState<Partial<JobInput> | null>(null);
  const [required, setRequired] = useState('React, TypeScript, CSS');
  const [preferredSkills, setPreferredSkills] = useState('');
  const [minYears, setMinYears] = useState(3);
  const [educationRequirement, setEducationRequirement] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [requiredTasks, setRequiredTasks] = useState('');
  const [preferredTasks, setPreferredTasks] = useState('');
  const [weights, setWeights] = useState<Weights>({ skills: 40, experience: 25, projects: 25, education: 10 });
  const [mandatorySkills, setMandatorySkills] = useState<string[]>([]);
  const [mandatoryExperience, setMandatoryExperience] = useState(false);
  const [mandatoryEducation, setMandatoryEducation] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Tick the elapsed counter every second while parsing
  useEffect(() => {
    if (parsing) {
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [parsing]);

  // Apply prefilled values to controlled inputs when AI returns
  useEffect(() => {
    if (!prefill) return;
    if (prefill.requiredSkills) setRequired(prefill.requiredSkills.join(', '));
    if (prefill.preferredSkills) setPreferredSkills(prefill.preferredSkills.join(', '));
    if (prefill.minYears !== undefined) setMinYears(prefill.minYears);
    if (prefill.educationRequirement !== undefined) setEducationRequirement(prefill.educationRequirement);
    if (prefill.technologies) setTechnologies(prefill.technologies.join(', '));
    if (prefill.requiredTasks) setRequiredTasks(prefill.requiredTasks.join(', '));
    if (prefill.preferredTasks) setPreferredTasks(prefill.preferredTasks.join(', '));
    if (prefill.weights) setWeights(prefill.weights);
    // Set uncontrolled fields via DOM
    const f = formRef.current;
    if (f) {
      const set = (name: string, val: string) => {
        const el = f.elements.namedItem(name);
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)
          el.value = val;
      };
      if (prefill.title) set('title', prefill.title);
      if (prefill.department) set('department', prefill.department);
      if (prefill.location) set('location', prefill.location);
      if (prefill.employment) set('employment', prefill.employment);
      if (prefill.description) set('description', prefill.description);
    }
  }, [prefill]);

  const runParse = async (text: string) => {
    setParsing(true); setError('');
    try {
      const result = await api<JobInput>('/jobs/parse', token, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setPrefill(result);
      setMode('form');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setParsing(false);
    }
  };

  const parseFromText = () => { if (parseText.trim()) void runParse(parseText); };

  const parseFromFile = async () => {
    if (!parseFile) return;
    setParsing(true); setError('');
    try {
      // Extract text client-side via the server's existing document parsing
      const body = new FormData();
      body.append('file', parseFile);
      const res = await fetch('/api/jobs/parse-file', {
        headers: { Authorization: `Bearer ${token}` },
        method: 'POST',
        body,
      });
      const data = await res.json() as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Could not read the file.');
      await runParse(data.text!);
    } catch (e) {
      setError(errorMessage(e));
      setParsing(false);
    }
  };

  const total = Object.values(weights).reduce((s, n) => s + n, 0);
  const split = (v: string) => v.split(',').map(s => s.trim()).filter(Boolean);
  const skills = required.split(',').map(s => s.trim()).filter(Boolean);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError('');
    const f = new FormData(e.currentTarget);
    const eduReq = educationRequirement.trim();
    const input = {
      title: f.get('title'), department: f.get('department'), location: f.get('location'),
      employment: f.get('employment'), description: f.get('description'),
      requiredSkills: skills, preferredSkills: split(preferredSkills),
      minYears, educationRequirement: eduReq, technologies: split(technologies),
      requiredTasks: split(requiredTasks), preferredTasks: split(preferredTasks), weights,
      mandatory: [
        ...skills.filter(s => mandatorySkills.includes(s)).map((value, i) => ({ id: `skill-${i}`, type: 'skill' as const, value })),
        ...(mandatoryExperience ? [{ id: 'experience', type: 'experience' as const, value: minYears }] : []),
        ...(mandatoryEducation && eduReq ? [{ id: 'education', type: 'education' as const, value: eduReq }] : []),
      ],
    };
    const parsed = jobInputSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues.map(i => `${i.path.join('.') || 'Job'}: ${i.message}`).join(' · '));
      return;
    }
    try { await onSubmit(parsed.data); } catch (e) { setError(errorMessage(e)); }
  };

  // ── Parsing overlay ──────────────────────────────────────────────────────
  if (parsing) return (
    <div className="modal-backdrop">
      <div className="modal parse-loading-modal">
        <div className="parse-loading-inner">
          <ParseProgress elapsed={elapsed} />
          <h3>Reading job description…</h3>
          <p>AI is extracting skills, requirements, and experience criteria. This takes about 15–25 seconds.</p>
          <p className="parse-elapsed">Elapsed: {elapsed}s</p>
        </div>
      </div>
    </div>
  );

  // ── Paste text mode ──────────────────────────────────────────────────────
  if (mode === 'paste') return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setMode('form'); }}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Parse job description">
        <div className="modal-heading">
          <div><h2>Paste job description</h2><p>AI will read it and fill in the form fields. Review before saving.</p></div>
          <button className="icon-button" aria-label="Close" onClick={() => setMode('form')}>✕</button>
        </div>
        <div className="job-form">
          <label>Job description text
            <textarea className="parse-textarea" value={parseText} onChange={e => setParseText(e.target.value)}
              rows={13} placeholder="Paste the full job description here — responsibilities, requirements, skills, experience…" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={() => { setMode('form'); setError(''); }}>Back</button>
            <button className="button primary" onClick={parseFromText} disabled={!parseText.trim()}>
              <Sparkles size={16} />Fill form with AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Upload file mode ─────────────────────────────────────────────────────
  if (mode === 'upload') return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setMode('form'); }}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Upload job description file">
        <div className="modal-heading">
          <div><h2>Upload job description</h2><p>Upload a PDF or DOCX file — AI will extract the details and fill the form.</p></div>
          <button className="icon-button" aria-label="Close" onClick={() => setMode('form')}>✕</button>
        </div>
        <div className="job-form">
          <label className={`dropzone ${parseFile ? 'has-file' : ''}`}>
            <input type="file" accept=".pdf,.docx" onChange={e => { const f = e.target.files?.[0]; if (f) { setParseFile(f); setError(''); } }} />
            {parseFile
              ? <><FileText size={31} /><strong>{parseFile.name}</strong><span>{Math.ceil(parseFile.size / 1024)} KB · Click to change</span></>
              : <><Upload size={31} /><strong>Drop job description here</strong><span>or click to browse — PDF or DOCX, up to 4 MB</span></>
            }
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={() => { setMode('form'); setError(''); }}>Back</button>
            <button className="button primary" onClick={() => void parseFromFile()} disabled={!parseFile}>
              <Sparkles size={16} />Read file with AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Main form ────────────────────────────────────────────────────────────
  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Create a new opening">
        <div className="modal-heading">
          <div><h2>Create a new opening</h2><p>A clear brief gives every candidate a fairer comparison.</p></div>
          <button className="icon-button" aria-label="Close dialog" onClick={() => { if (!busy) onClose(); }}>✕</button>
        </div>
        <form ref={formRef} onSubmit={submit} className="job-form">
          {/* AI auto-fill bar */}
          <div className="parse-trigger">
            <button type="button" className="button secondary" onClick={() => { setMode('upload'); setError(''); }}>
              <Upload size={15} />Upload job description
            </button>
            <button type="button" className="button secondary" onClick={() => { setMode('paste'); setError(''); }}>
              <Sparkles size={15} />Paste & auto-fill
            </button>
            <span>or fill in manually below</span>
          </div>

          {prefill && (
            <div className="parse-success-banner">
              <Sparkles size={15} />Fields filled from job description — review and adjust before saving.
            </div>
          )}

          <div className="form-grid">
            <label className="span-2">Job title<input name="title" required minLength={3} maxLength={120} placeholder="e.g. Senior Frontend Developer" defaultValue={prefill?.title ?? ''} /></label>
            <label>Department<input name="department" maxLength={80} placeholder="Engineering" defaultValue={prefill?.department ?? 'Engineering'} /></label>
            <label>Location<input name="location" maxLength={120} placeholder="Remote" defaultValue={prefill?.location ?? 'Remote'} /></label>
            <label>Employment
              <select name="employment" defaultValue={prefill?.employment ?? 'Full-time'}>
                <option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option>
              </select>
            </label>
            <label>Minimum relevant years
              <input name="minYears" required type="number" step="0.25" min={0} max={60} value={minYears} onChange={e => setMinYears(Number(e.target.value))} />
            </label>
            <label className="span-2">Role description
              <textarea required name="description" minLength={20} maxLength={12000} rows={3} placeholder="Describe the work, responsibilities, and relevant experience…" defaultValue={prefill?.description ?? ''} />
            </label>
          </div>

          <div className="form-section-label"><span>01</span>Skills &amp; requirements</div>
          <label>Required skills <small>Separate with commas</small>
            <input value={required} onChange={e => setRequired(e.target.value)} maxLength={3000} />
          </label>
          <div className="mandatory-checks">
            <span>Mark mandatory skills</span>
            <div>{skills.map((s, i) => (
              <label key={`${s}-${i}`}>
                <input type="checkbox" checked={mandatorySkills.includes(s)} onChange={e => setMandatorySkills(old => e.target.checked ? [...old, s] : old.filter(v => v !== s))} />
                {s}
              </label>
            ))}</div>
          </div>
          <label>Preferred skills <small>Used only for tie-breaks</small>
            <input value={preferredSkills} onChange={e => setPreferredSkills(e.target.value)} placeholder="Next.js, Figma, Testing" maxLength={3000} />
          </label>
          <label>Education requirement
            <input value={educationRequirement} onChange={e => setEducationRequirement(e.target.value)} maxLength={200} placeholder="Bachelor degree in Computer Science or related field" />
          </label>
          <div className="checkbox-row">
            <label><input type="checkbox" checked={mandatoryExperience} onChange={e => setMandatoryExperience(e.target.checked)} />Minimum experience is mandatory</label>
            <label><input type="checkbox" checked={mandatoryEducation} onChange={e => setMandatoryEducation(e.target.checked)} />Education is mandatory</label>
          </div>

          <div className="form-section-label"><span>02</span>Project evidence</div>
          <label>Job technologies <small>Separate with commas</small>
            <input value={technologies} onChange={e => setTechnologies(e.target.value)} placeholder="React, TypeScript, CSS" maxLength={3000} />
          </label>
          <label>Required project tasks <small>Separate with commas</small>
            <input value={requiredTasks} onChange={e => setRequiredTasks(e.target.value)} placeholder="Build accessible interfaces, Integrate APIs" maxLength={3000} />
          </label>
          <label>Preferred project tasks <small>Separate with commas</small>
            <input value={preferredTasks} onChange={e => setPreferredTasks(e.target.value)} placeholder="Maintain a design system" maxLength={3000} />
          </label>

          <div className="form-section-label"><span>03</span>Scoring weights <span className={`weight-total ${total === 100 ? 'valid' : 'invalid'}`}>{total} / 100%</span></div>
          <div className="weight-inputs">
            {Object.entries(weights).map(([k, v]) => (
              <label key={k} className="capitalize">{k}
                <div>
                  <input aria-label={`${k} weight`} type="number" min={0} max={100} step={1} required value={v} onChange={e => setWeights(old => ({ ...old, [k]: Number(e.target.value) }))} />
                  <span>%</span>
                </div>
              </label>
            ))}
          </div>
          <p className="form-hint">Every weight must be a whole number. Total exactly 100% to create this job.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
            <button className="button primary" disabled={busy || total !== 100}>
              {busy ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />}Create opening
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
