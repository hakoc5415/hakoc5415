@echo off
setlocal DisableDelayedExpansion
title RO - yeni yukleme anahtari
cd /d "%~dp0"
echo.
echo  Bu dosya yeni bir yukleme anahtari yapar. Eski anahtarin sifresi HIC bulunamiyorsa kullan.
echo  Sifre bu bilgisayardan cikmaz.
echo.
if exist "RO-yeni-anahtar.jks" goto already

set "JBIN="
call :look "%ProgramFiles%\Android\Android Studio\jbr\bin"
call :look "%ProgramFiles%\Android\Android Studio\jre\bin"
call :look "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin"
if defined JAVA_HOME call :look "%JAVA_HOME%\bin"
if not defined JBIN for /f "delims=" %%J in ('where keytool 2^>nul') do call :look "%%~dpJ."
if not defined JBIN goto nojava

echo  Yeni bir sifre sec: en az 6 isaret, yalniz harf ve rakam. ONCE KAGIDA YAZ.
echo  Yazarken ekranda gorunur, dogru yazdigini kontrol et.
:ask
set "ERPASS="
set /p ERPASS= Yeni sifre: 
if not defined ERPASS goto ask
set "ERPASS2="
set /p ERPASS2= Ayni sifre bir daha: 
if not defined ERPASS2 goto ask
"%JBIN%\keytool.exe" -genkeypair -keystore "RO-yeni-anahtar.jks" -alias upload -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Norient Studio" -storepass:env ERPASS -keypass:env ERPASS
if errorlevel 1 goto failed
"%JBIN%\keytool.exe" -exportcert -rfc -keystore "RO-yeni-anahtar.jks" -alias upload -storepass:env ERPASS2 -file "upload_certificate.pem"
if errorlevel 1 goto differ
echo.
echo  ==================================================
echo   BITTI. Bu klasorde iki yeni dosya var:
echo   RO-yeni-anahtar.jks     sende kalir, kimseye gonderme
echo   upload_certificate.pem  Google'a yuklenecek dosya
echo   Anahtar adi (alias): upload
echo  ==================================================
explorer /select,"%~dp0upload_certificate.pem"
goto end

:look
if defined JBIN exit /b
if exist "%~1\keytool.exe" set "JBIN=%~1"
exit /b

:already
echo  RO-yeni-anahtar.jks bu klasorde zaten var, uzerine yazmadim.
goto end
:nojava
echo  OLMADI: bu bilgisayarda Android Studio bulunamadi. Bu ekranin goruntusunu Claude'a gonder.
goto end
:differ
del "RO-yeni-anahtar.jks" 2>nul
del "upload_certificate.pem" 2>nul
echo.
echo  Iki sifre ayni degil. Yeniden deneyelim.
goto ask
:failed
del "RO-yeni-anahtar.jks" 2>nul
echo.
echo  OLMADI. Sifre en az 6 isaret olmali. Yeniden deneyelim.
goto ask
:end
set "ERPASS="
set "ERPASS2="
echo.
pause
