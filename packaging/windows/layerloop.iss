; LayerLoop: the Windows installer, made by Inno Setup from PyInstaller's dist\LayerLoop\.
;
; The release workflow runs it as: iscc /DAppVersion=1.0.0 packaging\windows\layerloop.iss
; It installs into Program Files (or the user's own folder, if they choose), adds LayerLoop to
; the Start menu, and has an uninstaller. Saves live in the user's app data folder, so they
; stay when the app is updated or removed. Setup speaks English or Hebrew, chosen by the Windows
; display language (Hebrew.isl comes with Inno Setup 6).

#ifndef AppVersion
  #define AppVersion "1.1.0"
#endif

[Setup]
; The same id in every version, so a new installer updates the installed app in place.
AppId={{B0ED7EFD-44A2-42BF-ADEC-5D9FBA6A710F}
AppName=LayerLoop
AppVersion={#AppVersion}
AppVerName=LayerLoop {#AppVersion}
AppPublisher=NM Dev
AppPublisherURL=https://nitzanm23.github.io/layerloop/
AppSupportURL=https://github.com/nitzanm23/layerloop/issues
DefaultDirName={autopf}\LayerLoop
DefaultGroupName=LayerLoop
DisableProgramGroupPage=yes
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\..\installers
OutputBaseFilename=LayerLoop-Windows-Setup
SetupIconFile=..\icons\layerloop.ico
UninstallDisplayIcon={app}\LayerLoop.exe
LicenseFile=..\..\LICENSE
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "hebrew"; MessagesFile: "compiler:Languages\Hebrew.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\..\dist\LayerLoop\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\LayerLoop"; Filename: "{app}\LayerLoop.exe"
Name: "{autodesktop}\LayerLoop"; Filename: "{app}\LayerLoop.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\LayerLoop.exe"; Description: "{cm:LaunchProgram,LayerLoop}"; Flags: nowait postinstall skipifsilent
