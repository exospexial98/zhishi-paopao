@echo off
chcp 65001 >nul
title 知识跑跑赛
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 找不到 Node.js，请先到 https://nodejs.org 下载安装 LTS 版本，再重新双击本文件。
  start https://nodejs.org
  pause
  exit /b
)
if not exist node_modules (
  echo 第一次运行，正在安装需要的组件，请稍等...
  call npm install --omit=dev
)
start "" http://localhost:3000/host.html
node server.js
pause
