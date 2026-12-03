@echo off
setlocal
set APP_HOME=%~dp0
set WRAPPER_DIR=%APP_HOME%gradle\wrapper
set WRAPPER_JAR=%WRAPPER_DIR%\gradle-wrapper.jar
set WRAPPER_B64=%WRAPPER_DIR%\gradle-wrapper.jar.base64

if not exist "%WRAPPER_JAR%" (
  certutil -decode "%WRAPPER_B64%" "%WRAPPER_JAR%" >nul
  if errorlevel 1 (
    echo Failed to decode Gradle wrapper JAR.
    exit /b 1
  )
)

java -classpath "%WRAPPER_JAR%" org.gradle.wrapper.GradleWrapperMain %*
endlocal
