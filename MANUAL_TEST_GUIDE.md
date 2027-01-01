# Manual Testing Guide - Shortlist End-to-End

## Test Environment
- **Live URL**: https://shortlist-obzzaswll-hamza-51c8.vercel.app
- **Test Account**: Create new account during test
- **CVs Provided**: 5 test CVs in `test-cvs/` folder
  - CV1-PerfectMatch.txt (Expected: 80-95%)
  - CV2-GoodMatch.txt (Expected: 70-80%)
  - CV3-PartialMatch.txt (Expected: 40-55%)
  - CV4-DifferentStack.txt (Expected: 30-45%)
  - CV5-OverQualified.txt (Expected: 90-98%)

## Prerequisites
- Modern web browser (Chrome, Firefox, Safari, or Edge)
- 5 test CVs ready (text files provided in `test-cvs/` folder)
- ~5-10 minutes for complete test
- Note: CV processing takes 1-2 minutes per batch

## Test Execution

### STEP 1: Signup (1 minute)
```
1. Go to: https://shortlist-obzzaswll-hamza-51c8.vercel.app
2. Click "Create an account"
3. Enter email: testuser-YYYYMMDD@test.local (e.g., testuser-20250101@test.local)
4. Enter password: TestPassword123!
5. Click "Create account"

✓ VERIFY:
- No errors shown
- Workspace overview page loads
- "Private workspace" shown in sidebar
- User email/initials shown in bottom left
```

### STEP 2: Create Test Job (1 minute)
```
1. Click "New job" button (top right)
2. Fill in Job Details:

   BASIC INFO:
   - Title: Senior React Developer
   - Department: Engineering
   - Location: San Francisco, CA
   - Employment: Full-time
   - Description: Seeking experienced React developer to build scalable web applications

3. Set REQUIRED SKILLS (check mandatory):
   - React ✓
   - TypeScript ✓
   - Node.js
   - PostgreSQL

4. Set PREFERRED SKILLS:
   - Docker
   - AWS
   - GraphQL

5. Set REQUIREMENTS:
   - Minimum Experience: 3 years
   - Education: Bachelor's degree
   - Project Technologies: React, TypeScript, Node.js

6. Set SCORING WEIGHTS (should sum to 100%):
   - Skills: 35%
   - Experience: 30%
   - Projects: 25%
   - Education: 10%

7. Click "Create job"

✓ VERIFY:
- Job created without errors
- "Senior React Developer" appears in sidebar
- Job selector shows the new job
```

### STEP 3: Upload 5 CVs (2 minutes)
```
For EACH CV file (in order):

1. Click "Upload CVs" button
2. Click file selector or drag-drop
3. Select CV file from test-cvs/ folder:
   - First: CV1-PerfectMatch.txt
   - Second: CV2-GoodMatch.txt
   - Third: CV3-PartialMatch.txt
   - Fourth: CV4-DifferentStack.txt
   - Fifth: CV5-OverQualified.txt
4. Click "Upload & process"
5. Wait for upload confirmation
6. Repeat for next CV

✓ VERIFY AFTER EACH:
- File shows as "Uploaded" in candidates list
- Filename displayed correctly
- No upload errors
- Status shows as "Uploaded" (not "Failed")

✓ AFTER ALL 5 UPLOADED:
- 5 candidates shown in candidates list
- "Candidates" count in sidebar shows "5"
- All have "Uploaded" status
```

### STEP 4: Process CVs (2-3 minutes)
```
1. After all 5 CVs uploaded, click "Process all" button
   (or button appears automatically)

2. Wait for processing to complete
   - Status changes: Uploaded → Extracting → Checking → Scored
   - This takes 1-2 minutes
   - Scores appear after processing completes

✓ VERIFY DURING PROCESSING:
- Status updates in real-time
- No "Failed" statuses (should all succeed)
- All CVs eventually show score percentage
- No error messages
- Candidates list updates with scores

✓ AFTER PROCESSING COMPLETE:
- All 5 candidates show scores (0-100%)
- Skill tags extracted for each
- Role/headline displayed
- Status shows "Scored"
```

