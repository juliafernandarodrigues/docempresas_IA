@echo off
cd /d "%~dp0"
if not exist "node_modules" (
  echo Instalando dependencias na primeira execucao...
  call npm install
)
echo Iniciando DocPro Empresa...
call npx vite --open
pause
