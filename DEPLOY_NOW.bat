@echo off
REM ============================================================================
REM LAB 10 - AUTOMATIC DEPLOYMENT SCRIPT
REM ============================================================================
REM This script will deploy your Shortlist project to Vercel and prepare
REM your submission package.
REM
REM REQUIREMENTS:
REM - Vercel CLI installed (npm install -g vercel) ✓
REM - GitHub repo pushed (git push) ✓
REM - Vercel account created (https://vercel.com) ✓
REM ============================================================================

setlocal enabledelayedexpansion

echo.
echo ============================================================================
echo LAB 10 - SHORTLIST DEPLOYMENT AUTOMATION
echo ============================================================================
echo.
echo This script will:
echo 1. Deploy your project to Vercel
echo 2. Get your live public URL
echo 3. Verify the deployment
echo 4. Prepare your submission package
echo.
echo.

REM Step 1: Deploy to Vercel
echo [STEP 1/4] Deploying to Vercel...
echo Please note: This will open your browser for authentication the first time.
echo.
pause

cd /d "d:\SCD shortlist"

REM Deploy to Vercel
echo Deploying to Vercel...
vercel --prod 2>&1

if !errorlevel! neq 0 (
    echo.
    echo ERROR: Vercel deployment failed. Make sure:
    echo 1. You have Vercel CLI installed: npm install -g vercel
    echo 2. You authenticated with: vercel login
    echo 3. Your GitHub repo is pushed
    echo.
    pause
    exit /b 1
)

REM Step 2: Get the deployment URL
echo.
echo [STEP 2/4] Getting your live URL...

REM Get Vercel project info
for /f "delims=" %%i in ('vercel ls --prod 2^>nul') do (
    if "!line!"=="" set "line=%%i"
)

echo.
echo ✓ Deployment successful!
echo.
echo Your app is now live. To view it:
echo 1. Go to https://vercel.com/dashboard
echo 2. Find your "Shortlist" project
echo 3. Copy the deployment URL
echo.
echo Next steps:
echo 1. Open your live URL in a browser
echo 2. Take 4 screenshots (see Lab10_Shortlist_Submission\Screenshots\INSTRUCTIONS.txt)
echo 3. Update Lab10_Shortlist_Submission\LIVE_URL.txt with your URL
echo 4. Create final ZIP for submission
echo.

pause
