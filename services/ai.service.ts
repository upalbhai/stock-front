import { apiFetch } from "@/lib/api-client";

export type AiChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AiThreadSummary = {
  _id: string;
  title: string;
  updatedAt: string;
};

export type AiThread = AiThreadSummary & {
  messages: AiChatMessage[];
};

export type AiChatResponse = {
  reply: string;
  model: string;
  threadId: string;
  title: string;
};

export const aiService = {
  listThreads: (token?: string | null) =>
    apiFetch<{ threads: AiThreadSummary[]; activeThread: AiThread | null }>(
      "/ai/threads",
      { token }
    ),

  getThread: (id: string, token?: string | null) =>
    apiFetch<{ thread: AiThread }>(`/ai/threads/${id}`, { token }),

  deleteThread: (id: string, token?: string | null) =>
    apiFetch<{ message?: string }>(`/ai/threads/${id}`, {
      method: "DELETE",
      token,
    }),

  chat: (
    payload: { message: string; history?: AiChatMessage[]; threadId?: string },
    token?: string | null
  ) =>
    apiFetch<AiChatResponse>("/ai/chat", {
      method: "POST",
      body: payload,
      token,
    }),
};
