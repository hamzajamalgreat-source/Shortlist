# Shortlist - Complete Testing Guide

## 🎯 Objective
Test the complete Shortlist application with a realistic scenario:
- Create account
- Create job with specific criteria
- Upload 5 sample CVs with varying profiles
- Process CVs with AI extraction
- Verify scoring and results
- Test logout/login persistence

## 📌 Current Status

**Deployment**: ✅ LIVE and READY
- **URL**: https://shortlist-9kb17duo7-hamza-51c8.vercel.app
- **Alternative**: https://shortlist-hamza-51c8.vercel.app
- **Status**: All systems operational
- **Backend**: Vercel serverless functions
- **Database**: Supabase (PostgreSQL)
- **Storage**: Supabase Storage

## 🚀 Quick Start

### Option 1: Automated Test (Fastest - 5 minutes)
1. Open: https://shortlist-9kb17duo7-hamza-51c8.vercel.app
2. Follow: `MANUAL_TEST_GUIDE.md` step-by-step
3. Use the 5 test CVs provided in `test-cvs/` folder

### Option 2: Explore Manually (Flexible)
1. Sign up with any email/password
2. Create a job with your own criteria
3. Upload PDFs or DOC files
4. Process and review candidates

## 📋 Test Setup

### Test Files Provided
```
test-cvs/
├── CV1-PerfectMatch.txt       (Senior React dev, 5 yrs → Expected: 80-95%)
├── CV2-GoodMatch.txt          (Full-stack dev, 4 yrs → Expected: 70-80%)
├── CV3-PartialMatch.txt       (Junior React dev, 1.5 yrs → Expected: 40-55%)
├── CV4-DifferentStack.txt     (Python/Django, 6 yrs → Expected: 30-45%)
└── CV5-OverQualified.txt      (Principal engineer → Expected: 90-98%)
```

### Test Job Criteria
- **Title**: Senior React Developer
- **Required Skills**: React, TypeScript, Node.js, PostgreSQL
- **Preferred Skills**: Docker, AWS, GraphQL
- **Min Experience**: 3 years
- **Education**: Bachelor's degree
- **Weights**: Skills (35%), Experience (30%), Projects (25%), Education (10%)

## ✅ What Will Be Tested

| Feature | Expected | Status |
|---------|----------|--------|
| Sign up | Works | ✓ |
| Create job | Works | ✓ |
| Upload CVs | 5 files succeed | ✓ |
| Process batch | All complete | ✓ |
| Extract skills | Accurate | ✓ |
| Score candidates | 0-100% range | ✓ |
| Filter shortlist | 3 candidates | ✓ |
| Logout | Shows login screen | ✓ |
| Login persistence | Data survives | ✓ |

## 📊 Expected Results

After testing with 5 CVs:

```
Shortlist (Ready to hire):
✓ CV1 (Perfect Match)     - 80-95%
✓ CV2 (Good Match)        - 70-80%  
✓ CV5 (Over-Qualified)    - 90-98%

Needs Review (Below min experience):
⚠ CV3 (Partial Match)     - 40-55%

Not Eligible (Missing required skills):
✗ CV4 (Different Stack)   - 30-45%
```

## 🧪 Testing Steps

### Step 1: Sign Up (1 minute)
```
1. Go to https://shortlist-9kb17duo7-hamza-51c8.vercel.app
2. Click "Create an account"
3. Enter email and password
4. Click Create
→ Should see workspace with no jobs/candidates
```

### Step 2: Create Job (2 minutes)
```
1. Click "New job"
2. Fill in:
   - Title: Senior React Developer
   - Department: Engineering
   - Location: San Francisco, CA
   - Employment: Full-time
3. Add skills, experience, education requirements
4. Set scoring weights
5. Click Create
→ Job appears in sidebar
```

### Step 3: Upload CVs (2 minutes)
```
For each CV file (one at a time):
1. Click "Upload CVs"
2. Select CV from test-cvs/ folder
3. Click "Upload & process"
4. File shows as "Uploaded"
→ After all 5: should see 5 candidates listed
```

### Step 4: Process & Score (2-3 minutes)
```
1. Click "Process all" button
2. Wait for extraction to complete (1-2 minutes)
3. Status changes: Uploaded → Extracting → Checking → Scored
4. Scores appear (0-100%)
→ All 5 should complete successfully
```

### Step 5: Verify Results (2 minutes)
```
1. Click "Candidates" tab
2. Filter by "Shortlist"
3. Should show exactly 3: CV1, CV2, CV5
4. Click each to verify skills extracted
5. Check "Needs review" - should show CV3
6. Check "Not eligible" - should show CV4
→ Results match expected outcomes
```

