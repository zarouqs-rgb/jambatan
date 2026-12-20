@echo off
chcp 65001 >nul
cd /d "%~dp0"
REM Ujian tanpa TikTok: tekan 1-5 untuk hadiah palsu (1=Cucur ... 5=Ayam Goreng Raja), SPACE angkat
start "" msedge --user-data-dir="%LOCALAPPDATA%\GorengLiveEdge" --app="file:///%~dp0index.html?uji=1&tf=0" --window-size=540,960
