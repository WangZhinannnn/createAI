import axios from 'axios';

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      getCozeConfig: () => Promise<{
        hasToken: boolean;
        configPath: string;
        botHomework: string;
        workflowGrading: string;
        botComment: string;
      }>;
      reloadConfig: () => Promise<{ ok: boolean; configPath: string }>;
      openConfigFolder: () => Promise<{ ok: boolean; path?: string }>;
      cozeRequest: (req: {
        method?: string;
        pathname: string;
        query?: Record<string, unknown>;
        headers?: Record<string, string>;
        body?: unknown;
        timeout?: number;
      }) => Promise<{ status: number; data: unknown }>;
      cozeUpload: (payload: {
        fileName: string;
        mimeType: string;
        buffer: ArrayBuffer | Uint8Array;
      }) => Promise<{ status: number; data: unknown }>;
    };
  }
}

const IS_ELECTRON =
  typeof window !== 'undefined' && !!window.electronAPI?.isElectron;

const TOKEN = import.meta.env.VITE_COZE_TOKEN as string;
const BASE = '/coze-api';
const LONG_TIMEOUT = 310000;

const http = axios.create({
  baseURL: BASE,
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json',
  },
  timeout: LONG_TIMEOUT,
});

// 统一请求入口：Electron 走 IPC，浏览器走 axios
async function apiRequest<T = unknown>(config: {
  method: 'GET' | 'POST';
  path: string;
  query?: Record<string, unknown>;
  body?: unknown;
  timeout?: number;
}): Promise<T> {
  const { method, path, query, body, timeout = LONG_TIMEOUT } = config;
  if (IS_ELECTRON) {
    const resp = await window.electronAPI!.cozeRequest({
      method,
      pathname: path,
      query,
      body,
      timeout,
    });
    if (resp.status < 200 || resp.status >= 300) {
      throw new Error(
        `HTTP ${resp.status}: ${
          typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data)
        }`
      );
    }
    return resp.data as T;
  }
  // 浏览器模式（dev server 下）
  if (method === 'GET') {
    const res = await http.get(path, { params: query, timeout });
    return res.data as T;
  }
  const res = await http.post(path, body, { timeout });
  return res.data as T;
}

export interface ChatCreateResp {
  conversation_id: string;
  id: string;
  status: string;
}

export interface ChatMessage {
  role: string;
  type: string;
  content: string;
  content_type: string;
}

function extractJson(raw: string): string {
  let s = (raw || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  return s;
}

export async function chatWithBot<T = unknown>(
  botId: string,
  userText: string,
  userId = 'teacher_demo'
): Promise<T> {
  console.log('[Coze] chatWithBot request:', { botId, userText });
  const createRes = await apiRequest<{ code?: number; msg?: string; data?: ChatCreateResp }>({
    method: 'POST',
    path: '/v3/chat',
    body: {
      bot_id: botId,
      user_id: userId,
      stream: false,
      auto_save_history: true,
      additional_messages: [
        {
          role: 'user',
          type: 'question',
          content: userText,
          content_type: 'text',
        },
      ],
    },
  });
  const data = createRes?.data;
  if (!data) throw new Error(createRes?.msg || 'Coze chat create failed');

  const { conversation_id, id: chat_id } = data;

  let status = data.status || 'in_progress';
  let attempts = 0;
  const MAX_ATTEMPTS = 120;
  const POLL_INTERVAL = 2000;
  while (status === 'in_progress' || status === 'created') {
    if (attempts++ > MAX_ATTEMPTS) {
      throw new Error(
        `Coze 响应超时（已等待 ${(MAX_ATTEMPTS * POLL_INTERVAL) / 1000}s）。可能是模型在排队，请稍后重试或减少题量。`
      );
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL));
    const poll = await apiRequest<{
      data?: { status: string; last_error?: { msg: string } };
    }>({
      method: 'GET',
      path: '/v3/chat/retrieve',
      query: { conversation_id, chat_id },
    });
    status = poll?.data?.status || status;
    if (attempts % 5 === 0) {
      console.log(`[Coze] chat polling #${attempts} status=${status}`);
    }
    if (status === 'failed') {
      throw new Error(poll?.data?.last_error?.msg || 'Coze chat failed');
    }
  }
  console.log(`[Coze] chat completed after ${attempts} polls, status=${status}`);

  const msgRes = await apiRequest<{ data?: ChatMessage[] }>({
    method: 'GET',
    path: '/v3/chat/message/list',
    query: { conversation_id, chat_id },
  });
  const messages = (msgRes?.data || []) as ChatMessage[];
  const answer = messages.find(
    (m) => m.role === 'assistant' && m.type === 'answer'
  );
  if (!answer) throw new Error('未获取到助手回复');

  const cleaned = extractJson(answer.content);
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return cleaned as unknown as T;
  }
}

