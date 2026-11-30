import type { AiReportState, Attempt, Result, ResultSummary, SectionProgress, User } from './types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Could not reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? `Request failed (${res.status})`, e?.details);
  }
  return data as T;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  studentClass: number;
  age?: number;
  gender?: string;
  school?: string;
}

export const api = {
  me: () => request<{ user: User }>('GET', '/auth/me'),
  login: (email: string, password: string) => request<{ user: User }>('POST', '/auth/login', { email, password }),
  register: (input: RegisterInput) => request<{ user: User }>('POST', '/auth/register', input),
  logout: () => request<void>('POST', '/auth/logout'),

  startAttempt: () => request<{ attempt: Attempt }>('POST', '/attempts'),
  currentAttempt: () => request<{ attempt: Attempt | null }>('GET', '/attempts/current'),
  getAttempt: (id: string) => request<{ attempt: Attempt }>('GET', `/attempts/${id}`),
  saveSection: (id: string, index: number, answers: { questionId: string; optionIds?: string[]; value?: number }[]) =>
    request<{ progress: SectionProgress }>('PUT', `/attempts/${id}/sections/${index}`, { answers }),
  submit: (id: string) => request<{ result: Result }>('POST', `/attempts/${id}/submit`),
  abandon: (id: string) => request<void>('DELETE', `/attempts/${id}`),

  results: () => request<{ results: ResultSummary[] }>('GET', '/results'),
  result: (attemptId: string) => request<{ result: Result }>('GET', `/results/${attemptId}`),
  aiReport: (attemptId: string) => request<{ aiReport: AiReportState }>('GET', `/results/${attemptId}/ai-report`),
  generateAiReport: (attemptId: string) => request<{ aiReport: AiReportState }>('POST', `/results/${attemptId}/ai-report`),
};
