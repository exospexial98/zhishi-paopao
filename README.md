# 🏃 知识跑跑赛 —— 多人实时答题跑步比赛

全班同学用手机、平板或电脑同时答题，每答对一题，自己的卡通角色就在大屏幕的跑道上向前跑一步！

- **后端**：Node.js + Express + Socket.IO（WebSocket 实时同步）
- **数据库**：内置 JSON 文件数据库（`data/rooms.json`），每 3 秒自动保存；服务器重启后房间和比赛进度都会保留
- **前端**：纯 HTML / CSS / JavaScript，原创 SVG 卡通角色，Web Audio 合成音乐与音效（不需要任何图片或音频文件）
- **不需要** Firebase、Supabase 或任何第三方账号

---

## 一、文件结构

```
zhishi-paopao/
├── server.js              # 后端：房间、计分、排名、断线重连、Excel、二维码
├── sample-questions.js    # 题库：Sejarah T4 Bab 1（Percubaan SPM 2023 + OBJ T4 Bab 1，共 50 题）
├── package.json
├── 启动游戏.bat            # Windows 一键启动
├── 启动游戏.command        # Mac 一键启动
├── Dockerfile / render.yaml
├── data/                  # 自动产生：rooms.json（比赛数据）
└── public/
    ├── index.html         # 首页（老师 / 学生入口）
    ├── host.html          # 老师端（大厅、题目编辑、大屏幕、领奖台）
    ├── play.html          # 学生端
    ├── css/style.css
    └── js/common.js · host.js · play.js
```

---

## 二、最快的用法：在教室电脑上运行（同一个 WiFi）

适合：学生的手机 / 平板和老师的电脑连接**同一个 WiFi**。

1. 安装 **Node.js 18 或以上**：到 <https://nodejs.org> 下载 “LTS” 版本，一直按“下一步”安装。
2. 解压本压缩包。
3. 启动：
   - **Windows**：双击 `启动游戏.bat`
   - **Mac**：双击 `启动游戏.command`（第一次若被拦截：右键 → 打开）
   - 或在终端机输入：`npm install` 然后 `npm start`
4. 浏览器会自动打开老师端 `http://localhost:3000/host.html`。按 **“创建新房间”**。
5. 把画面投影到大屏幕，学生用手机**扫二维码**，或打开二维码下面显示的网址（例如 `http://192.168.1.23:3000`）。

> 💡 Windows 第一次运行时如果弹出“防火墙”提示，请勾选“专用网络”并按“允许访问”，否则学生连不进来。
> 💡 学校 WiFi 若开启了“设备隔离”（AP Isolation），学生会连不上老师电脑，此时请改用第三部分的“部署到网上”。

---

## 三、部署到网上（学生用自己的流量也能进入）

### 方法 A：Render（免费，最简单）

1. 注册 <https://github.com>，新建一个仓库，把整个 `zhishi-paopao` 文件夹上传（不要上传 `node_modules`）。
2. 注册 <https://render.com> → **New +** → **Web Service** → 选择刚才的仓库。
3. 填写：
   - Runtime：`Node`
   - Build Command：`npm install`
   - Start Command：`npm start`
   - Instance Type：`Free`
4. 按 **Create Web Service**，等 2–3 分钟，得到网址，例如 `https://zhishi-paopao.onrender.com`。
5. （建议）在 **Environment** 加入 `PUBLIC_URL = https://zhishi-paopao.onrender.com`，二维码就会使用这个网址。
6. 老师打开 `https://你的网址/host.html`，学生扫码即可。

> ⚠️ Render 免费版闲置 15 分钟会“睡觉”，上课前请先打开一次网址把它叫醒（约 30–60 秒）。
> ⚠️ 免费版重新部署或睡醒后 `data/` 会被清空（只影响旧房间）。需要长期保存可升级并加 Persistent Disk，挂载到 `/var/data`，再设定 `DATA_DIR=/var/data`。
> 本包已附 `render.yaml`，也可以用 Render 的 **Blueprint** 一键部署。

### 方法 B：Railway / Zeabur / Fly.io 等

这些平台都能直接识别 Node.js 项目：连接 GitHub 仓库 → 自动执行 `npm install` 与 `npm start`。平台会提供 `PORT` 环境变量，程序会自动使用。记得设定 `PUBLIC_URL`。

### 方法 C：自己的云服务器（VPS）

```bash
# Ubuntu 例子
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx
cd /opt && sudo unzip zhishi-paopao.zip && cd zhishi-paopao
npm install --omit=dev
sudo npm i -g pm2
PUBLIC_URL=https://game.你的域名.com pm2 start server.js --name zhishi-paopao
pm2 save && pm2 startup
```

Nginx 设定（**必须**包含 WebSocket 的 Upgrade 设定）：

