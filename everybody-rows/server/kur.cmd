@echo off
rem Everybody Rows: puts the server into your Firebase project. Double-click it.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Once https://nodejs.org adresinden LTS surumunu kur, sonra bu dosyayi tekrar ac.
  pause
  exit /b 1
)
echo.
set /p ID=Firebase proje kimligi (ornek: everybody-rows-1a2b3): 
if "%ID%"=="" (
  echo Proje kimligi bos olamaz.
  pause
  exit /b 1
)
echo.
echo 1/3 Gerekli parcalar indiriliyor...
call npm install --prefix functions --no-audit --no-fund
if errorlevel 1 goto hata
echo.
echo 2/3 Google hesabina giris. Tarayici acilirsa izin ver.
call npx -y firebase-tools@latest login
if errorlevel 1 goto hata
echo.
echo 3/3 Sunucu yukleniyor, birkac dakika surebilir...
call npx -y firebase-tools@latest deploy --only functions --force --project "%ID%"
if errorlevel 1 goto hata
echo.
echo TAMAM. Sunucu kuruldu.
pause
exit /b 0
:hata
echo.
echo OLMADI. Bu pencerenin ekran goruntusunu Claude'a gonder.
pause
exit /b 1
