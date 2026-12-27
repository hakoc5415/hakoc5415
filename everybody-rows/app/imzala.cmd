@echo off
setlocal DisableDelayedExpansion
title Everybody Rows - imza
cd /d "%~dp0"
echo.
echo  Bu dosya, magaza paketini SENIN anahtarinla imzalar. Sifre bu bilgisayardan cikmaz.
echo.
if not exist "app-release.aab" goto noaab

set "JBIN="
call :look "%ProgramFiles%\Android\Android Studio\jbr\bin"
call :look "%ProgramFiles%\Android\Android Studio\jre\bin"
call :look "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin"
if defined JAVA_HOME call :look "%JAVA_HOME%\bin"
if not defined JBIN for /f "delims=" %%J in ('where jarsigner 2^>nul') do call :look "%%~dpJ."
if not defined JBIN goto nojava

rem the key: dropped on this file, or lying next to it, or asked for
set "KEY=%~1"
if not defined KEY for %%F in (*.jks *.keystore) do if not defined KEY set "KEY=%%~fF"
if defined KEY goto havekey
echo  Eski oyunu imzaladigin anahtar dosyasini (.jks ya da .keystore) bu pencereye surukle,
echo  sonra Enter'a bas:
set /p KEY= ^> 
if not defined KEY goto nokey
set KEY=%KEY:"=%
:havekey
if not exist "%KEY%" goto nokey
echo  Anahtar dosyasi:
echo    "%KEY%"
echo.
echo  Simdi anahtar dosyasinin sifresini yaz ve Enter'a bas. Yazarken ekranda gorunmez.
set "LIST=%TEMP%\er_list.txt"
"%JBIN%\keytool.exe" -list -keystore "%KEY%" > "%LIST%"
if errorlevel 1 goto badpass
set "N=0"
set "ALIAS="
for /f "tokens=1 delims=," %%A in ('findstr /c:"PrivateKeyEntry" "%LIST%"') do call :found "%%A"
if "%N%"=="1" goto sign
echo.
type "%LIST%"
echo.
set "ALIAS="
set /p ALIAS= Hangi anahtar? Virgulden onceki adi yaz: 
if not defined ALIAS goto failed

:sign
del "%LIST%" 2>nul
echo.
echo  Bulundu: %ALIAS%
echo  Ayni sifreyi bir kez daha yaz. Sonra bir dakika kadar bekle.
copy /y "app-release.aab" "everybody-rows-2.0.aab" >nul
"%JBIN%\jarsigner.exe" -sigalg SHA256withRSA -digestalg SHA-256 -keystore "%KEY%" "everybody-rows-2.0.aab" "%ALIAS%" > "%LIST%"
if errorlevel 1 goto failed
"%JBIN%\jarsigner.exe" -verify "everybody-rows-2.0.aab" > "%LIST%"
findstr /c:"jar verified" "%LIST%" >nul
if errorlevel 1 goto failed
del "%LIST%" 2>nul
echo.
echo  ==================================================
echo   BITTI. Google Play'e yuklenecek dosya:
echo   everybody-rows-2.0.aab
echo  ==================================================
explorer /select,"%~dp0everybody-rows-2.0.aab"
goto end

:look
if defined JBIN exit /b
if exist "%~1\jarsigner.exe" set "JBIN=%~1"
exit /b
:found
set /a N+=1
if not defined ALIAS set "ALIAS=%~1"
exit /b

:noaab
echo  app-release.aab bu klasorde yok.
echo  Zip dosyasina sag tikla, "Tumunu ayikla" de, sonra acilan klasordeki imzala.cmd'ye cift tikla.
goto end
:nojava
echo  OLMADI: bu bilgisayarda Android Studio bulunamadi. Bu ekranin goruntusunu Claude'a gonder.
goto end
:nokey
echo  OLMADI: anahtar dosyasi bulunamadi. Dosyayi bu klasore kopyala ve yeniden dene.
goto end
:badpass
del "%LIST%" 2>nul
echo  OLMADI: sifre yanlis ya da dosya anahtar dosyasi degil. Yeniden dene.
goto end
:failed
if exist "%LIST%" type "%LIST%"
del "%LIST%" 2>nul
del "everybody-rows-2.0.aab" 2>nul
echo  OLMADI. Bu ekranin goruntusunu Claude'a gonder. Sifren goruntude yok.
:end
echo.
pause
