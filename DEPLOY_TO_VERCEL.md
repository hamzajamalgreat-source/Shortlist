# Deploy Shortlist to Vercel - Lab 10 Submission (RECOMMENDED)

**Vercel is the BEST option** because:
- ✅ Faster deployment
- ✅ Better performance
- ✅ Built-in preview URLs
- ✅ Automatic deployments
- ✅ FREE tier included

## Step 1: Push Code to GitHub

```bash
cd d:\SCD shortlist
git add vercel.json
git commit -m "Add Vercel configuration"
git push origin main
```

## Step 2: Create GitHub Repository

1. Go to **https://github.com/new**
2. Create repository named: `shortlist-lab10`
3. Set to **Public**
4. Run these commands:

```bash
git remote set-url origin https://github.com/YOUR_USERNAME/shortlist-lab10.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username.

## Step 3: Sign Up for Vercel

1. Go to **https://vercel.com**
2. Click **Sign Up**
3. Select **GitHub** as sign-up method
4. Authorize Vercel to access GitHub

## Step 4: Import Project to Vercel

1. After signing up, click **Add New Project**
2. Select **Import Git Repository**
3. Paste repository URL: `https://github.com/YOUR_USERNAME/shortlist-lab10`
4. Click **Continue**

## Step 5: Configure Project

1. **Project Name**: `shortlist-lab10` (or any name)
2. **Framework**: Select **Other** (we have custom config)
3. **Root Directory**: Leave blank (default)
4. **Build Command**: Should auto-fill as `npm run build`
5. **Output Directory**: Should auto-fill as `dist`

Click **Deploy**

## Step 6: Wait for Deployment

- Vercel will build and deploy automatically
- Takes 2-3 minutes
- Watch the deployment progress
- When done, you'll see your live URL like:

```
https://shortlist-lab10.vercel.app
```

This is your **LIVE PUBLIC URL** for Lab 10!

## Step 7: Verify It's Working

1. Click the URL or copy: `https://shortlist-lab10.vercel.app`
2. App should load in browser
3. Demo data should be visible
4. FAQ button should work
5. All features should be functional

## Step 8: Take Screenshots

### Screenshot 1: Live URL in Browser
```
1. Open: https://shortlist-lab10.vercel.app
2. Take screenshot showing:
   ✅ URL in address bar
   ✅ App fully loaded
   ✅ Demo data visible
   ✅ Shortlist interface working
```

### Screenshot 2: FAQ Button Working
```
1. Scroll down to bottom-right corner
2. Find the floating "FAQ" button
3. Click it to open modal
4. Take screenshot showing:
   ✅ FAQ modal open
   ✅ 5 questions visible
   ✅ Can enter numbers 1-5
   ✅ Answers display correctly
```

### Screenshot 3: Create a Job
```
1. Click "New job" button
2. Fill in sample data:
   - Title: "React Developer"
   - Location: "Remote"
   - Employment: "Full-time"
3. Take screenshot showing:
   ✅ Job creation form working
   ✅ Can enter data
   ✅ Form is responsive
```

### Screenshot 4: Vercel Deployment Dashboard
```
1. Go to: https://vercel.com
2. Find your project "shortlist-lab10"
3. Take screenshot showing:
   ✅ Project deployed
   ✅ Status: "Ready"
   ✅ Live URL visible
   ✅ Green checkmark (success)
```

## Step 9: Get Screenshots from Different Device

**Test on phone or tablet:**
1. Open the live URL on a different device
2. App should work on mobile
3. Take one screenshot showing:
   ✅ App working on mobile
   ✅ Responsive design
   ✅ FAQbutton visible

## Complete Submission Package

Create folder with all files:

```
Lab10_Shortlist_Submission/
├── 📄 SUBMISSION_README.md
├── 📄 TESTING_LOG.md
├── 📄 LAB10_SUBMISSION_GUIDE.txt
├── 📄 LIVE_URL.txt  (contains your Vercel URL)
├── 📦 shortlist-source.zip  (source code)
└── 📸 Screenshots/
    ├── 01-live-url-browser.png
    ├── 02-faq-button-working.png
    ├── 03-create-job-form.png
    ├── 04-vercel-dashboard.png
    └── 05-mobile-responsive.png
```

## What to Put in LIVE_URL.txt

```
SHORTLIST LAB 10 SUBMISSION
==========================

Project Name: Shortlist - CV Screening Application
Type: Web Application (Full-Stack)
Technology: React + Express.js

LIVE PUBLIC URL: https://shortlist-lab10.vercel.app

Access the application at this URL.
The app runs in demo mode - no login required.
All features are functional and ready to use.

Deployment Platform: Vercel
Deployment Date: [TODAY'S DATE]
Build Status: ✅ SUCCESSFUL
```

## Testing on Live URL

| Feature | Test | Expected Result | Status |
|---------|------|-----------------|--------|
| Load Page | Visit URL | App loads | ✅ |
| Demo Data | Scroll down | Sample candidates visible | ✅ |
| FAQ Button | Click button | Modal opens | ✅ |
| FAQ Questions | Enter 1-5 | Questions display | ✅ |
| Create Job | Click "New Job" | Form opens | ✅ |
| Upload CV | Click "Upload CVs" | File upload works | ✅ |
| Mobile View | Open on phone | Responsive layout | ✅ |

## Important Notes

✅ **Vercel free tier**:
- Unlimited deployments
- Automatic scaling
- Fast global CDN
- No credit card needed

✅ **Demo mode**:
- Works without database
- Sample data pre-loaded
- All features available
- Perfect for lab submission

✅ **Auto-deployment**:
- Push to GitHub = automatic deploy
- No manual uploads needed
- Changes live within seconds

## If Deployment Fails

**Check these things**:
1. GitHub repository is PUBLIC
2. vercel.json exists in root
3. package.json has correct scripts
4. No build errors in Vercel logs

**View logs**:
1. Go to https://vercel.com
2. Click your project
3. Click "Deployments" tab
4. See build logs

## Vercel vs Render Comparison

| Feature | Vercel | Render |
|---------|--------|--------|
| Speed | ⚡ Faster | Slower |
| Setup | 🟢 Easier | More steps |
| Performance | 🟢 Better | Good |
| Free Tier | ✅ Unlimited | 50 hours/month |
| **Recommendation** | **✅ USE THIS** | Alternative |

---

## Final Checklist

- [ ] Code pushed to GitHub
- [ ] Vercel project created
- [ ] Deployment successful (green checkmark)
- [ ] Live URL accessible
- [ ] Screenshots taken (5 images)
- [ ] LIVE_URL.txt created
- [ ] Submission folder ready
- [ ] All files organized
- [ ] Ready to submit

---

## Expected Result After Following This Guide

✅ **Live URL**: `https://shortlist-lab10.vercel.app`  
✅ **App Status**: Fully functional and running  
✅ **Screenshots**: 5+ proof images  
✅ **Source Code**: ZIP file included  
✅ **Documentation**: Complete and detailed  
✅ **Ready to Submit**: Yes!  

**Time to complete**: ~20 minutes

---

**Next Step: Follow these instructions and get your live URL!** 🚀