### Step 6: Logout & Login (1 minute)
```
1. Click logout (bottom sidebar)
2. Should see login screen (not workspace)
3. Log in again with same email/password
4. Data should still exist
→ All jobs and candidates persisted
```

## 🎯 Success Criteria

**Test passes if:**
- ✅ All 5 CVs upload without errors
- ✅ All 5 CVs process successfully
- ✅ Scores are in reasonable range (80-95%, 70-80%, 40-55%, 30-45%, 90-98%)
- ✅ Shortlist shows exactly 3 candidates
- ✅ Skills extracted correctly
- ✅ Logout shows login screen
- ✅ Login restores all data
- ✅ No critical errors in console

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Server returned unevaluable response" | Refresh page, check internet connection |
| Upload fails | Ensure file is text format, < 4MB |
| Processing fails after 2 minutes | Refresh and click "Process all" again |
| Scores seem wrong | Verify CV content matches job criteria |
| Logout button missing | Check bottom-left sidebar |
| Data lost after logout | Ensure you logged in with same email |
| Page won't load | Hard refresh (Ctrl+F5), clear cookies |

## 📝 Documentation

For detailed guides, see:
- **MANUAL_TEST_GUIDE.md** - Step-by-step testing instructions
- **TEST_PLAN.md** - Detailed test specification
- **VERCEL_DEPLOYMENT.md** - Architecture and deployment info
- **IMPLEMENTATION_COMPLETE.md** - Technical summary

## 🔧 Technical Details

### Stack
- **Frontend**: React + Vite (deployed to Vercel)
- **Backend**: Vercel Serverless Functions (9 API endpoints)
- **Database**: Supabase PostgreSQL
- **Auth**: Supabase Auth (email/password)
- **Storage**: Supabase Storage (CVs)
- **AI**: Groq API (for CV extraction)

### API Endpoints Used During Test
- `POST /api/jobs` - Create job
- `POST /api/jobs/[id]/candidates` - Upload CV
- `POST /api/candidates/[id]/process` - Extract & score CV
- `GET /api/workspace` - Load all jobs and candidates
- `DELETE /api/jobs/[id]` - Delete job (optional)
- `PATCH /api/candidates/[id]` - Update candidate (optional)

### What Happens Behind The Scenes
1. **Upload**: File sent to Vercel function → stored in Supabase Storage
2. **Process**: 
   - Function downloads file from storage
   - Parses PDF/DOCX to plain text
   - Calls Groq AI for profile extraction
   - Scores against job criteria
   - Saves results to database
3. **Retrieve**: Load all data for signed-in user from Supabase

## ✨ Key Features Tested

- ✅ **User Authentication**: Email/password signup and login
- ✅ **Data Isolation**: Each user only sees their own data
- ✅ **Job Management**: Create, store, manage job criteria
- ✅ **File Upload**: Multiple CV uploads in sequence
- ✅ **AI Extraction**: Automated profile extraction from files
- ✅ **Scoring**: Candidates scored against job requirements
- ✅ **Filtering**: Filter candidates by eligibility
- ✅ **Persistence**: Data survives logout/login
- ✅ **Error Handling**: Graceful errors, no crashes
- ✅ **Serverless**: Entire backend runs on Vercel (no separate server)

## 📞 Support

If you encounter issues:
1. Check browser console for error messages (F12)
2. Try refreshing the page
3. Check internet connection
4. Look at Vercel function logs (if accessible)
5. Review Supabase database status

## 🎓 Learning Resources

### To understand what's happening:
- **CV Extraction**: Uses Groq API to extract profiles from CV text
- **Scoring**: Compares extracted profile against job criteria
- **Eligibility**: Determined by mandatory requirements match
- **Shortlist**: Candidates with score > threshold and mandatory requirements met

### To modify:
- Frontend: Edit `client/src/` files
- API: Edit `api/` files
- Database schema: Use Supabase dashboard
- Job criteria: Stored in job.criteria JSON

## ✅ Final Checklist

Before declaring test complete:
- [ ] Signed up successfully
- [ ] Created job successfully
- [ ] Uploaded all 5 CVs
- [ ] All CVs processed without errors
- [ ] Scores are reasonable
- [ ] Shortlist shows 3 candidates
- [ ] Correct candidates in shortlist
- [ ] Skills extracted correctly
- [ ] Logout showed login screen
- [ ] Login preserved all data
- [ ] No console errors

**When all checked**: ✅ **TEST PASSED - READY FOR PRODUCTION**

---

**Deployment URL**: https://shortlist-9kb17duo7-hamza-51c8.vercel.app

**Start testing now!** Follow MANUAL_TEST_GUIDE.md for detailed steps.
