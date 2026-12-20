!macro customInit
  Var /GLOBAL bbLineage
  StrCpy $bbLineage ""
  ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ${If} $0 != ""
    ${If} ${FileExists} "$0\BB-AION 2 Stats.exe"
      ${If} ${FileExists} "$0\resources\install-origin.txt"
        FileOpen $1 "$0\resources\install-origin.txt" r
        FileRead $1 $bbLineage
        FileClose $1
      ${Else}
        ReadRegStr $bbLineage HKCU "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
      ${EndIf}
    ${EndIf}
  ${EndIf}
  ClearErrors
!macroend

!macro customInstall
  ${If} $bbLineage == ""
    StrCpy $bbLineage "fresh"
  ${EndIf}
  StrCpy $2 $bbLineage 1
  ${If} $2 != "@"
    System::Call 'kernel32::GetTickCount() i.r2'
    StrCpy $bbLineage "@$bbLineage|$2"
  ${EndIf}
  FileOpen $1 "$INSTDIR\resources\install-origin.txt" w
  FileWrite $1 "$bbLineage"
  FileClose $1
!macroend
