import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowDown, ArrowDownToLine, ArrowRight, ArrowUpRight, BarChart3, BriefcaseBusiness, Check, CheckCheck, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, FileCheck2, FileText, FolderOpen, LayoutDashboard, Leaf, LoaderCircle, LogOut, Menu, Plus, RefreshCw, Search, ShieldCheck, SlidersHorizontal, Sparkles, Upload, Users, X, TriangleAlert, Eye, Pencil, ExternalLink, Ban } from 'lucide-react';
import { jobInputSchema, profileSchema, type Candidate, type Job, type JobInput, type Profile, type WorkspaceData, type Weights } from '../../shared/schema';
import { rankCandidates, scoreCandidate } from '../../shared/scoring';
import { api, configurationError, downloadCsv, isDemo, supabase } from './api';
import { loadDemo, sampleCandidates, saveDemo, seedDemo } from './demo';
type View = 'overview' | 'candidates' | 'criteria' | 'guide';
type Filter = 'All candidates' | 'Shortlist' | 'Needs review' | 'Not eligible' | 'Failed' | 'Excluded';
const filters: Filter[] = ['All candidates', 'Shortlist', 'Needs review', 'Not eligible', 'Failed', 'Excluded'];
const empty: WorkspaceData = { jobs: [], candidates: [] };
const initials = (name: string) => name.split(' ').slice(0, 2).map(s => s[0]).join('').toUpperCase();
const round = (n: number) => Number.isInteger(n) ? n : n.toFixed(1);
const errorMessage = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong. Please retry.';
function Dialog({ title, subtitle, onClose, children, wide = false }: {
    title: string;
    subtitle?: string;
    onClose: () => void;
    children: ReactNode;
    wide?: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    close.current = onClose;
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const oldOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const node = ref.current;
        const focusable = () => Array.from(node?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex="0"]') ?? []);
        focusable()[0]?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape')
            close.current(); if (e.key === 'Tab') {
            const all = focusable();
            const first = all[0], last = all[all.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last?.focus();
            }
            else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first?.focus();
            }
        } };
        document.addEventListener('keydown', onKey);
        return () => { document.body.style.overflow = oldOverflow; document.removeEventListener('keydown', onKey); previous?.focus(); };
    }, []);
    return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget)
        onClose(); }}><div ref={ref} className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></div>{children}</div></div>;
}
function AuthScreen() {
    const [signup, setSignup] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState('');
    const submit = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setBusy(true); setError(''); setMessage(''); const data = new FormData(e.currentTarget); try {
        const credentials = { email: String(data.get('email')), password: String(data.get('password')) };
        const result = signup ? await supabase!.auth.signUp(credentials) : await supabase!.auth.signInWithPassword(credentials);
        if (result.error)
            throw result.error;
        if (signup && !result.data.session)
            setMessage('Check your email to confirm your account, then sign in.');
    }
    catch (e) {
        setError(errorMessage(e));
    }
    finally {
        setBusy(false);
    } };
    return <div className="auth-layout"><aside className="auth-art"><Brand /><div><span className="eyebrow light">A LITTLE CLARITY GOES A LONG WAY</span><h1>Find the signal.<br />See the person.</h1><p>One considered workspace for CVs, clear criteria, and decisions you can explain.</p><div className="auth-orbit"><div><Leaf size={62}/></div></div></div><p className="auth-foot">Built for thoughtful hiring. Made for human decisions.</p></aside><main className="auth-form"><span className="eyebrow">YOUR RECRUITING WORKSPACE</span><h2>{signup ? 'Make room for better hiring.' : 'Welcome back.'}</h2><p>{signup ? 'Create your recruiter account to get started.' : 'Sign in to your private Shortlist workspace.'}</p><form onSubmit={submit}><label>Email address<input required type="email" name="email" autoComplete="email" placeholder="you@company.com"/></label><label>Password<input required minLength={8} maxLength={128} type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder="At least 8 characters"/></label>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="success-message" role="status">{message}</p>}<button className="button primary full" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin"/> : null}{signup ? 'Create account' : 'Sign in'}<ArrowRight size={17}/></button></form><p className="auth-switch">{signup ? 'Already have an account?' : 'New to Shortlist?'} <button onClick={() => { setSignup(!signup); setError(''); setMessage(''); }}>{signup ? 'Sign in' : 'Create an account'}</button></p><div className="auth-privacy"><ShieldCheck size={17}/><span>Your CVs stay private to your recruiter account.</span></div></main></div>;
}
function Brand() { return <div className="brand"><span className="brand-icon"><CheckCheck size={24}/></span><span>shortlist<span className="brand-dot">.</span></span></div>; }
export default function App() {
    const [session, setSession] = useState<Session | null>(null), [authReady, setAuthReady] = useState(isDemo || Boolean(configurationError));
    const sessionRef = useRef<Session | null>(null);
    const [workspace, setWorkspace] = useState<WorkspaceData>(() => isDemo ? loadDemo() : empty);
    const [selectedJob, setSelectedJob] = useState(''), [view, setView] = useState<View>('overview'), [filter, setFilter] = useState<Filter>('All candidates'), [query, setQuery] = useState('');
    const [jobDialog, setJobDialog] = useState(false), [uploadDialog, setUploadDialog] = useState(false), [detailId, setDetailId] = useState<string | null>(null), [mobileNav, setMobileNav] = useState(false);
    const [loading, setLoading] = useState(!isDemo), [busy, setBusy] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState(''), [offline, setOffline] = useState(!navigator.onLine);
    const [health, setHealth] = useState<{
        configured: boolean;
        extractorConfigured: boolean;
    } | null>(null);
    const token = session?.access_token ?? '';
    useEffect(() => { if (!supabase)
        return; let mounted = true, authEvent = false; const applySession = (next: Session | null) => { if (sessionRef.current?.user.id !== next?.user.id) {
        setWorkspace(empty);
        setSelectedJob('');
        setDetailId(null);
        setJobDialog(false);
        setUploadDialog(false);
        setBusy('');
        setError('');
        setNotice('');
        setHealth(null);
    } sessionRef.current = next; setSession(next); setAuthReady(true); }; supabase.auth.getSession().then(({ data, error }) => { if (mounted && !authEvent) {
        applySession(data.session);
        if (error)
            setError(error.message);
    } }).catch(e => { if (mounted) {
        setAuthReady(true);
        setError(errorMessage(e));
    } }); const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => { if (!mounted)
        return; authEvent = true; applySession(next); }); return () => { mounted = false; sessionRef.current = null; subscription.unsubscribe(); }; }, []);
    useEffect(() => { const on = () => setOffline(false), off = () => setOffline(true); window.addEventListener('online', on); window.addEventListener('offline', off); return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); }; }, []);
    useEffect(() => { if (!notice)
        return; const timer = setTimeout(() => setNotice(''), 6500); return () => clearTimeout(timer); }, [notice]);
    useEffect(() => { if (isDemo) {
        try {
            saveDemo(workspace);
        }
        catch {
            setError('Browser storage is full. Demo changes will last only until this page closes.');
        }
    } }, [workspace]);
    const refresh = useCallback(async () => { if (isDemo || !token)
        return; setLoading(true); setError(''); try {
        const [data, status] = await Promise.all([api<WorkspaceData>('/workspace', token), api<{
                configured: boolean;
                extractorConfigured: boolean;
            }>('/health', token)]);
        if (sessionRef.current?.access_token !== token)
            return;
        setWorkspace(data);
        setHealth(status);
    }
    catch (e) {
        if (sessionRef.current?.access_token === token)
            setError(errorMessage(e));
    }
    finally {
        if (sessionRef.current?.access_token === token)
            setLoading(false);
    } }, [token]);
    useEffect(() => { if (session)
        void refresh(); }, [session?.user.id, refresh]);
    const job = workspace.jobs.find(j => j.id === selectedJob) ?? workspace.jobs[0];
    const candidates = useMemo(() => rankCandidates(workspace.candidates.filter(c => c.job_id === job?.id)), [workspace.candidates, job?.id]);
    const shortlisted = candidates.filter(c => c.status === 'Scored' && c.eligibility === 'Eligible' && c.review_status !== 'Excluded');
    const flagged = candidates.filter(c => c.review_status !== 'Excluded' && (c.eligibility === 'Needs Review' || c.status === 'Failed'));
    const detail = workspace.candidates.find(c => c.id === detailId);
    const filtered = candidates.filter(c => {
        const matches = filter === 'All candidates' ? c.review_status !== 'Excluded' : filter === 'Shortlist' ? c.status === 'Scored' && c.eligibility === 'Eligible' && c.review_status !== 'Excluded' : filter === 'Needs review' ? c.eligibility === 'Needs Review' && c.status !== 'Failed' && c.review_status !== 'Excluded' : filter === 'Not eligible' ? c.eligibility === 'Not Eligible' && c.review_status !== 'Excluded' : filter === 'Failed' ? c.status === 'Failed' && c.review_status !== 'Excluded' : c.review_status === 'Excluded';
        return matches && [c.profile?.name, c.profile?.headline, c.filename, ...(c.profile?.skills.map(s => s.name) ?? [])].join(' ').toLowerCase().includes(query.toLowerCase());
    });
    const changeCandidate = (candidate: Candidate) => { if (!isDemo && sessionRef.current?.access_token !== token)
        return; setWorkspace(old => ({ ...old, candidates: [...old.candidates.filter(c => c.id !== candidate.id), candidate] })); };
    const isCurrent = () => isDemo || sessionRef.current?.access_token === token;
    const updateCandidate = async (candidate: Candidate, patch: {
        profile?: Profile;
        review_status?: Candidate['review_status'];
    }) => { setBusy(candidate.id); setError(''); try {
        if (isDemo) {
            const next = { ...candidate, ...patch, updated_at: new Date().toISOString() };
            if (patch.profile && job) {
                next.score = scoreCandidate(job, patch.profile, candidate.created_at.slice(0, 7));
                next.eligibility = next.score.eligibility;
                next.review_status = 'Unreviewed';
            }
            changeCandidate(next);
        }
        else
            changeCandidate(await api<Candidate>(`/candidates/${candidate.id}`, token, { method: 'PATCH', body: JSON.stringify(patch) }));
        if (isCurrent())
            setNotice(patch.profile ? 'Profile corrected and scores recalculated.' : 'Review status updated.');
    }
    catch (e) {
        if (isCurrent())
            setError(errorMessage(e));
        throw e;
    }
    finally {
        if (isCurrent())
            setBusy('');
    } };
    const processCandidate = async (candidate: Candidate) => { setBusy(candidate.id); setError(''); try {
        changeCandidate({ ...candidate, status: 'Extracting', error: null });
        const next = await api<Candidate>(`/candidates/${candidate.id}/process`, token, { method: 'POST' });
        if (!isCurrent())
            return;
        changeCandidate(next);
        setNotice(next.status === 'Failed' ? 'Processing failed. Open the record for details.' : 'CV processed. Review the supporting evidence.');
    }
    catch (e) {
        if (!isCurrent())
            return;
        setError(errorMessage(e));
        await refresh();
    }
    finally {
        if (isCurrent())
            setBusy('');
    } };
    const processAll = async () => { if (!job) return; const unprocessed = candidates.filter(c => c.job_id === job.id && (c.status === 'Uploaded' || c.status === 'Failed')); if (!unprocessed.length) return; setError(''); setNotice(`Processing ${unprocessed.length} CV${unprocessed.length !== 1 ? 's' : ''}…`); for (const c of unprocessed) { if (!isCurrent()) return; setBusy(c.id); changeCandidate({ ...c, status: 'Extracting', error: null }); try { const next = await api<Candidate>(`/candidates/${c.id}/process`, token, { method: 'POST' }); if (!isCurrent()) return; changeCandidate(next); } catch (e) { if (!isCurrent()) return; setError(`${c.filename}: ${errorMessage(e)}`); await refresh(); } finally { if (isCurrent()) setBusy(''); } } if (isCurrent()) setNotice('All CVs processed. Review each candidate\'s evidence.'); };
    const createJob = async (input: JobInput) => { setBusy('job'); setError(''); try {
        const next = isDemo ? { ...input, id: crypto.randomUUID(), owner_id: 'demo', created_at: new Date().toISOString() } : await api<Job>('/jobs', token, { method: 'POST', body: JSON.stringify(input) });
        if (!isCurrent())
            return;
        setWorkspace(old => ({ ...old, jobs: [next, ...old.jobs] }));
        setSelectedJob(next.id);
        setJobDialog(false);
        setView('overview');
        setFilter('All candidates');
        setNotice('Job created. Your criteria are ready.');
    }
    catch (e) {
        if (!isCurrent())
            return;
        throw new Error(errorMessage(e));
    }
    finally {
        if (isCurrent())
            setBusy('');
    } };
    const addSamples = () => { if (!job)
        return; const samples = sampleCandidates(job); setWorkspace(old => ({ ...old, candidates: [...old.candidates.filter(c => !samples.some(s => s.id === c.id)), ...samples] })); setUploadDialog(false); setNotice('Eight sample profiles added. These are fictional demonstration records.'); };
    const uploadFiles = async (files: File[]) => { if (!job)
        return; setBusy('upload'); setError(''); for (const file of files) {
        if (!isCurrent())
            return;
        try {
            if (file.size > 4 * 1024 * 1024)
                throw new Error(`${file.name}: file exceeds 4 MB.`);
            if (!/\.(pdf|docx)$/i.test(file.name))
                throw new Error(`${file.name}: only PDF and DOCX files are supported.`);
            const body = new FormData();
            body.append('file', file);
            const uploaded = await api<Candidate>(`/jobs/${job.id}/candidates`, token, { method: 'POST', body });
            if (!isCurrent())
                return;
            changeCandidate(uploaded);
            setNotice(`${file.name} uploaded. Processing…`);
            changeCandidate({ ...uploaded, status: 'Extracting' });
            try {
                const next = await api<Candidate>(`/candidates/${uploaded.id}/process`, token, { method: 'POST' });
                if (!isCurrent())
                    return;
                changeCandidate(next);
            }
            catch (e) {
                if (!isCurrent())
                    return;
                setError(`${file.name}: ${errorMessage(e)}`);
                await refresh();
            }
        }
        catch (e) {
            if (!isCurrent())
                return;
            setError(errorMessage(e));
        }
    } if (!isCurrent())
        return; setBusy(''); setUploadDialog(false); setNotice('Upload batch finished. Check each file status and its evidence.'); };
    const exportResults = () => { if (!job)
        return; downloadCsv([['Rank', 'Candidate', 'Role', 'Score', 'Skills', 'Experience', 'Projects', 'Education', 'Relevant years', 'Review status'], ...shortlisted.map(c => [c.rank, c.profile?.name, c.profile?.headline, c.score?.final, c.score?.components.skills, c.score?.components.experience, c.score?.components.projects, c.score?.components.education, c.score?.relevantYears, c.review_status])], `shortlist-${job.title.replace(/[^a-z0-9]/gi, '-')}.csv`); setNotice(`${shortlisted.length} eligible candidate${shortlisted.length !== 1 ? 's' : ''} exported.`); };
    if (configurationError)
        return <main className="fatal"><h1>Connect your workspace.</h1><p>{configurationError}</p><p className="small muted">To explore the fictional demo instead, remove both frontend Supabase environment values and restart.</p></main>;
    if (!authReady)
        return <main className="page-loading"><LoaderCircle className="spin"/>Opening your workspace…</main>;
    if (!isDemo && !session)
        return <AuthScreen />;
    const go = (next: View) => { setView(next); setMobileNav(false); };
    return <div className="app-shell">
    <a className="skip-link" href="#main">Skip to content</a>
    {mobileNav && <button className="nav-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation"/>}
    <aside className={`sidebar ${mobileNav ? 'open' : ''}`}><Brand /><div className="workspace-switch"><span className="workspace-logo">S</span><div><strong>Recruiting workspace</strong><span>{isDemo ? 'Demo organization' : 'Private workspace'}</span></div><ShieldCheck size={16}/></div><div className="nav-caption">WORKSPACE</div><nav aria-label="Main navigation"><button className={view === 'overview' ? 'active' : ''} onClick={() => go('overview')}><LayoutDashboard size={19}/>Overview<span className="active-dot"/></button><button className={view === 'candidates' ? 'active' : ''} onClick={() => go('candidates')}><Users size={19}/>Candidates<span className="nav-count">{candidates.length}</span></button><button className={view === 'criteria' ? 'active' : ''} onClick={() => go('criteria')}><SlidersHorizontal size={19}/>Job criteria</button></nav><div className="sidebar-bottom"><div className="sidebar-note"><span className="leaf-mark"><Leaf size={21}/></span><h3>Thoughtful hiring<br />starts with clarity.</h3><p>See the evidence.<br />Make the decision.</p><span className="note-decoration">✳</span></div><button className={`guide-link ${view === 'guide' ? 'active' : ''}`} onClick={() => go('guide')}><CircleHelp size={18}/>Workspace guide<ArrowUpRight size={15}/></button><div className="sidebar-user"><span className="user-avatar">{isDemo ? 'JD' : initials(session?.user.email ?? 'Recruiter')}</span><div><strong>{isDemo ? 'Jamie Davis' : session?.user.email?.split('@')[0]}</strong><span>{isDemo ? 'Demo recruiter' : 'Recruiter'}</span></div>{!isDemo && <button className="icon-button" aria-label="Sign out" onClick={async () => { const { error } = await supabase!.auth.signOut(); if (error)
        setError(error.message); }}><LogOut size={17}/></button>}</div></div></aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumb"><button className="mobile-toggle icon-button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={22}/></button><span>Workspace</span><ChevronRight size={14}/><strong>{view === 'criteria' ? 'Job criteria' : view === 'guide' ? 'Guide' : view === 'candidates' ? 'Candidates' : 'Overview'}</strong></div><div className="topbar-right"><span className={`mode-pill ${isDemo ? 'demo' : ''}`}><span />{isDemo ? 'Demo workspace' : 'Private workspace'}</span><span className="topbar-date">{new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}</span><span className="topbar-avatar">{isDemo ? 'JD' : initials(session?.user.email ?? 'R')}</span></div></header>
    <main id="main" className="main-content">
      {offline && <div className="banner warning" role="status"><TriangleAlert size={17}/>You are offline. {isDemo ? 'Your demo is available in this browser.' : 'Reconnect before saving changes.'}</div>}
      {error && <div className="banner error" role="alert"><TriangleAlert size={18}/><span>{error}</span>{!isDemo && <button onClick={() => void refresh()}>Retry</button>}<button aria-label="Dismiss error" onClick={() => setError('')}><X size={16}/></button></div>}
      {!isDemo && health && !health.extractorConfigured && <div className="banner warning"><TriangleAlert size={18}/>Grok is not configured on the server. You can set up jobs and upload files; processing needs XAI_API_KEY and XAI_MODEL.</div>}
      <div className="page-heading"><div><div className="eyebrow"><span className="small-line"/>{view === 'guide' ? 'A THOUGHTFUL WORKFLOW' : view === 'criteria' ? 'DEFINE WHAT MATTERS' : view === 'candidates' ? 'PEOPLE BEHIND THE PROFILES' : 'YOUR HIRING, IN FOCUS'}</div><h1>{view === 'guide' ? 'A clearer way to shortlist.' : view === 'criteria' ? 'Set the standard.' : view === 'candidates' ? 'Meet your next great hire.' : <>Good candidates.<br className="mobile-break"/> <span>Clear decisions.</span></>}</h1><p>{view === 'guide' ? 'From job criteria to an evidence-led shortlist.' : view === 'criteria' ? 'Transparent rules make every score easier to understand.' : view === 'candidates' ? 'Explore the experience, skills, and evidence behind every CV.' : 'A little less sorting. A lot more understanding.'}</p></div><div className="heading-actions"><button className="button secondary" onClick={() => setJobDialog(true)}><Plus size={17}/>New job</button>{!isDemo && job && candidates.some(c => c.job_id === job.id && (c.status === 'Uploaded' || c.status === 'Failed')) && <button className="button secondary" disabled={!!busy} onClick={() => void processAll()}><Sparkles size={17}/>Process all</button>}<button className="button primary" disabled={!job || !!busy} onClick={() => setUploadDialog(true)}><Upload size={17}/>Upload CVs</button></div></div>
      {view === 'guide' ? <Guide onNewJob={() => setJobDialog(true)} isDemo={isDemo} onReset={() => { if (confirm('Reset the local demonstration workspace? Your demo changes will be replaced with the original fictional samples.')) {
            setWorkspace(seedDemo());
            setSelectedJob('');
            setNotice('Demo workspace reset.');
        } }}/> : <>
      <div className="job-context"><div className="job-select-icon"><BriefcaseBusiness size={19}/></div><div className="job-select-wrap"><label htmlFor="active-job">CURRENT OPENING</label><div className="job-select-line"><select id="active-job" value={job?.id ?? ''} onChange={e => { setSelectedJob(e.target.value); setFilter('All candidates'); setQuery(''); }} disabled={!workspace.jobs.length}>{workspace.jobs.length ? workspace.jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>) : <option value="">No openings yet</option>}</select><ChevronDown size={15}/></div></div><span className="context-divider"/><span className="job-meta">{job?.department ?? 'Create your first job'}<span>·</span>{job?.location ?? 'Set your criteria'}</span><span className="job-open"><span />{job ? `${job.employment} opening` : 'Ready when you are'}</span><button className="icon-button" aria-label="View current job criteria" disabled={!job} onClick={() => go('criteria')}><ArrowUpRight size={19}/></button></div>
      {view === 'criteria' ? job ? <Criteria job={job} onCreate={() => setJobDialog(true)}/> : <Empty title="Every good shortlist starts with a clear brief." body="Create an opening to define the criteria and scoring weights." action="Create a job" onAction={() => setJobDialog(true)}/> : <>
      <div className="metrics"><Metric title="Candidates received" value={candidates.length} note="CVs in this opening" icon={<Users size={19}/>} tone="neutral"/><Metric title="Ready to shortlist" value={shortlisted.length} note="Meet mandatory requirements" icon={<FileCheck2 size={19}/>} tone="green"/><Metric title="Need your attention" value={flagged.length} note="Review evidence & file issues" icon={<Eye size={19}/>} tone="amber"/><Metric title="Average fit score" value={shortlisted.length ? `${round(shortlisted.reduce((s, c) => s + (c.score?.final ?? 0), 0) / shortlisted.length)}%` : '—'} note="Among eligible candidates" icon={<BarChart3 size={19}/>} tone="purple"/></div>
      <div className={`dashboard-grid ${view === 'candidates' ? 'full-width' : ''}`}><section className="candidate-panel"><div className="panel-heading"><div className="panel-title-line"><h2>Candidate overview</h2><span className="count-pill">{candidates.length}</span></div><div className="panel-actions">{!isDemo && <button className="icon-button" aria-label="Refresh workspace" title="Refresh workspace" disabled={loading || !!busy} onClick={() => void refresh()}><RefreshCw size={14} className={loading ? "spin" : ""}/></button>}<button className="text-button" onClick={exportResults} disabled={!shortlisted.length}><ArrowDownToLine size={15}/>Export shortlist</button></div></div><div className="panel-intro">The right context for a more confident conversation.</div><div className="table-controls"><div className="tabs" role="group" aria-label="Candidate status filter">{filters.slice(0, 4).map(f => <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}{f === 'All candidates' && <span>{candidates.filter(c => c.review_status !== 'Excluded').length}</span>}</button>)}</div><div className="search-row"><div className="search-field"><Search size={16}/><input aria-label="Search candidates" placeholder="Search name, role, or skill…" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14}/></button>}</div><select className="status-select" aria-label="Additional status filter" value={filter === 'Failed' || filter === 'Excluded' ? filter : ''} onChange={e => setFilter(e.target.value as Filter || 'All candidates')}><option value="">More filters</option><option value="Failed">Failed files</option><option value="Excluded">Excluded</option></select></div></div>
      {loading ? <div className="table-empty"><LoaderCircle className="spin" size={25}/><h3>Loading your candidates</h3><p>Bringing the evidence into focus.</p></div> : !job ? <Empty title="Your next hire starts here." body="Create your first job and tell us which skills and experience matter." action="Create a job" onAction={() => setJobDialog(true)}/> : !filtered.length ? <Empty title={candidates.length ? 'No candidates in this view.' : 'A fresh opening. A world of possibility.'} body={candidates.length ? 'Try another filter or search term.' : 'Upload readable PDF or DOCX CVs to start reviewing.'} action={candidates.length ? 'Clear filters' : isDemo ? 'Add sample candidates' : 'Upload CVs'} onAction={() => candidates.length ? (setFilter('All candidates'), setQuery('')) : setUploadDialog(true)}/> : <div className="table-scroll"><table className="candidate-table"><thead><tr><th className="rank-column">#</th><th>Candidate</th><th>Key skills</th><th>Fit score <ArrowDown size={12}/></th><th>Status</th><th><span className="sr-only">Open profile</span></th></tr></thead><tbody>{filtered.map((c, i) => <tr key={c.id} onClick={() => setDetailId(c.id)}><td className="rank-column">{c.rank ? String(c.rank).padStart(2, '0') : '—'}</td><td><button className="candidate-identity" onClick={() => setDetailId(c.id)}><span className={`candidate-avatar avatar-${i % 6}`}>{initials(c.profile?.name ?? c.filename)}</span><span><strong>{c.profile?.name ?? c.filename}</strong><span>{c.profile?.headline || 'Awaiting CV processing'}</span></span></button></td><td><div className="skill-tags">{c.profile?.skills.slice(0, 2).map(s => <span key={s.name}>{s.name}</span>)}{(c.profile?.skills.length ?? 0) > 2 && <span className="more-skills">+{c.profile!.skills.length - 2}</span>}{!c.profile && <span className="muted">Not extracted</span>}</div></td><td><div className={`score-display ${c.score && (c.score.final >= 80) ? 'high' : ''}`}><strong>{c.score ? round(c.score.final) : '—'}{c.score && <small>%</small>}</strong>{c.score && <span className="score-track"><span style={{ width: `${c.score.final}%` }}/></span>}</div></td><td><Status candidate={c}/>{c.review_status === 'Reviewed' && <span className="reviewed-label"><Check size={10}/>Reviewed</span>}</td><td><button className="icon-button row-open" aria-label={`Open ${c.profile?.name ?? c.filename}`} onClick={() => setDetailId(c.id)}><ArrowUpRight size={17}/></button></td></tr>)}</tbody></table></div>}
      <div className="table-footer"><span>{filtered.length} of {candidates.length} candidates{isDemo ? ' · Fictional sample data' : ''}</span><span><ShieldCheck size={13}/>Evidence before decisions</span></div></section>
      {view === 'overview' && <aside className="right-column"><section className="job-snapshot"><div className="section-kicker">THE ROLE AT A GLANCE<BriefcaseBusiness size={16}/></div><h3>{job?.title ?? 'Your next opening'}</h3><p>{job ? `${job.location} · ${job.employment}` : 'Create a job to get started'}</p><div className="snapshot-divider"/><div className="snapshot-label">SCORING PRIORITIES</div><div className="weight-list">{job && Object.entries(job.weights).map(([key, value]) => <div key={key}><div><span className={`weight-dot ${key}`}/><span>{key[0].toUpperCase() + key.slice(1)}</span></div><strong>{value}<span>%</span></strong></div>)}</div><div className="weight-stack">{job && Object.entries(job.weights).map(([k, v]) => <span key={k} className={k} style={{ width: `${v}%` }}/>)}</div><button className="snapshot-link" onClick={() => go('criteria')}>View job criteria<ArrowRight size={15}/></button></section><section className="human-card"><div className="human-card-art"><span /><Leaf size={27}/><span /></div><h3>A score starts<br />a conversation.</h3><p>It doesn’t make the decision. Check the evidence and look beyond the numbers.</p><button onClick={() => go('guide')}>Our approach<ArrowUpRight size={14}/></button></section><div className="private-note"><ShieldCheck size={15}/><p>{isDemo ? 'A safe space to explore. Sample records stay in this browser.' : 'Your candidates. Your workspace. CVs stay private to your account.'}</p></div></aside>}</div>
      <div className="bottom-note"><span className="small-brand"><CheckCheck size={17}/>shortlist.</span><p>Behind every CV is a person. Review with care.</p><span>HUMAN DECISIONS, ALWAYS.</span></div>
      </>}
      </>}
    </main></div>
    {notice && <div className="toast" role="status"><CheckCircle2 size={18}/><span>{notice}</span><button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={15}/></button></div>}
    {jobDialog && <JobDialog onClose={() => setJobDialog(false)} onSubmit={createJob} busy={busy === 'job'}/>}
    {uploadDialog && <UploadDialog demo={isDemo} busy={busy === 'upload'} onClose={() => { if (busy !== 'upload')
        setUploadDialog(false); }} onSamples={addSamples} onUpload={uploadFiles} hasSamples={candidates.some(c => c.id.startsWith('demo-'))}/>}
    {detail && <CandidateDialog candidate={detail} job={workspace.jobs.find(j => j.id === detail.job_id)!} onClose={() => { if (busy !== detail.id)
        setDetailId(null); }} busy={busy === detail.id} onUpdate={patch => updateCandidate(detail, patch)} onRetry={() => void processCandidate(detail)} onFile={async () => { try {
        const { url } = await api<{
            url: string;
        }>(`/candidates/${detail.id}/file`, token);
        if (isCurrent())
            window.open(url, '_blank', 'noopener,noreferrer');
    }
    catch (e) {
        if (isCurrent())
            setError(errorMessage(e));
    } }} demo={isDemo}/>}
  </div>;
}
function Metric({ title, value, note, icon, tone }: {
    title: string;
    value: ReactNode;
    note: string;
    icon: ReactNode;
    tone: string;
}) { return <section className={`metric metric-${tone}`}><div className="metric-top"><span>{title}</span><span className="metric-icon">{icon}</span></div><strong>{value}</strong><p>{note}</p></section>; }
function Status({ candidate: c }: {
    candidate: Candidate;
}) { const status = c.review_status === 'Excluded' ? 'Excluded' : c.status === 'Scored' ? c.eligibility : c.status; return <span className={`status status-${status.toLowerCase().replaceAll(' ', '-')}`}><span />{status === 'Eligible' ? 'Shortlist ready' : status}</span>; }
function Empty({ title, body, action, onAction }: {
    title: string;
    body: string;
    action: string;
    onAction: () => void;
}) { return <div className="table-empty"><span className="empty-icon"><FolderOpen size={27}/></span><h3>{title}</h3><p>{body}</p><button className="button secondary" onClick={onAction}>{action}<ArrowRight size={15}/></button></div>; }
function Criteria({ job, onCreate }: {
    job: Job;
    onCreate: () => void;
}) { return <div className="criteria-grid"><section className="content-card"><div className="panel-title-line"><h2>{job.title}</h2><span className="count-pill">{job.employment}</span></div><p className="description">{job.description}</p><div className="criteria-section"><h3>Required skills</h3><div className="skill-tags large">{job.requiredSkills.length ? job.requiredSkills.map(s => <span key={s}>{s}{job.mandatory.some(m => m.type === 'skill' && m.value === s) && <ShieldCheck size={13}/>}</span>) : <p>No required skills set.</p>}</div></div><div className="criteria-section"><h3>Preferred skills</h3><div className="skill-tags large">{job.preferredSkills.map(s => <span key={s}>{s}</span>)}</div><p>Preferred matches break equal-score ties; they do not increase the skills score.</p></div><div className="criteria-details"><div><span>Minimum relevant experience</span><strong>{job.minYears} years</strong></div><div><span>Education</span><strong>{job.educationRequirement || 'No education requirement set'}</strong></div><div><span>Project technologies</span><strong>{job.technologies.join(', ') || 'None set'}</strong></div></div><div className="criteria-section"><h3>Project requirements</h3><ul>{job.requiredTasks.map(t => <li key={t}>{t}</li>)}</ul><p>Preferred tasks: {job.preferredTasks.join('; ') || 'None set'}</p></div><div className="criteria-lock"><ShieldCheck size={17}/><p>Criteria are fixed for this opening so saved results stay consistent. Create a new job to screen against different criteria.</p></div><button className="button secondary" onClick={onCreate}><Plus size={16}/>Create another job</button></section><aside><section className="content-card"><h2>How scores are built</h2><p className="description">Each category scores from 0 to 100. The weighted sum produces the final fit score.</p><div className="weight-list">{Object.entries(job.weights).map(([k, v]) => <div key={k}><span className="capitalize">{k}</span><strong>{v}%</strong></div>)}</div><div className="criteria-section"><h3>Mandatory requirements</h3>{job.mandatory.length ? <ul className="mandatory-list">{job.mandatory.map(m => <li key={m.id}><ShieldCheck size={16}/>{m.type === 'experience' ? `${m.value} years relevant experience` : String(m.value)}</li>)}</ul> : <p>No mandatory requirements set.</p>}<p>Missing evidence needs review. Confirmed unmet requirements stay outside the shortlist.</p></div></section><div className="mini-callout"><Leaf size={23}/><p>A fit score describes these rules. It does not predict job performance.</p></div></aside></div>; }
function Guide({ onNewJob, isDemo: demo, onReset }: {
    onNewJob: () => void;
    isDemo: boolean;
    onReset: () => void;
}) { return <div className="guide-grid"><section className="content-card"><span className="eyebrow">FROM BRIEF TO BETTER CONTEXT</span><h2 className="guide-title">Four steps. One considered decision.</h2><div className="guide-steps">{[{ title: 'Define the role', text: 'Set required and preferred skills, experience, project tasks, and education. Choose four whole-number weights totaling exactly 100%.' }, { title: 'Bring in the evidence', text: 'Upload PDF or DOCX CVs with selectable text. Each file keeps its own processing status; unreadable or failed files need attention.' }, { title: 'Understand the match', text: 'Inspect component scores, source quotes, and mandatory requirements. Unknown details are flagged for review, rather than guessed.' }, { title: 'Make the human decision', text: 'Correct inaccurate extraction, mark your review, and exclude unsuitable records. Export only eligible candidates from the shortlist.' }].map((s, i) => <div className="guide-step" key={s.title}><span>{String(i + 1).padStart(2, '0')}</span><div><h3>{s.title}</h3><p>{s.text}</p></div></div>)}</div><button className="button primary" onClick={onNewJob}>Create a job<ArrowRight size={16}/></button></section><aside><section className="content-card"><ShieldCheck size={28} className="green"/><h2>Your review matters.</h2><p>AI organizes CV details; deterministic rules calculate scores. Neither replaces your judgment.</p><ul className="guide-limits"><li>Image-only and scanned CVs are unsupported.</li><li>Extraction can be incomplete or incorrect.</li><li>Scores do not guarantee performance or fairness.</li><li>Equal scores use tie-breaks only to keep display order stable.</li><li>CV text is sent to the configured Grok service for extraction in live mode.</li></ul></section>{demo && <section className="content-card demo-guide"><span className="mode-pill demo"><span />DEMO MODE</span><h3>Explore without connecting.</h3><p>All candidate records are fictional. Demo changes live only in this browser. File processing requires Supabase and server-side Grok credentials.</p><p>Follow the included setup guide to connect the live backend.</p><button className="button secondary" onClick={onReset}><RefreshCw size={15}/>Reset sample workspace</button></section>}</aside></div>; }
function JobDialog({ onClose, onSubmit, busy }: {
    onClose: () => void;
    onSubmit: (input: JobInput) => Promise<void>;
    busy: boolean;
}) {
    const [error, setError] = useState(''), [required, setRequired] = useState('React, TypeScript, CSS'), [mandatorySkills, setMandatorySkills] = useState<string[]>(['React']), [weights, setWeights] = useState<Weights>({ skills: 40, experience: 25, projects: 25, education: 10 });
    const total = Object.values(weights).reduce((s, n) => s + n, 0);
    const split = (value: FormDataEntryValue | null) => String(value ?? '').split(',').map(s => s.trim()).filter(Boolean);
    const skills = required.split(',').map(s => s.trim()).filter(Boolean);
    const submit = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setError(''); const f = new FormData(e.currentTarget); const minYears = Number(f.get('minYears')), educationRequirement = String(f.get('educationRequirement') ?? '').trim(); const input = { title: f.get('title'), department: f.get('department'), location: f.get('location'), employment: f.get('employment'), description: f.get('description'), requiredSkills: skills, preferredSkills: split(f.get('preferredSkills')), minYears, educationRequirement, technologies: split(f.get('technologies')), requiredTasks: split(f.get('requiredTasks')), preferredTasks: split(f.get('preferredTasks')), weights, mandatory: [...skills.filter(s => mandatorySkills.includes(s)).map((value, i) => ({ id: `skill-${i}`, type: 'skill' as const, value })), ...(f.get('mandatoryExperience') ? [{ id: 'experience', type: 'experience' as const, value: minYears }] : []), ...(f.get('mandatoryEducation') ? [{ id: 'education', type: 'education' as const, value: educationRequirement }] : [])] }; const parsed = jobInputSchema.safeParse(input); if (!parsed.success) {
        setError(parsed.error.issues.map(i => `${i.path.join('.') || 'Job'}: ${i.message}`).join(' · '));
        return;
    } try {
        await onSubmit(parsed.data);
    }
    catch (e) {
        setError(errorMessage(e));
    } };
    return <Dialog title="Create a new opening" subtitle="A clear brief gives every candidate a fairer comparison." onClose={() => { if (!busy)
        onClose(); }} wide><form onSubmit={submit} className="job-form"><div className="form-grid"><label className="span-2">Job title<input name="title" required minLength={3} maxLength={120} placeholder="e.g. Senior Frontend Developer"/></label><label>Department<input name="department" maxLength={80} placeholder="Engineering" defaultValue="Engineering"/></label><label>Location<input name="location" maxLength={120} placeholder="Remote" defaultValue="Remote"/></label><label>Employment<select name="employment"><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option></select></label><label>Minimum relevant years<input name="minYears" required type="number" step="0.25" min={0} max={60} defaultValue={3}/></label><label className="span-2">Role description<textarea required name="description" minLength={20} maxLength={12000} rows={3} placeholder="Describe the work, responsibilities, and relevant experience…"/></label></div><div className="form-section-label"><span>01</span>Skills & requirements</div><label>Required skills <small>Separate with commas</small><input value={required} onChange={e => setRequired(e.target.value)} maxLength={3000}/></label><div className="mandatory-checks"><span>Mark mandatory skills</span><div>{skills.map((s, i) => <label key={`${s}-${i}`}><input type="checkbox" checked={mandatorySkills.includes(s)} onChange={e => setMandatorySkills(old => e.target.checked ? [...old, s] : old.filter(v => v !== s))}/>{s}</label>)}</div></div><label>Preferred skills <small>Used only for tie-breaks</small><input name="preferredSkills" placeholder="Next.js, Figma, Testing" maxLength={3000}/></label><label>Education requirement<input name="educationRequirement" maxLength={200} placeholder="Bachelor degree in Computer Science or related field"/></label><div className="checkbox-row"><label><input type="checkbox" name="mandatoryExperience"/>Minimum experience is mandatory</label><label><input type="checkbox" name="mandatoryEducation"/>Education is mandatory</label></div><div className="form-section-label"><span>02</span>Project evidence</div><label>Job technologies <small>Separate with commas</small><input name="technologies" placeholder="React, TypeScript, CSS" maxLength={3000}/></label><label>Required project tasks <small>Separate with commas</small><input name="requiredTasks" placeholder="Build accessible interfaces, Integrate APIs" maxLength={3000}/></label><label>Preferred project tasks <small>Separate with commas</small><input name="preferredTasks" placeholder="Maintain a design system" maxLength={3000}/></label><div className="form-section-label"><span>03</span>Scoring weights <span className={`weight-total ${total === 100 ? 'valid' : 'invalid'}`}>{total} / 100%</span></div><div className="weight-inputs">{Object.entries(weights).map(([k, v]) => <label key={k} className="capitalize">{k}<div><input aria-label={`${k} weight`} type="number" min={0} max={100} step={1} required value={v} onChange={e => setWeights(old => ({ ...old, [k]: Number(e.target.value) }))}/><span>%</span></div></label>)}</div><p className="form-hint">Every weight must be a whole number. Total exactly 100% to create this job.</p>{error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancel</button><button className="button primary" disabled={busy || total !== 100}>{busy ? <LoaderCircle size={16} className="spin"/> : <Plus size={16}/>}Create opening</button></div></form></Dialog>;
}
function UploadDialog({ demo, busy, onClose, onSamples, onUpload, hasSamples }: {
    demo: boolean;
    busy: boolean;
    onClose: () => void;
    onSamples: () => void;
    onUpload: (files: File[]) => Promise<void>;
    hasSamples: boolean;
}) {
    const [files, setFiles] = useState<File[]>([]), [error, setError] = useState(''), [dragging, setDragging] = useState(false);
    const choose = (next: File[]) => { if (next.length > 10) {
        setError('Choose at most 10 CVs per batch.');
        return;
    } const invalid = next.find(f => !/\.(pdf|docx)$/i.test(f.name) || f.size > 4 * 1024 * 1024 || f.size === 0); if (invalid) {
        setError(`${invalid.name}: choose a non-empty PDF or DOCX up to 4 MB.`);
        return;
    } setError(''); setFiles(next); };
    return <Dialog title={demo ? 'Explore with sample CVs' : 'Bring your candidates into focus'} subtitle={demo ? 'The demo uses fictional profiles stored in this browser.' : 'Upload text-readable PDF or DOCX files. Up to 4 MB per file.'} onClose={onClose}>{demo ? <><div className="demo-upload-art"><FileText size={38}/><span><Sparkles size={20}/></span></div><h3 className="center">Eight profiles. A clear picture.</h3><p className="center muted">Explore scores, source evidence, and review flags using the sample set. {hasSamples ? 'Adding again replaces these sample records.' : ''}</p><div className="info-box"><ShieldCheck size={18}/><p>Real file uploads and AI processing require the connected Supabase backend and Grok credentials. Follow the project setup guide to enable them.</p></div><div className="modal-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" onClick={onSamples}><Plus size={16}/>{hasSamples ? 'Reload sample candidates' : 'Add sample candidates'}</button></div></> : <><label className={`dropzone ${dragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); if (!busy)
        choose(Array.from(e.dataTransfer.files)); }}><input disabled={busy} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple onChange={e => choose(Array.from(e.target.files ?? []))}/><Upload size={31}/><strong>Drop your CVs here</strong><span>or click to browse files</span><small>PDF & DOCX · 4 MB each · up to 10 per batch</small></label>{files.length > 0 && <div className="file-list">{files.map((f, i) => <div key={`${f.name}-${i}`}><FileText size={17}/><span>{f.name}</span><small>{Math.ceil(f.size / 1024)} KB</small></div>)}</div>}<div className="info-box"><ShieldCheck size={18}/><p>By processing, confirm you are authorized to share these CVs with your configured Grok service. Scanned files require OCR and are not supported.</p></div>{error && <p className="form-error" role="alert">{error}</p>}{busy && <p className="processing-message" role="status"><LoaderCircle className="spin" size={17}/>Uploading and processing your CVs. Keep this dialog open.</p>}<div className="modal-actions"><button className="button secondary" disabled={busy} onClick={onClose}>Cancel</button><button className="button primary" disabled={busy || !files.length} onClick={() => void onUpload(files)}>{busy ? <LoaderCircle className="spin" size={16}/> : <Upload size={16}/>}Upload & process{files.length ? ` ${files.length} CV${files.length > 1 ? 's' : ''}` : ''}</button></div></>}</Dialog>;
}
function CandidateDialog({ candidate: c, job, onClose, busy, onUpdate, onRetry, onFile, demo }: {
    candidate: Candidate;
    job: Job;
    onClose: () => void;
    busy: boolean;
    onUpdate: (patch: {
        profile?: Profile;
        review_status?: Candidate['review_status'];
    }) => Promise<void>;
    onRetry: () => void;
    onFile: () => Promise<void>;
    demo: boolean;
}) {
    const [tab, setTab] = useState<'overview' | 'evidence' | 'source' | 'edit'>('overview'), [edit, setEdit] = useState(JSON.stringify(c.profile, null, 2)), [localError, setLocalError] = useState('');
    const save = async () => { setLocalError(''); try {
        const profile = profileSchema.parse(JSON.parse(edit));
        if (c.source_text) {
            const quotes = [...profile.skills.map(s => s.evidence), ...profile.experience.map(e => e.evidence), profile.education.evidence, ...profile.projects.flatMap(p => [p.technologyEvidence, p.requiredTaskEvidence, p.preferredTaskEvidence, p.roleEvidence, p.detailEvidence])];
            const normalizedSource = c.source_text.replace(/\s+/g, ' ').trim();
            if (quotes.some(q => q && !normalizedSource.includes(q.replace(/\s+/g, ' ').trim())))
                throw new Error('Every evidence quote must occur in the original extracted text. Whitespace differences are allowed.');
        }
        await onUpdate({ profile });
        setTab('overview');
    }
    catch (e) {
        setLocalError(errorMessage(e));
    } };
    const mutate = async (review_status: Candidate['review_status']) => { setLocalError(''); try {
        await onUpdate({ review_status });
    }
    catch (e) {
        setLocalError(errorMessage(e));
    } };
    return <Dialog title="Candidate profile" subtitle={`${job.title} · ${demo ? 'Fictional sample CV' : c.filename}`} onClose={() => { if (!busy)
        onClose(); }} wide><div className="profile-header"><span className="candidate-avatar avatar-0 large-avatar">{initials(c.profile?.name ?? c.filename)}</span><div><h3>{c.profile?.name ?? c.filename}</h3><p>{c.profile?.headline || 'Profile not yet extracted'}</p><Status candidate={c}/></div><div className="profile-score"><strong>{c.score ? round(c.score.final) : '—'}<small>{c.score ? '%' : ''}</small></strong><span>Overall fit</span></div></div><div className="profile-tabs" role="group" aria-label="Candidate profile view">{(['overview', 'evidence', 'source'] as const).map(t => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t === 'overview' ? 'Score breakdown' : t === 'evidence' ? 'Evidence' : 'Original text'}</button>)}{c.profile && <button className={tab === 'edit' ? 'active' : ''} onClick={() => { setEdit(JSON.stringify(c.profile, null, 2)); setTab('edit'); }}><Pencil size={13}/>Correct profile</button>}</div>{c.error && <div className="banner error"><TriangleAlert size={17}/><span>{c.error}</span></div>}{localError && <p className="form-error" role="alert">{localError}</p>}
  {tab === 'overview' && <div className="profile-body">{c.score ? <><div className="component-grid">{Object.entries(c.score.components).map(([k, v]) => <div key={k}><span className="capitalize">{k}<small>{job.weights[k as keyof Weights]}% weight</small></span><strong>{round(v)}<small>/100</small></strong><div className="component-bar"><span style={{ width: `${v}%` }}/></div></div>)}</div><div className="detail-section"><h3>Mandatory requirements</h3>{c.score.mandatory.length ? c.score.mandatory.map(m => <div className="requirement-row" key={m.id}>{m.status === 'met' ? <CheckCircle2 size={18} className="green"/> : <TriangleAlert size={18} className="amber"/>}<div><strong>{m.label}</strong><p>{m.reason}</p></div><span className={`requirement-state ${m.status}`}>{m.status === 'met' ? 'Met' : m.status === 'not_met' ? 'Not met' : 'Review'}</span></div>) : <p>No mandatory requirements for this job.</p>}</div><div className="detail-section"><h3>Why this score</h3><ul className="explanation-list">{c.score.explanation.map((e, i) => <li key={i}>{e}</li>)}</ul><p className="small muted">Relevant experience: {round(c.score.relevantYears)} years · Preferred skill matches: {c.score.preferredMatches}</p></div>{c.score.projectScores.length > 0 && <div className="detail-section"><h3>Project scoring</h3>{c.score.projectScores.map((p, i) => <div className="project-score" key={i}><div><strong>{p.name}</strong><span>{round(p.score)} / 100</span></div><p>Technology {round(p.technology)} · Requirement {round(p.requirements)} · Evidence {round(p.evidence)}</p></div>)}</div>}<p className="small muted">{c.rank ? `Display rank ${c.rank}. ` : "Outside the ranked shortlist. "}Equal scores use preferred-skill matches, then project score, then experience score, then record ID. A tie-break only sets display order.</p><p className="rule-version">Rule {c.score.ruleVersion} · Technology aliases {c.score.aliasesVersion} · As of {c.score.asOf}</p></> : <div className="table-empty"><FileText size={30}/><h3>{c.status === 'Failed' ? 'This file needs another look.' : 'The evidence is on its way.'}</h3><p>{c.status === 'Uploaded' ? 'The CV is saved. Process it to extract the profile.' : c.status === 'Failed' ? 'Check the error above, then retry the saved file.' : 'Wait for processing to finish, or refresh the workspace.'}</p></div>}{c.profile?.warnings.length ? <div className="warning-box"><TriangleAlert size={17}/><div><strong>Extraction notes</strong><ul>{c.profile.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></div></div> : null}</div>}
  {tab === 'evidence' && <div className="profile-body evidence-list">{!c.profile ? <p>No profile evidence is available yet.</p> : <><h3>Skills found in the CV</h3>{c.profile.skills.map((s, i) => <div className="evidence-item" key={i}><strong>{s.name}</strong><blockquote>{s.evidence || 'No supporting quote found.'}</blockquote></div>)}<h3>Experience</h3>{c.profile.experience.map((e, i) => <div className="evidence-item" key={i}><strong>{e.company} · {e.start} — {e.end ?? 'Present'}{!e.relevant ? ' · Not relevant' : ''}</strong><blockquote>{e.evidence || 'No supporting quote found.'}</blockquote></div>)}<h3>Education</h3><div className="evidence-item"><strong>{c.profile.education.qualification || 'Not stated'}</strong><blockquote>{c.profile.education.evidence || 'No education evidence found.'}</blockquote></div><h3>Projects</h3>{c.profile.projects.map((p, i) => <div className="evidence-item" key={i}><strong>{p.name}</strong><p>{p.description}</p>{[p.technologyEvidence, p.requiredTaskEvidence, p.preferredTaskEvidence, p.roleEvidence, p.detailEvidence].filter(Boolean).map((q, n) => <blockquote key={n}>{q}</blockquote>)}</div>)}</>}</div>}
  {tab === 'source' && <div className="profile-body"><div className="source-heading"><p className="small muted">{demo ? 'Sample source text for this fictional candidate.' : 'Extracted file text. Formatting may differ from the original document.'}</p>{!demo && <button className="text-button" onClick={() => void onFile()}><ExternalLink size={14}/>Open original CV</button>}</div><pre className="source-text">{c.source_text ?? 'Source text is available after successful text extraction.'}</pre></div>}
  {tab === 'edit' && <div className="profile-body"><div className="info-box"><Pencil size={17}/><p>Correct the structured extraction below. Evidence must be copied exactly from the original text. Saving recalculates the deterministic scores; it does not automatically mark the candidate reviewed.</p></div><label className="profile-editor-label">Structured profile JSON<textarea className="json-editor" spellCheck={false} value={edit} onChange={e => setEdit(e.target.value)} rows={18}/></label><button className="button primary" disabled={busy} onClick={() => void save()}>{busy ? <LoaderCircle className="spin" size={16}/> : <Check size={16}/>}Save correction</button></div>}
  <div className="profile-footer"><div>{!demo && c.status !== 'Scored' && <button className="button secondary" onClick={onRetry} disabled={busy}>{busy ? <LoaderCircle className="spin" size={15}/> : <RefreshCw size={15}/>}Retry processing</button>}<button className="text-button exclude-button" disabled={busy} onClick={() => void mutate(c.review_status === 'Excluded' ? 'Unreviewed' : 'Excluded')}><Ban size={15}/>{c.review_status === 'Excluded' ? 'Restore to review' : 'Exclude candidate'}</button></div><button className={`button ${c.review_status === 'Reviewed' ? 'secondary' : 'primary'}`} disabled={busy || c.status !== 'Scored' || c.review_status === 'Excluded'} onClick={() => void mutate(c.review_status === 'Reviewed' ? 'Unreviewed' : 'Reviewed')}>{busy ? <LoaderCircle className="spin" size={16}/> : <CheckCheck size={16}/>} {c.review_status === 'Reviewed' ? 'Mark unreviewed' : 'Mark reviewed'}</button></div><p className="profile-disclaimer">Review status records your inspection. Mandatory requirements still determine shortlist eligibility.</p></Dialog>;
}
