@echo off
title StudyMind AI - Dev Server
cd /d "c:\Users\MARLOW\study slides\study-mind-ai"
echo ========================================
echo  StudyMind AI - Starting Dev Server...
echo  Site will open at http://localhost:5173
echo ========================================
start "" "http://localhost:5173"
npm run dev
pause
