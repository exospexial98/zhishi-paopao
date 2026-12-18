#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "找不到 Node.js，请先到 https://nodejs.org 下载安装 LTS 版本。"
  open https://nodejs.org; read -p "按 Enter 关闭"; exit 1
fi
[ -d node_modules ] || { echo "第一次运行，正在安装组件..."; npm install --omit=dev; }
(sleep 2; open http://localhost:3000/host.html) &
node server.js
