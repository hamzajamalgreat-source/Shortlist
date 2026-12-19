import { z } from 'zod';

const text = z.string().trim().max(2000);
const labels = z.array(z.string().trim().min(1).max(120)).max(50);
export const weightsSchema = z.object({ skills: z.number().int().min(0).max(100), experience: z.number().int().min(0).max(100), projects: z.number().int().min(0).max(100), education: z.number().int().min(0).max(100) }).refine(w => Object.values(w).reduce((a,b)=>a+b,0)===100, 'Weights must total exactly 100%');
export const mandatorySchema = z.discriminatedUnion('type', [
  z.object({ id:z.string().min(1).max(80), type:z.literal('skill'), value:z.string().trim().min(1).max(120) }),
  z.object({ id:z.string().min(1).max(80), type:z.literal('experience'), value:z.number().min(0).max(60) }),
  z.object({ id:z.string().min(1).max(80), type:z.literal('education'), value:z.string().trim().min(1).max(200) }),
]);
export const jobInputSchema = z.object({
  title:z.string().trim().min(3).max(120), department:z.string().trim().max(80), location:z.string().trim().max(120), employment:z.enum(['Full-time','Part-time','Contract','Internship']), description:z.string().trim().min(20).max(12000),
  requiredSkills:labels, preferredSkills:labels, minYears:z.number().min(0).max(60), educationRequirement:z.string().trim().max(200), technologies:labels, requiredTasks:labels, preferredTasks:labels, weights:weightsSchema, mandatory:z.array(mandatorySchema).max(30),
}).superRefine((j,ctx)=>{ if(new Set(j.mandatory.map(m=>m.id)).size!==j.mandatory.length) ctx.addIssue({code:'custom',message:'Mandatory requirement IDs must be unique'}); if(j.mandatory.some(m=>m.type==='education'&&m.value!==j.educationRequirement)) ctx.addIssue({code:'custom',message:'Mandatory education must match the job education requirement'}); });
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const profileSchema = z.object({
  schemaVersion:z.literal('1.0'), name:z.string().trim().min(1).max(160), headline:text,
  skills:z.array(z.object({name:z.string().trim().min(1).max(120),evidence:text})).max(100),
  experience:z.array(z.object({company:z.string().max(160),start:month,end:month.nullable(),relevant:z.boolean(),evidence:text})).max(40),
  education:z.object({relation:z.enum(['meets','related','not_stated','below']),qualification:text,evidence:text}),
  projects:z.array(z.object({name:z.string().max(160),technologies:labels,technologyEvidence:text,requiredTaskEvidence:text,preferredTaskEvidence:text,roleEvidence:text,detailEvidence:text,description:text})).max(30),
  warnings:z.array(text).max(30),
});
export type Weights = z.infer<typeof weightsSchema>;
export type JobInput = z.infer<typeof jobInputSchema>;
export type Job = JobInput & {id:string;owner_id:string;created_at:string};
export type Profile = z.infer<typeof profileSchema>;
export type Eligibility = 'Eligible'|'Needs Review'|'Not Eligible';
export type ProcessingStatus = 'Uploaded'|'Extracting'|'Checking'|'Scored'|'Failed';
export interface Score {
  ruleVersion:string; aliasesVersion:string; asOf:string; components:Weights; final:number; preferredMatches:number; matchedSkills:string[]; missingSkills:string[]; relevantYears:number;
  eligibility:Eligibility; mandatory:{id:string;label:string;status:'met'|'not_met'|'unknown';reason:string}[];
  explanation:string[]; projectScores:{name:string;technology:number;requirements:number;evidence:number;score:number}[];
}
export interface Candidate { id:string;job_id:string;owner_id:string;filename:string;storage_path:string;status:ProcessingStatus;eligibility:Eligibility;profile:Profile|null;score:Score|null;source_text:string|null;error:string|null;review_status:'Unreviewed'|'Reviewed'|'Excluded';created_at:string;updated_at:string;rank?:number|null; }
export interface WorkspaceData {jobs:Job[];candidates:Candidate[];}
