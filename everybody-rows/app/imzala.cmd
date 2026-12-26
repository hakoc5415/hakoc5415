@echo off
chcp 65001 >nul
setlocal
title Everybody Rows - imza
cd /d "%~dp0"
echo.
echo  Bu dosya, magaza paketini SENIN anahtarinla imzalar. Sifre bu bilgisayardan cikmaz.
echo.
if not exist "app-release.aab" ( echo  app-release.aab bu klasorde yok. Ikisini ayni klasore koy. & goto son )
set "JBIN="
for %%D in ("%ProgramFiles%\Android\Android Studio\jbr\bin" "%ProgramFiles%\Android\Android Studio\jre\bin" "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin" "%JAVA_HOME%\bin") do if exist "%%~D\jarsigner.exe" if not defined JBIN set "JBIN=%%~D"
if not defined JBIN for /f "delims=" %%J in ('where jarsigner 2^>nul') do if not defined JBIN set "JBIN=%%~dpJ"
if not defined JBIN ( echo  Android Studio bulunamadi. Bu ekranin goruntusunu Claude'a gonder. & goto son )
echo  Eski oyunu imzaladigin anahtar dosyasini (.jks ya da .keystore) bu pencereye surukle, sonra Enter'a bas:
set /p "KEY= > "
set "KEY=%KEY:"=%"
if not exist "%KEY%" ( echo  Dosya bulunamadi: %KEY% & goto son )
echo.
echo  Anahtar deposunun sifresi (yazarken gorunmez):
set "LIST=%TEMP%\er_list.txt"
"%JBIN%\keytool.exe" -list -keystore "%KEY%" > "%LIST%"
if errorlevel 1 ( echo  Sifre ya da dosya yanlis. & del "%LIST%" 2>nul & goto son )
set "ALIAS="
for /f "tokens=1 delims=," %%A in ('findstr /c:"PrivateKeyEntry" "%LIST%"') do if not defined ALIAS set "ALIAS=%%A"
del "%LIST%" 2>nul
if not defined ALIAS set /p "ALIAS= Anahtarin adi (alias): "
echo.
echo  Anahtar: %ALIAS%
echo  Simdi sifre bir kez daha sorulacak.
copy /y "app-release.aab" "everybody-rows-2.0.aab" >nul
"%JBIN%\jarsigner.exe" -sigalg SHA256withRSA -digestalg SHA-256 -keystore "%KEY%" "everybody-rows-2.0.aab" "%ALIAS%"
if errorlevel 1 ( del "everybody-rows-2.0.aab" & echo  OLMADI. Bu ekranin goruntusunu Claude'a gonder. & goto son )
echo.
echo  BITTI. Play Console'a yuklenecek dosya: everybody-rows-2.0.aab
:son
echo.
pause