```nginx
server {
  listen 80;
  server_name game.你的域名.com;
  client_max_body_size 20m;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 86400;
  }
}
```

然后用 `sudo certbot --nginx` 申请免费 HTTPS 证书。

### 方法 D：Docker

```bash
docker build -t zhishi-paopao .
docker run -d -p 3000:3000 -v $(pwd)/data:/app/data -e PUBLIC_URL=https://你的网址 zhishi-paopao
```

### 环境变量

| 变量 | 说明 | 默认 |
|---|---|---|
| `PORT` | 服务器端口 | `3000` |
| `PUBLIC_URL` | 二维码使用的公开网址（不加结尾 `/`） | 自动判断 |
| `DATA_DIR` | 比赛数据保存位置 | `./data` |

---

## 四、数据库说明

本游戏使用**内置 JSON 文件数据库**，不需要安装任何数据库软件：

- 所有房间、题目、学生进度、每一次作答都保存在 `data/rooms.json`
- 比赛进行时每 3 秒自动保存一次；关闭服务器（Ctrl+C）时会立即保存
- 服务器意外重启后：房间自动恢复，进行中的比赛会变成“暂停”，老师按“继续”即可
- 房间闲置 24 小时后自动清除
- 老师的题库另外保存在老师电脑浏览器里（“我的题库”），下次创建房间自动载入；也可以 **导出 / 导入 JSON** 备份

一台普通云主机（1 核 1GB）就能轻松支持多个班级、每班 40 人以上同时比赛。

---

## 五、老师使用流程

1. **创建新房间** → 自动产生 6 位房间号码 + 二维码
2. **题目**：新增 / 编辑 ✏️ / 删除 🗑 / 上移 ⬆；支持
   - 🔤 选择题（2–4 个选项）
   - ✅ 判断题（对 / 错）
   - 🖼 图片题（上传图片，会自动压缩）
   - 📚 一键载入 Sejarah T4 Bab 1 题库（50 题）；⬇⬆ 导出 / 导入题库
   - 判断题可以用自定义的两个答案，例如 Betul / Salah（在题库 JSON 的 options 里填写）
3. **比赛设定**
   - ⏱ **限时赛**：3 / 5 / 10 分钟或自定义；时间到时答对最多者获胜
   - 🏁 **终点赛**：答对 N 题到达终点（另设最长时间）；全部同学到达终点或时间到时结束
4. 学生加入后按 **🏁 开始比赛** → 3-2-1 倒数 → 大屏幕实时跑步
5. 比赛中可 **⏸ 暂停 / ▶ 继续 / ⏹ 结束**，开关 🎵 背景音乐，⛶ 全屏
6. 结束后：🥇🥈🥉 领奖台、彩带烟花、全部排名、**每题答题情况**、**📊 下载 Excel 成绩报告**（三个工作表：成绩排名、题目分析、答题明细）
7. **🔁 重新比赛**：保留同学和题目，立即再来一局

> 🤖 **测试机器人**：在大厅按 “+10 测试机器人”，可模拟 40 人同时比赛，方便课前测试大屏幕。正式上课前按“移除机器人”。
> 老师刷新页面或换浏览器标签，都会自动回到原来的房间。

## 六、学生使用流程

1. 扫码（或打开网址输入房间号码）
2. 输入名字，选择喜欢的角色（12 个原创角色）→ **出发！**
3. 比赛开始后自己按速度答题，不用等其他同学；答完立即下一题
4. 答对：角色跑一步；连续答对 3 题 🔥 火焰加速特效；连续答对 5 题 🌈 彩虹特效 + 鼓励音效（特效**不会**额外加距离）
5. 答错：留在原地，并显示正确答案
6. 画面上方随时看到 **排名、答对、答错、剩余时间** 和自己在跑道上的位置
7. 网络断线会自动重连，**进度完全保留**；关掉浏览器再打开同一网址也会回到比赛

## 七、比赛规则（程序实现）

- 每位学生的题目顺序随机打乱
- 正确答案只保存在服务器，学生端无法偷看
- 排名：答对题数多者优先；相同时，**较早达到该题数（用时较短）**者优先
- 限时赛中，学生答完全部题目即完成，等待比赛结束

## 八、常见问题

- **学生扫码打不开？** 确认同一 WiFi、防火墙已允许；或改用网上部署。
- **二维码网址是 localhost？** 老师电脑找不到局域网地址，请检查 WiFi，或设定 `PUBLIC_URL`。
- **没有声音？** 浏览器需要先点一下画面才能播放声音；检查右上角 🔊 / 🎵 按钮。
- **最多几人？** 每个房间上限 100 人；大屏幕超过 20 人会自动分成两条大跑道。
