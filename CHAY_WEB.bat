@echo off
chcp 65001 >nul
title TVU Survey - Website Khao Sat Y Kien Sinh Vien

echo ====================================================================
echo   TVU SURVEY - HE THONG KHAO SAT Y KIEN SINH VIEN (REACT + FIREBASE)
echo   SVTH: Pham Vo Ngoc Han (DX23TT12) - Dai hoc Tra Vinh
echo ====================================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] May tinh chua cai dat Node.js.
    echo Vui long cai Node.js 18+ tai: https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/2] Dang cai dat cac thu vien can thiet (npm install)...
    call npm install
    if %errorlevel% neq 0 (
        echo [LOI] Cai dat thu vien that bai. Vui long kiem tra ket noi mang.
        pause
        exit /b 1
    )
) else (
    echo [1/2] Da co thu vien node_modules, bo qua buoc cai dat.
)

echo.
echo [2/2] Dang khoi dong Website tai dia chi: http://localhost:5173
echo       (Neu chua tao file .env, web tu dong chay che do Demo Cuc Bo)
echo       Nhan Ctrl + C de dung server khi xong.
echo.

start "" "http://localhost:5173"
call npm run dev
pause