export async function runWorkflow<T = unknown>(
  workflowId: string,
  parameters: Record<string, unknown>
): Promise<T> {
  console.log('[Coze] runWorkflow request:', {
    workflow_id: workflowId,
    parameters,
  });
  const startedAt = Date.now();
  const resp = await apiRequest<{ code?: number; msg?: string; detail?: unknown; data?: unknown }>({
    method: 'POST',
    path: '/v1/workflow/run',
    body: { workflow_id: workflowId, parameters },
    timeout: LONG_TIMEOUT,
  });
  console.log(
    `[Coze] runWorkflow response (${((Date.now() - startedAt) / 1000).toFixed(1)}s):`,
    resp
  );
  if (resp?.code !== 0) {
    const detail = resp?.detail ? ` [${JSON.stringify(resp.detail)}]` : '';
    throw new Error(
      `(code=${resp?.code}) ${resp?.msg || 'Workflow run failed'}${detail}`
    );
  }
  const raw = resp.data;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }
  return raw as T;
}

export async function uploadFile(file: File): Promise<string> {
  if (IS_ELECTRON) {
    const arrayBuf = await file.arrayBuffer();
    // 用 Uint8Array 走 IPC，结构化克隆最稳（ArrayBuffer 在某些 Electron 版本会被当成空对象）
    const bytes = new Uint8Array(arrayBuf);
    const resp = await window.electronAPI!.cozeUpload({
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      buffer: bytes,
    });
    const d = resp.data as { code?: number; msg?: string; data?: { id: string } };
    if (d?.code !== 0) {
      throw new Error(d?.msg || '文件上传失败');
    }
    return d.data!.id;
  }
  const form = new FormData();
  form.append('file', file);
  const res = await axios.post(`${BASE}/v1/files/upload`, form, {
    headers: { Authorization: `Bearer ${TOKEN}` },
    timeout: 60000,
  });
  if (res.data?.code !== 0) {
    throw new Error(res.data?.msg || '文件上传失败');
  }
  return res.data?.data?.id as string;
}

export const COZE_IDS = {
  homework: import.meta.env.VITE_BOT_HOMEWORK_ID as string,
  grading: import.meta.env.VITE_WORKFLOW_GRADING_ID as string,
  comment: import.meta.env.VITE_BOT_COMMENT_ID as string,
};

// Electron 环境下，用主进程配置覆盖 Bot ID
if (IS_ELECTRON) {
  window.electronAPI!.getCozeConfig().then((cfg) => {
    if (cfg.botHomework) COZE_IDS.homework = cfg.botHomework;
    if (cfg.workflowGrading) COZE_IDS.grading = cfg.workflowGrading;
    if (cfg.botComment) COZE_IDS.comment = cfg.botComment;
    if (!cfg.hasToken) {
      console.warn(
        '[Coze] Token 未配置或格式错误，配置文件路径：',
        cfg.configPath
      );
    }
  });
}
