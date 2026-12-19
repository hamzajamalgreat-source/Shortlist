import type { Candidate, JobInput, Profile, Score } from '../types/schema';
import { jobInputSchema, profileSchema } from '../types/schema';

export const RULE_VERSION = '1.0.0';
export const ALIASES_VERSION = '1.0.0';
/** Saved, deliberately narrow equivalents. No substring or fuzzy matching. */
export const TECHNOLOGY_ALIASES: Record<string,string> = {
  'react.js':'react','reactjs':'react','react js':'react','node.js':'node','nodejs':'node','node js':'node',
  'javascript':'javascript','js':'javascript','typescript':'typescript','ts':'typescript',
  'postgres':'postgresql','postgresql':'postgresql','next.js':'next','nextjs':'next','vue.js':'vue','vuejs':'vue',
  'express.js':'express','expressjs':'express','amazon web services':'aws','c sharp':'c#','dotnet':'.net',
};
export const normalizeSkill = (s:string) => { const key=s.trim().toLowerCase().replace(/\s+/g,' '); return TECHNOLOGY_ALIASES[key]??key; };
const unique = (list:string[]) => [...new Map(list.map(x=>[normalizeSkill(x),x])).values()];
const round = (v:number) => Math.round((v+Number.EPSILON)*100)/100;
const monthIndex = (v:string) => Number(v.slice(0,4))*12+Number(v.slice(5,7))-1;
export function relevantYears(profile:Profile, asOf:string):number {
  const cap=monthIndex(asOf);
  const intervals=profile.experience.filter(x=>x.relevant && x.evidence.trim()).map(x=>{
    const start=monthIndex(x.start), end=x.end?monthIndex(x.end):cap;
    if(end<start) throw new Error('Experience end month cannot precede start month');
    return [start,Math.min(end,cap)] as [number,number];
  }).filter(([start,end])=>start<=end && start<=cap).sort((a,b)=>a[0]-b[0]);
  let months=0, lastEnd=-Infinity;
  for(const [start,end] of intervals){ months+=Math.max(0,end-Math.max(start,lastEnd)+0); lastEnd=Math.max(lastEnd,end); }
  // Intervals use elapsed months [start, end); an ongoing role ends at the frozen analysis month.
  return months/12;
}
export function scoreCandidate(input:JobInput, rawProfile:Profile, asOf=new Date().toISOString().slice(0,7)):Score {
  const job=jobInputSchema.parse(input), profile=profileSchema.parse(rawProfile);
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(asOf)) throw new Error('Scoring date must use YYYY-MM');
  const skills=new Set(profile.skills.filter(s=>s.evidence.trim()).map(s=>normalizeSkill(s.name)));
  const required=unique(job.requiredSkills), preferred=unique(job.preferredSkills), technologies=unique(job.technologies);
  const matchedSkills=required.filter(s=>skills.has(normalizeSkill(s)));
  const missingSkills=required.filter(s=>!skills.has(normalizeSkill(s)));
  const years=relevantYears(profile,asOf);
  const projects=profile.projects.map(p=>{
    const techs=new Set(p.technologyEvidence.trim()?p.technologies.map(normalizeSkill):[]);
    const technology=technologies.length?technologies.filter(t=>techs.has(normalizeSkill(t))).length/technologies.length*100:0;
    const requirements=job.requiredTasks.length && p.requiredTaskEvidence.trim()?100:job.preferredTasks.length && p.preferredTaskEvidence.trim()?50:0;
    const evidence=(p.roleEvidence.trim()?50:0)+(p.detailEvidence.trim()?50:0);
    return {name:p.name,technology:round(technology),requirements,evidence,score:round(technology*.5+requirements*.3+evidence*.2)};
  }).filter((p,i)=> Boolean(profile.projects[i].description.trim() || profile.projects[i].technologyEvidence.trim() || profile.projects[i].requiredTaskEvidence.trim() || profile.projects[i].preferredTaskEvidence.trim() || profile.projects[i].roleEvidence.trim() || profile.projects[i].detailEvidence.trim()));
  const education= !job.educationRequirement?100: profile.education.evidence.trim()?({meets:100,related:70,not_stated:50,below:0}[profile.education.relation]):50;
  const components={skills:required.length?round(matchedSkills.length/required.length*100):100,experience:job.minYears>0?round(Math.min(years/job.minYears*100,100)):100,projects:projects.length?round(projects.reduce((a,p)=>a+p.score,0)/projects.length):0,education};
  const mandatory:Score['mandatory']=job.mandatory.map(m=>{
    if(m.type==='skill') return {id:m.id,label:m.value,status:skills.has(normalizeSkill(m.value))?'met':'unknown',reason:skills.has(normalizeSkill(m.value))?'Skill found with CV evidence.':'No supported match found. Absence does not establish failure; review the CV.'};
    if(m.type==='experience'){
      const hasEvidence=profile.experience.some(x=>x.relevant&&x.evidence.trim());
      const incomplete=profile.warnings.length>0 && years<m.value;
      return {id:m.id,label:`${m.value}+ years relevant experience`,status:m.value===0?'met':!hasEvidence||incomplete?'unknown':years>=m.value?'met':'not_met',reason:!hasEvidence&&m.value>0?'No dated relevant experience evidence.':incomplete?'Extraction warnings may indicate incomplete experience. Recruiter review is required.':`${round(years)} years from non-overlapping, dated CV intervals as of ${asOf}.`};
    }
    return {id:m.id,label:m.value,status:!profile.education.evidence.trim() || profile.education.relation==='not_stated'?'unknown':profile.education.relation==='meets'?'met':'not_met',reason:profile.education.evidence.trim()?`Extracted qualification relation: ${profile.education.relation}. Recruiter must verify.`:'No supporting education evidence.'};
  });
  const eligibility=mandatory.some(m=>m.status==='not_met')?'Not Eligible':mandatory.some(m=>m.status==='unknown')?'Needs Review':'Eligible';
  const final=round((Object.keys(components) as (keyof typeof components)[]).reduce((sum,key)=>sum+components[key]*job.weights[key],0)/100);
  return {ruleVersion:RULE_VERSION,aliasesVersion:ALIASES_VERSION,asOf,components,final,preferredMatches:preferred.filter(s=>skills.has(normalizeSkill(s))).length,matchedSkills,missingSkills,relevantYears:round(years),eligibility,mandatory,projectScores:projects,explanation:[
    required.length?`${matchedSkills.length}/${required.length} required skills evidenced.`:'No required skills set. Skills score is 100.',
    job.minYears?`${round(years)} relevant years / ${job.minYears} required. Overlapping periods counted once.`:'No minimum set. Experience score is 100.',
    job.educationRequirement?`Education: ${profile.education.relation}. Verify the extracted qualification.`:'No education requirement set. Education score is 100.',
    projects.length?`Average of ${projects.length} usable projects: technology 50%, task relevance 30%, evidence 20%.`:'No usable project evidence. Projects score is 0.',
    ...(technologies.length?[]:['No technology list set. Project technology subscore is 0.']),
    `Weights: skills ${job.weights.skills}%, experience ${job.weights.experience}%, projects ${job.weights.projects}%, education ${job.weights.education}%.`,
    'Scores support human review. They do not predict job performance or make a hiring decision.'
  ]};
}
/** Assign display ranks only to scored eligible, non-excluded candidates. Tie breaks are display order only. */
export function rankCandidates(candidates:Candidate[]):Candidate[]{
  const eligible=candidates.filter(c=>c.status==='Scored'&&c.score?.eligibility==='Eligible'&&c.review_status!=='Excluded');
  eligible.sort((a,b)=>b.score!.final-a.score!.final || b.score!.preferredMatches-a.score!.preferredMatches || b.score!.components.projects-a.score!.components.projects || b.score!.components.experience-a.score!.components.experience || (a.id<b.id?-1:a.id>b.id?1:0));
  const counts=new Map<string,number>();
  const ranks=new Map(eligible.map(c=>{const rank=(counts.get(c.job_id)??0)+1;counts.set(c.job_id,rank);return [c.id,rank] as const;}));
  return candidates.map(c=>({...c,rank:ranks.get(c.id)??null})).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||(a.id<b.id?-1:a.id>b.id?1:0));
}
