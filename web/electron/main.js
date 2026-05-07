// Electron 主进程
// 职责：
// 1. 启动一个本地窗口加载打包好的前端
// 2. 所有对 Coze 的 HTTP 请求都通过 IPC 走主进程，彻底绕开浏览器跨域和 file:// 协议问题
const { app, BrowserWindow, ipcMain, net } = require('electron');
const path = require('path');
const https = require('https');
const fs = require('fs');

// 统一应用名
app.setName('智慧作业助手');

// ============== 配置加载 ==============
// 优先级：
// 1. electron/secrets.js（本地开发打包用，已被 .gitignore 排除，不会提交到仓库）
// 2. 环境变量（GitHub Actions 或手动 build 时通过 env 注入）
// 3. 报错提示
function loadConfig() {
  const cfg = {
    VITE_COZE_TOKEN: '',
    VITE_BOT_HOMEWORK_ID: '',
    VITE_WORKFLOW_GRADING_ID: '',
    VITE_BOT_COMMENT_ID: '',
  };
  try {
    const secretsPath = path.join(__dirname, 'secrets.js');
    if (fs.existsSync(secretsPath)) {
      Object.assign(cfg, require(secretsPath));
      console.log('[Config] loaded from electron/secrets.js');
    }
  } catch (e) {
    console.warn('[Config] 读取 secrets.js 失败', e);
  }
  for (const k of Object.keys(cfg)) {
    if (!cfg[k] && process.env[k]) cfg[k] = process.env[k];
  }
  if (!cfg.VITE_COZE_TOKEN) {
    console.warn('[Config] 未找到 Coze Token。请创建 electron/secrets.js 或注入环境变量。');
  }
  return cfg;
}

const CONFIG = loadConfig();

// ============== 主窗口 ==============
function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: '智慧作业助手',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  } else {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  }
  return win;
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ============== IPC：向前端提供 Bot ID ==============
ipcMain.handle('get-coze-config', () => ({
  hasToken: true,
  botHomework: CONFIG.VITE_BOT_HOMEWORK_ID,
  workflowGrading: CONFIG.VITE_WORKFLOW_GRADING_ID,
  botComment: CONFIG.VITE_BOT_COMMENT_ID,
}));

// ============== IPC：代替 axios 发送 Coze API 请求 ==============
ipcMain.handle('coze-request', async (_evt, req) => {
  const { method = 'GET', pathname, query, headers = {}, body, timeout = 310000 } = req;

  const url = new URL('https://api.coze.cn' + pathname);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.append(k, String(v));
    });
  }

  return new Promise((resolve, reject) => {
    const request = net.request({
      method,
      url: url.toString(),
    });

    request.setHeader('Authorization', `Bearer ${CONFIG.VITE_COZE_TOKEN}`);
    // 默认 JSON
    if (!headers['Content-Type'] && body && !req.isFormData) {
      request.setHeader('Content-Type', 'application/json');
    }
    Object.entries(headers).forEach(([k, v]) => {
      if (k.toLowerCase() !== 'authorization') request.setHeader(k, String(v));
    });

    const timer = setTimeout(() => {
      try { request.abort(); } catch (_) { /* noop */ }
      reject(new Error(`请求超时（${Math.round(timeout / 1000)}s）`));
    }, timeout);

    request.on('response', (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => {
        clearTimeout(timer);
        const raw = Buffer.concat(chunks).toString('utf-8');
        let data;
        try { data = JSON.parse(raw); } catch { data = raw; }
        resolve({ status: response.statusCode, data });
      });
      response.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    request.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    if (body && !req.isFormData) {
      request.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    request.end();
  });
});

// ============== IPC：上传文件到 Coze（用 Node 原生 https，避免 Electron net 的 Buffer 参数坑）==============
ipcMain.handle('coze-upload', async (_evt, { fileName, mimeType, buffer }) => {
  // IPC 传过来的 buffer 可能是 Uint8Array / ArrayBuffer / Buffer，统一成 Buffer
  let fileBuffer;
  if (Buffer.isBuffer(buffer)) {
    fileBuffer = buffer;
  } else if (buffer instanceof Uint8Array) {
    fileBuffer = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  } else if (buffer instanceof ArrayBuffer) {
    fileBuffer = Buffer.from(buffer);
  } else if (buffer && typeof buffer === 'object' && buffer.data) {
    fileBuffer = Buffer.from(buffer.data);
  } else {
    throw new Error(`上传数据格式不支持：${Object.prototype.toString.call(buffer)}`);
  }

  if (fileBuffer.length === 0) {
    throw new Error('上传失败：文件内容为空');
  }

  const boundary = '----ElectronBoundary' + Date.now() + Math.random().toString(36).slice(2);
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${encodeURIComponent(fileName)}"\r\n` +
      `Content-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`,
    'utf-8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf-8');
  const bodyBuffer = Buffer.concat([head, fileBuffer, tail]);

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        method: 'POST',
        hostname: 'api.coze.cn',
        path: '/v1/files/upload',
        headers: {
          Authorization: `Bearer ${CONFIG.VITE_COZE_TOKEN}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': bodyBuffer.length,
        },
      },
      (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          clearTimeout(timer);
          const raw = Buffer.concat(chunks).toString('utf-8');
          let data;
          try { data = JSON.parse(raw); } catch { data = raw; }
          resolve({ status: response.statusCode, data });
        });
        response.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      }
    );

    const timer = setTimeout(() => {
      try { req.destroy(new Error('文件上传超时（60s）')); } catch (_) { /* noop */ }
      reject(new Error('文件上传超时（60s）'));
    }, 60000);

    req.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    req.write(bodyBuffer);
    req.end();
  });
});
