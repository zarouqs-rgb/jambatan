@echo off
chcp 65001 >nul
cd /d "%~dp0"
title GORENG LIVE
echo Game guna data dari TIKFINITY sahaja (game ini TIDAK sambung terus ke TikTok).
echo 1) Buka TikFinity dan sambung ke LIVE kau.
echo 2) Tetingkap KAWALAN (ON/OFF, sasaran, pemasa, simulasi) dibuka sekali - JANGAN tangkap dalam LIVE Studio.
echo 3) Klik tetingkap game. SPACE = angkat goreng (anak panah pilih). A = auto angkat, M = bunyi, L = info, F = skrin penuh.
start "" msedge --user-data-dir="%LOCALAPPDATA%\GorengLiveEdge" --app="file:///%~dp0index.html" --autoplay-policy=no-user-gesture-required --disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --window-size=540,960
timeout /t 2 /nobreak >nul
start "" msedge --user-data-dir="%LOCALAPPDATA%\GorengLiveEdge" --app="file:///%~dp0kawalan.html" --window-size=440,900
