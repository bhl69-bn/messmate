Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"

!ifndef APP_VERSION
  !define APP_VERSION "2.0"
!endif
!ifndef OUT_EXE
  !define OUT_EXE "..\dist\MessMate-Setup-2.0.exe"
!endif

!define APP_NAME "MessMate"
!define APP_EXE "MessMate.exe"
!define REG_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\MessMate"

Name "${APP_NAME} ${APP_VERSION}"
OutFile "${OUT_EXE}"
InstallDir "$LOCALAPPDATA\Programs\MessMate"
InstallDirRegKey HKCU "${REG_KEY}" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
BrandingText "MessMate"
ShowInstDetails nevershow
ShowUninstDetails nevershow

VIProductVersion "${APP_VERSION}.0.0"
VIAddVersionKey "ProductName" "${APP_NAME}"
VIAddVersionKey "FileDescription" "${APP_NAME} — মেসের হিসাব"
VIAddVersionKey "CompanyName" "MessMate"
VIAddVersionKey "FileVersion" "${APP_VERSION}.0.0"
VIAddVersionKey "ProductVersion" "${APP_VERSION}.0.0"
VIAddVersionKey "LegalCopyright" ""

!define MUI_ICON "..\tools\generated\messmate.ico"
!define MUI_UNICON "..\tools\generated\messmate.ico"
!define MUI_ABORTWARNING

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Open MessMate"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Section "MessMate" SecMain
  SectionIn RO
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "build\MessMate-win32-x64\*.*"

  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\MessMate"
  CreateShortcut "$SMPROGRAMS\MessMate\MessMate.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\${APP_EXE}" 0
  CreateShortcut "$SMPROGRAMS\MessMate\Uninstall MessMate.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\MessMate.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\${APP_EXE}" 0

  WriteRegStr HKCU "${REG_KEY}" "DisplayName" "MessMate"
  WriteRegStr HKCU "${REG_KEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${REG_KEY}" "Publisher" "MessMate"
  WriteRegStr HKCU "${REG_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REG_KEY}" "DisplayIcon" "$INSTDIR\${APP_EXE}"
  WriteRegStr HKCU "${REG_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${REG_KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${REG_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REG_KEY}" "NoRepair" 1

  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${REG_KEY}" "EstimatedSize" "$0"
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$DESKTOP\MessMate.lnk"
  Delete "$SMPROGRAMS\MessMate\MessMate.lnk"
  Delete "$SMPROGRAMS\MessMate\Uninstall MessMate.lnk"
  RMDir "$SMPROGRAMS\MessMate"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${REG_KEY}"
  ; Note: app data in %APPDATA%\MessMate is intentionally kept so a reinstall keeps your data.
SectionEnd