### STEP 5: Verify Scores Are Reasonable (2 minutes)
```
Check each candidate's score:

CV1 (Perfect Match):
- Expected: 80-95%
- Has skills: React, TypeScript, Node.js, PostgreSQL ✓
- 5 years experience (exceeds 3yr requirement) ✓
- BS Computer Science ✓
- Expected Eligibility: Eligible ✓
✓ RESULT: Should be in "Shortlist"

CV2 (Good Match):
- Expected: 70-80%
- Has skills: React, TypeScript, Node.js, PostgreSQL ✓
- 4 years experience (exceeds 3yr requirement) ✓
- BS Information Technology ✓
- Expected Eligibility: Eligible ✓
✓ RESULT: Should be in "Shortlist"

CV3 (Partial Match):
- Expected: 40-55%
- Has skills: React, JavaScript (missing TypeScript, Node.js) ⚠️
- 1.5 years experience (BELOW 3yr requirement) ✗
- Bootcamp (below Bachelor's degree) ⚠️
- Expected Eligibility: Needs Review (experience below requirement)
✓ RESULT: Should NOT be in "Shortlist" (but in "Needs review")

CV4 (Different Stack):
- Expected: 30-45%
- Missing skills: React, TypeScript, Node.js ✗
- Has: Python, Django, PostgreSQL (not required)
- 6 years experience in wrong stack
- BS Computer Science ✓
- Expected Eligibility: Not Eligible (missing required skills)
✓ RESULT: Should NOT be in "Shortlist"

CV5 (Over-Qualified):
- Expected: 90-98%
- Has ALL skills: React, TypeScript, Node.js, PostgreSQL + Docker, AWS, GraphQL ✓✓
- 12 years experience (exceeds requirement by 9 years) ✓✓
- MS Software Engineering (exceeds requirement) ✓✓
- Principal Engineer at tech giant ✓✓
- Expected Eligibility: Eligible
✓ RESULT: Should be in "Shortlist" (top score)
```

### STEP 6: Check Skill Extraction (1 minute)
```
For CV1 (Perfect Match), check extracted skills:

1. Click on CV1 row to open detail
2. Click "Score breakdown" tab
3. Verify skills extracted:
   - React (should show evidence quote from CV)
   - TypeScript (should show evidence quote)
   - Node.js (should show evidence quote)
   - PostgreSQL (should show evidence quote)

✓ VERIFY:
- Each skill has evidence quote from original CV
- Quotes are exact text from CV (not paraphrased)
- Quotes prove the skill was actually mentioned
- All skills match job requirements
```

### STEP 7: Filter & Sort Shortlist (1 minute)
```
1. Click "Candidates" tab
2. Click "Shortlist" filter
3. Should show exactly 3 candidates:
   - CV5 (90-98%) - Highest score
   - CV1 (80-95%) - Second
   - CV2 (70-80%) - Third

✓ VERIFY SORT ORDER:
- Candidates sorted by score (highest first)
- CV5 > CV1 > CV2 (scores descending)
- No other candidates shown
- Status shows "Shortlist ready" or "Ready to shortlist"
```

### STEP 8: Check Other Filters (optional, 1 minute)
```
1. Click "All candidates" filter
   - Should show all 5

2. Click "Needs review" filter
   - Should show CV3 (below min experience)

3. Click "Not eligible" filter
   - Should show CV4 (missing required skills)

✓ VERIFY:
- Each filter shows correct candidates
- Totals are correct
- Filter counts match displayed
```

### STEP 9: Logout (30 seconds)
```
1. Click logout button (bottom sidebar, next to email/avatar)
2. Logout icon looks like: ⊘ or arrow exiting

✓ VERIFY:
- Immediately shows login/signup screen
- NO workspace visible
- Session cleared
- Can log back in
```

### STEP 10: Login Again (30 seconds)
```
1. Click "Sign in"
2. Enter same email and password
3. Click "Sign in"

✓ VERIFY:
- Workspace loads
- Job "Senior React Developer" still exists
- All 5 candidates still there
- Scores unchanged
- Data persisted correctly
```

## Expected Final Results

**Candidates by Eligibility:**
- **Shortlist (3)**: CV1, CV2, CV5
- **Needs Review (1)**: CV3
- **Not Eligible (1)**: CV4

**Score Range Verification:**
- CV1: 80-95% ✓
- CV2: 70-80% ✓
- CV3: 40-55% ✓
- CV4: 30-45% ✓
- CV5: 90-98% ✓

**Feature Verification:**
- ✓ Signup works
- ✓ Job creation works
- ✓ Multiple CV uploads work
- ✓ Batch processing works
- ✓ Scoring is accurate
- ✓ Skill extraction works
- ✓ Filtering works
- ✓ Logout works
- ✓ Login persistence works
- ✓ Data survives logout/login

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Server returned unevaluable response" | Refresh page, check internet connection |
| Upload fails | Check file is .txt format, < 4MB |
| Processing fails | Wait 2-3 minutes, click "Process all" again |
| Scores look wrong | Recheck CV content against job criteria |
| Logout button not found | Look bottom-left sidebar next to your email |
| Data lost after login | Check you logged in with same email |
| Page won't load | Hard refresh (Ctrl+F5), clear cookies |

## Success Criteria

✅ **Test Passes If:**
1. All 5 CVs uploaded without errors
2. All 5 CVs processed successfully
3. All 5 CVs have scores in 0-100% range
4. Scores are reasonable (match CV quality vs job)
5. Shortlist shows exactly 3 candidates
6. CV1, CV2, CV5 in shortlist; CV3, CV4 not
7. Skills extracted correctly with evidence
8. Logout shows login screen
9. Login preserves all data
10. No critical errors in browser console

## Notes
- Test should take 5-10 minutes total
- Processing is slower on first run
- Scores may vary ±5% due to AI extraction
- Test is complete when all steps pass
- Report any failures with screenshots
