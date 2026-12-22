# Deploy Shortlist to Render (Free Hosting) - Lab 10 Submission

This guide deploys the Shortlist project to **Render.com** (free tier) so you get a **live public URL** for the lab submission.

## Step 1: Push to GitHub

```bash
git add Dockerfile
git commit -m "Add Dockerfile for deployment"
git push origin main
```

## Step 2: Create GitHub Repository

1. Go to **https://github.com/new**
2. Create repository named: `shortlist-lab10`
3. Set to **Public** (required for free tier)
4. Run these commands:

```bash
git remote set-url origin https://github.com/YOUR_USERNAME/shortlist-lab10.git
git push -u origin main
```

## Step 3: Sign Up for Render

1. Go to **https://render.com**
2. Click **Sign up** (use GitHub to sign up)
3. Authorize GitHub access

## Step 4: Create Web Service on Render

1. Click **New +** button
2. Select **Web Service**
3. Choose **Build and deploy from a Git repository**
4. Click **Connect GitHub**
5. Find and select `shortlist-lab10`
6. Click **Connect**

## Step 5: Configure Service

Fill in these settings:

```
Name:              shortlist-lab10
Environment:       Docker
Region:            (choose closest to you)
Branch:            main
Dockerfile Path:   ./Dockerfile (default)
Instance Type:     Free
```

Click **Create Web Service**

## Step 6: Wait for Deployment

- Render will build and deploy automatically
- Takes 3-5 minutes
- Watch the **Logs** tab for progress
- Look for: `Web server started on port 3001`

## Step 7: Get Your Live URL

Once deployed, you'll see:

```
https://shortlist-lab10.onrender.com
```

This is your **LIVE PUBLIC URL** for the lab submission!

## Step 8: Take Screenshots

### Screenshot 1: Browser with Live URL
```
1. Open: https://shortlist-lab10.onrender.com
2. Take screenshot showing:
   - The URL in address bar
   - The Shortlist app loaded and running
   - Demo data visible
```

### Screenshot 2: FAQ Button Working
```
1. Scroll to bottom-right
2. Click FAQ button
3. Take screenshot showing:
   - FAQ modal open
   - 5 questions displayed
   - Modal functional
```

### Screenshot 3: Create Job & Upload
```
1. Click "New job"
2. Fill in job details
3. Take screenshot showing:
   - Job form working
   - Can enter data
   - Form is responsive
```

### Screenshot 4: Deployment Success (Optional)
```
1. Go back to Render dashboard
2. Show the deployed service
3. Take screenshot showing:
   - Service name: shortlist-lab10
   - Status: Live
   - URL accessible
```

## Step 9: Verify It's Working

Test from a **different device or browser**:

```
1. Open https://shortlist-lab10.onrender.com in incognito window
2. App should load
3. Demo data should be visible
4. FAQ button should work
5. Can create jobs and upload files
```

## Step 10: Gather Submission Package

Create a folder with:

```
Lab10_Shortlist_Submission/
├── shortlist-source.zip          (source code)
├── SUBMISSION_README.md          (from project)
├── TESTING_LOG.md                (from project)
├── LAB10_SUBMISSION_GUIDE.txt    (from project)
├── LIVE_URL.txt                  (your public URL)
└── Screenshots/
    ├── 01-live-url-browser.png
    ├── 02-faq-button.png
    ├── 03-create-job.png
    ├── 04-deployment-success.png
    └── deployment-logs.txt
```

## Troubleshooting

### Deployment fails with "Build error"
- Check Render logs
- Verify Dockerfile exists
- Ensure code pushes to GitHub

### "Port already in use"
- Render automatically handles port
- Should show PORT in logs

### App loads but shows blank page
- Check browser console (F12)
- Wait 1-2 minutes for cold start
- Refresh page

### FAQ button not visible
- Scroll to bottom of page
- It's floating on the right side
- Try on desktop first

## Notes

- **Free tier**: May sleep after 15 minutes of inactivity (takes ~1 min to wake)
- **Demo mode**: Works without Supabase/API keys
- **Public URL**: Will be active for grading
- **Data**: Demo data is in-memory (resets on deployment)

## Expected Result

✅ Live public URL: `https://shortlist-lab10.onrender.com`  
✅ App fully functional  
✅ All features working  
✅ Screenshots captured  
✅ Ready to submit  

---

**After completing these steps, you'll have:**
- ✅ Live public URL for your app
- ✅ Screenshots of running app
- ✅ Full source code
- ✅ Complete documentation
- ✅ Lab 10 submission ready

**Submit all files together for grading!**
