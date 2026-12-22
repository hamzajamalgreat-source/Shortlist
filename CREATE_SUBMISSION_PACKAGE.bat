@echo off
REM ========================================================================
REM LAB 10 SHORTLIST - AUTOMATED SUBMISSION PACKAGE CREATOR
REM ========================================================================

setlocal enabledelayedexpansion

echo.
echo ========================================================================
echo LAB 10 - SHORTLIST PROJECT SUBMISSION PACKAGE GENERATOR
echo ========================================================================
echo.

REM Create submission directory
set SUBMIT_DIR=Lab10_Shortlist_Submission
if exist "%SUBMIT_DIR%" rmdir /s /q "%SUBMIT_DIR%"
mkdir "%SUBMIT_DIR%"

echo [1/5] Creating submission directory...
echo Created: %SUBMIT_DIR%

REM Copy documentation files
echo [2/5] Copying documentation files...
copy "SUBMISSION_README.md" "%SUBMIT_DIR%\" >nul 2>&1
copy "TESTING_LOG.md" "%SUBMIT_DIR%\" >nul 2>&1
copy "LAB10_SUBMISSION_GUIDE.txt" "%SUBMIT_DIR%\" >nul 2>&1
echo Copied SUBMISSION_README.md
echo Copied TESTING_LOG.md
echo Copied LAB10_SUBMISSION_GUIDE.txt

REM Create screenshots directory
echo [3/5] Creating screenshots directory...
mkdir "%SUBMIT_DIR%\Screenshots"
echo Created: %SUBMIT_DIR%\Screenshots

REM Create LIVE_URL.txt
echo [4/5] Creating LIVE_URL.txt template...
(
    echo SHORTLIST LAB 10 SUBMISSION
    echo ==========================
    echo.
    echo Project: Shortlist - CV Screening Application
    echo Type: Web Application (Full-Stack)
    echo.
    echo LIVE PUBLIC URL: https://shortlist-lab10.vercel.app
    echo (UPDATE WITH YOUR ACTUAL URL FROM VERCEL^)
    echo.
    echo After deployment on Vercel, replace the URL above with your actual public URL.
    echo.
    echo The app runs in demo mode - no login required.
    echo All features are fully functional.
    echo.
    echo Deployment Date: [TODAY'S DATE]
    echo Deployment Platform: Vercel
) > "%SUBMIT_DIR%\LIVE_URL.txt"
echo Created: %SUBMIT_DIR%\LIVE_URL.txt

REM Create screenshots instruction file
echo [5/5] Creating screenshots instructions...
(
    echo SCREENSHOT INSTRUCTIONS
    echo =======================
    echo.
    echo After deployment, take these 4 screenshots:
    echo.
    echo 1. HOMEPAGE (01-homepage.png)
    echo    - Open: https://shortlist-lab10.vercel.app
    echo    - Wait for app to load
    echo    - Take screenshot showing full page
    echo.
    echo 2. FAQ BUTTON (02-faq.png)
    echo    - On the homepage, scroll to bottom-right
    echo    - Click the floating "FAQ" button
    echo    - Take screenshot of FAQ modal
    echo.
    echo 3. JOB FORM (03-job-form.png)
    echo    - Click "New job" button
    echo    - Take screenshot of job creation form
    echo.
    echo 4. VERCEL DASHBOARD (04-vercel.png)
    echo    - Go to https://vercel.com
    echo    - Find your "shortlist-lab10" project
    echo    - Take screenshot showing deployment status (green checkmark^)
    echo.
    echo After taking screenshots, save them in the Screenshots/ folder:
    echo %SUBMIT_DIR%\Screenshots\01-homepage.png
    echo %SUBMIT_DIR%\Screenshots\02-faq.png
    echo %SUBMIT_DIR%\Screenshots\03-job-form.png
    echo %SUBMIT_DIR%\Screenshots\04-vercel.png
) > "%SUBMIT_DIR%\Screenshots\INSTRUCTIONS.txt"
echo Created: %SUBMIT_DIR%\Screenshots\INSTRUCTIONS.txt

echo.
echo ========================================================================
echo SUBMISSION PACKAGE STRUCTURE CREATED
echo ========================================================================
echo.
echo Folder: %SUBMIT_DIR%
echo.
echo Contents:
echo   ├── SUBMISSION_README.md
echo   ├── TESTING_LOG.md
echo   ├── LAB10_SUBMISSION_GUIDE.txt
echo   ├── LIVE_URL.txt (UPDATE WITH YOUR VERCEL URL^)
echo   └── Screenshots/
echo       ├── INSTRUCTIONS.txt (how to take screenshots^)
echo       ├── 01-homepage.png (take after deployment^)
echo       ├── 02-faq.png (take after deployment^)
echo       ├── 03-job-form.png (take after deployment^)
echo       └── 04-vercel.png (take after deployment^)
echo.

REM Next steps
echo ========================================================================
echo NEXT STEPS
echo ========================================================================
echo.
echo 1. CREATE GITHUB REPOSITORY
echo    - Go to github.com/new
echo    - Name: shortlist-lab10
echo    - Set to PUBLIC
echo    - Run: git remote set-url origin https://github.com/YOUR_USERNAME/shortlist-lab10.git
echo    - Run: git push -u origin main
echo.
echo 2. DEPLOY ON VERCEL
echo    - Go to vercel.com
echo    - Click "Add New Project"
echo    - Select "Import Git Repository"
echo    - Enter your GitHub repo URL
echo    - Click Deploy
echo    - Wait 2-3 minutes
echo    - Copy your live URL
echo.
echo 3. UPDATE LIVE_URL.txt
echo    - Open: %SUBMIT_DIR%\LIVE_URL.txt
echo    - Replace the example URL with your actual Vercel URL
echo    - Save the file
echo.
echo 4. TAKE SCREENSHOTS
echo    - Follow instructions in: %SUBMIT_DIR%\Screenshots\INSTRUCTIONS.txt
echo    - Save 4 screenshots in Screenshots/ folder
echo.
echo 5. CREATE SOURCE ZIP
echo    - Create a ZIP of entire project: shortlist-source.zip
echo    - Copy to: %SUBMIT_DIR%\
echo    - To create ZIP: Right-click folder > Send to > Compressed (zipped) folder
echo.
echo 6. FINAL SUBMISSION
echo    - Create ZIP of %SUBMIT_DIR%\
echo    - Email to instructor OR upload to assignment portal
echo    - Include your LIVE_URL in the message
echo.
echo ========================================================================
echo SUBMISSION CHECKLIST
echo ========================================================================
echo.
echo Before submitting, verify:
echo.
echo [ ] GitHub repository created and code pushed
echo [ ] Vercel project deployed successfully
echo [ ] Live URL working (test in browser^)
echo [ ] 4 screenshots taken and saved
echo [ ] LIVE_URL.txt updated with actual URL
echo [ ] shortlist-source.zip created
echo [ ] All files in %SUBMIT_DIR%\ folder
echo [ ] Final ZIP created
echo [ ] Ready to submit
echo.
echo ========================================================================
echo AUTOMATION COMPLETE
echo ========================================================================
echo.
echo Your submission package is ready!
echo Folder: %SUBMIT_DIR%
echo.
echo Follow the "NEXT STEPS" above to complete deployment and submission.
echo.
pause
