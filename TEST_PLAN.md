# End-to-End Test Plan for Shortlist

## Objective
Test the complete flow: signup → create job → upload 5 CVs → process → verify scoring

## Test Job Specification
**Position**: Senior React Developer
- **Location**: San Francisco, CA
- **Employment**: Full-time
- **Required Skills**: React, TypeScript, Node.js, PostgreSQL
- **Preferred Skills**: Docker, AWS, GraphQL
- **Minimum Experience**: 3 years
- **Education**: Bachelor's degree in Computer Science or related field
- **Technologies**: React, TypeScript, Node.js
- **Weights**: Skills (35%), Experience (30%), Projects (25%), Education (10%)

## Test CVs to Add

### CV 1: Perfect Match
**Profile**: Senior React Engineer with 5 years experience
- **Skills**: React (expert), TypeScript (advanced), Node.js (advanced), PostgreSQL (intermediate)
- **Experience**: 5 years relevant in React development, 2 years at senior level
- **Education**: BS Computer Science
- **Projects**: Multiple React apps with TypeScript and Node.js backend
- **Expected Score**: 80-95%

### CV 2: Good Match  
**Profile**: Full-stack Developer with 4 years experience
- **Skills**: React (advanced), TypeScript (intermediate), Node.js (advanced), PostgreSQL (advanced)
- **Experience**: 4 years relevant experience
- **Education**: BS Information Technology
- **Projects**: React frontend, Node.js backend projects
- **Expected Score**: 70-80%

### CV 3: Partial Match
**Profile**: Junior React Developer with 1.5 years experience
- **Skills**: React (intermediate), JavaScript (advanced), HTML/CSS (advanced)
- **Experience**: 1.5 years in React (below requirement)
- **Education**: Bootcamp graduate
- **Projects**: React projects, some APIs
- **Expected Score**: 40-55% (Below requirement: experience)

### CV 4: Different Technology Stack
**Profile**: Senior Python/Django Developer with 6 years experience
- **Skills**: Python (expert), Django (expert), PostgreSQL (expert)
- **Experience**: 6 years backend development
- **Education**: BS Computer Science
- **Projects**: Large scale Django applications
- **Expected Score**: 30-45% (Missing React/TypeScript)

### CV 5: Over-qualified
**Profile**: Principal Engineer with 12 years full-stack experience
- **Skills**: React (expert), TypeScript (expert), Node.js (expert), PostgreSQL (expert), Docker (expert), AWS (expert)
- **Experience**: 12 years total, 7 years in React ecosystem
- **Education**: BS Computer Science + MS Software Engineering
- **Projects**: Multiple large-scale React applications at enterprise companies
- **Expected Score**: 90-98% (Exceeds requirements)

## Test Steps

### Step 1: Sign Up
```
1. Go to https://shortlist-obzzaswll-hamza-51c8.vercel.app
2. Click "Create an account"
3. Enter email: test@shortlist.local
4. Enter password: TestPassword123
5. Click "Create account"
Expected: Workspace loads, user is authenticated
```

### Step 2: Create Job
```
1. Click "New job" button
2. Fill in:
   - Title: Senior React Developer
   - Department: Engineering
   - Location: San Francisco, CA
   - Employment: Full-time
   - Description: Seeking experienced React developer for our platform
3. Set Required Skills:
   - React
   - TypeScript
   - Node.js
   - PostgreSQL
4. Set Preferred Skills:
   - Docker
   - AWS
   - GraphQL
5. Minimum Experience: 3 years
6. Education: Bachelor's degree
7. Technologies: React, TypeScript, Node.js, PostgreSQL
8. Click "Create job"
Expected: Job appears in sidebar, workspace refreshes
```

### Step 3: Upload 5 CVs
```
For each CV file:
1. Click "Upload CVs" button
2. Select CV file
3. Click "Upload & process"
Expected: File uploads, shows "Uploaded" status
```

### Step 4: Process CVs
```
1. After all 5 uploads complete
2. Click "Process all" button
3. Wait 2-3 minutes for processing
Expected: Each CV shows:
- Status changes to "Extracting" → "Checking" → "Scored"
- Score percentage displayed
- Skill tags extracted
- Role/headline shown
```

### Step 5: Verify Scores
```
Expected Results:
- CV 1 (Perfect Match): 80-95% ✓ Shortlist ready
- CV 2 (Good Match): 70-80% ✓ Shortlist ready
- CV 3 (Partial Match): 40-55% ⚠️ Needs review (below min experience)
- CV 4 (Different Stack): 30-45% ✗ Not eligible
- CV 5 (Over-qualified): 90-98% ✓ Shortlist ready

Check that:
- Scores are reasonable relative to job criteria
- All extracted skills match CV content
- Experience years calculated correctly
- Eligibility determined by mandatory requirements
```

### Step 6: Verify Shortlist
```
1. Look at "Candidates" tab
2. Filter by "Shortlist"
3. Should show: CV 1, CV 2, CV 5 (3 candidates)
4. Check sorting by fit score (highest first)
Expected: CV 5 > CV 1 > CV 2
```

### Step 7: Verify Skill Extraction
```
For CV 1 (Perfect Match):
1. Click to open profile
2. Check extracted skills match CV:
   - React (should have evidence quote)
   - TypeScript (should have evidence)
   - Node.js (should have evidence)
   - PostgreSQL (should have evidence)
3. Check "Score breakdown" tab
4. Verify component scores:
   - Skills: High (70-90%)
   - Experience: High (80-95%)
   - Projects: High (70-85%)
   - Education: High (80-100%)
Expected: All scores reasonable, evidence quotes present
```

### Step 8: Logout & Login
```
1. Click logout (bottom sidebar)
Expected: Login screen shown
2. Log in again with same email/password
3. Click "Sign in"
Expected: Workspace loads with all jobs and candidates intact
```

## Success Criteria

✅ **Must Pass**:
- [ ] Signup creates account
- [ ] Job creation stores criteria
- [ ] All 5 CVs upload successfully
- [ ] Processing completes without errors
- [ ] Scores are calculated (0-100%)
- [ ] Skills are extracted from CVs
- [ ] CV 1 & CV 5 in shortlist
- [ ] CV 4 not in shortlist
- [ ] Logout works (shows login screen)
- [ ] Login works (data persists)

✅ **Nice to Have**:
- [ ] Scores are reasonable (match CV content)
- [ ] Evidence quotes are accurate
- [ ] Export shortlist to CSV works
- [ ] Profile editing works

## Test Results Format

For each CV, record:
```
CV: [Name]
Expected Score Range: [X-Y%]
Actual Score: [Z%]
✓/✗ In Expected Range
Extracted Skills: [list]
✓/✗ Skills Correct
Eligibility: [Eligible/Needs Review/Not Eligible]
✓/✗ Eligibility Correct
```

## Notes

- Test should take 3-5 minutes total
- CV processing takes 1-2 minutes per batch
- Each AI extraction costs a token (use Groq for free tier)
- All data is stored in Supabase for that user account
- No data shared between test accounts
