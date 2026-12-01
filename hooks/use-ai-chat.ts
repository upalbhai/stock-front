"use client";

import * as React from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useFeature } from "@/hooks/useFeature";
import { aiService, AiChatMessage } from "@/services/ai.service";
import { unwrapApiData } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/error";

export type LocalChatThread = {
  id: string;
  isPersisted: boolean;
  messagesLoaded: boolean;
  title: string;
  updatedAt: number;
  messages: AiChatMessage[];
};

const MAX_THREADS = 15;
const MAX_MESSAGES = 40;
const MAX_CONTEXT_HISTORY = 6;

function createDraftThread(): LocalChatThread {
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    isPersisted: false,
    messagesLoaded: true,
    title: "New Chat",
    updatedAt: Date.now(),
    messages: [],
  };
}

export function useAiChat({ loadThreads = false }: { loadThreads?: boolean } = {}) {
  const { token, user } = useAuth();
  const hasAiFeature = useFeature("ai_assistant");

  const [threads, setThreads] = React.useState<LocalChatThread[]>(() => [
    createDraftThread(),
  ]);
  const [activeId, setActiveId] = React.useState<string>(() => threads[0].id);
  const [loading, setLoading] = React.useState(false);
  const [loadingThreads, setLoadingThreads] = React.useState(loadThreads);

  const canUseAi = Boolean(token && user?.businessId && hasAiFeature);

  // Load thread summaries + latest active thread messages on mount when requested
  React.useEffect(() => {
    if (!loadThreads || !canUseAi) {
      setLoadingThreads(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await aiService.listThreads(token);
        if (cancelled || "queued" in res) return;

        const data = unwrapApiData<{
          threads?: Array<{ _id: string; title: string; updatedAt: string }>;
          activeThread?: {
            _id: string;
            title: string;
            updatedAt: string;
            messages: AiChatMessage[];
          } | null;
        }>(res);

        const summaries = data?.threads || [];
        if (summaries.length === 0) {
          const draft = createDraftThread();
          setThreads([draft]);
          setActiveId(draft.id);
          return;
        }

        const active = data?.activeThread;
        const mapped: LocalChatThread[] = summaries.slice(0, MAX_THREADS).map((s) => {
          const isInitialActive = active && active._id === s._id;
          return {
            id: s._id,
            isPersisted: true,
            messagesLoaded: Boolean(isInitialActive),
            title: s.title || "Chat",
            updatedAt: new Date(s.updatedAt).getTime(),
            messages: isInitialActive && Array.isArray(active.messages) ? active.messages : [],
          };
        });

        setThreads(mapped);
        setActiveId(mapped[0].id);
      } catch {
        const draft = createDraftThread();
        setThreads([draft]);
        setActiveId(draft.id);
      } finally {
        if (!cancelled) setLoadingThreads(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadThreads, canUseAi, token]);

  const activeThread = React.useMemo(
    () => threads.find((t) => t.id === activeId) || threads[0],
    [threads, activeId]
  );

  // Lazy-fetch thread messages only when selecting an uncached persisted thread
  const selectThread = React.useCallback(
    async (threadId: string) => {
      setActiveId(threadId);
      const target = threads.find((t) => t.id === threadId);
      if (!target || !target.isPersisted || target.messagesLoaded || !token) return;

      try {
        const res = await aiService.getThread(threadId, token);
        if ("queued" in res) return;
        const data = unwrapApiData<{ thread?: { messages?: AiChatMessage[] } }>(res);
        const loadedMessages = Array.isArray(data?.thread?.messages)
          ? data.thread.messages
          : [];

        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? { ...t, messagesLoaded: true, messages: loadedMessages }
              : t
          )
        );
      } catch {
        // leave current state if transient error
      }
    },
    [threads, token]
  );

  const createNewChat = React.useCallback(() => {
    setThreads((prev) => {
      const existingEmpty = prev.find((t) => !t.isPersisted && t.messages.length === 0);
      if (existingEmpty) {
        setActiveId(existingEmpty.id);
        return prev;
      }
      const draft = createDraftThread();
      setActiveId(draft.id);
      return [draft, ...prev].slice(0, MAX_THREADS);
    });
  }, []);

  const deleteThread = React.useCallback(
    (threadId: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (target?.isPersisted && token) {
        aiService.deleteThread(threadId, token).catch(() => {});
      }

      setThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== threadId);
        if (remaining.length === 0) {
          const draft = createDraftThread();
          setActiveId(draft.id);
          return [draft];
        }
        if (activeId === threadId) {
          selectThread(remaining[0].id);
        }
        return remaining;
      });
    },
    [threads, token, activeId, selectThread]
  );

  const resetActiveWidgetChat = React.useCallback(() => {
    const draft = createDraftThread();
    setThreads([draft]);
    setActiveId(draft.id);
  }, []);

  const sendMessage = React.useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading || !activeThread || !token) return;

      const currentThreadId = activeThread.id;
      const persistedThreadId = activeThread.isPersisted ? activeThread.id : undefined;
      const historyToSend = activeThread.messages.slice(-MAX_CONTEXT_HISTORY);

      setThreads((prev) =>
        prev.map((t) =>
          t.id === currentThreadId
            ? {
                ...t,
                title:
                  t.messages.length === 0
                    ? trimmed.slice(0, 36) + (trimmed.length > 36 ? "…" : "")
                    : t.title,
                updatedAt: Date.now(),
                messages: [
                  ...t.messages,
                  { role: "user" as const, content: trimmed },
                ].slice(-MAX_MESSAGES),
              }
            : t
        )
      );
      setLoading(true);

      try {
        const res = await aiService.chat(
          {
            message: trimmed,
            history: historyToSend,
            threadId: persistedThreadId,
          },
          token
        );
        if ("queued" in res) return;
        const payload = unwrapApiData<{
          reply?: string;
          threadId?: string;
          title?: string;
        }>(res);
        const reply =
          payload?.reply || "I couldn't generate a response. Please try again.";
        const serverThreadId = payload?.threadId || currentThreadId;

        setThreads((prev) =>
          prev
            .map((t) =>
              t.id === currentThreadId
                ? {
                    ...t,
                    id: serverThreadId,
                    isPersisted: Boolean(payload?.threadId) || t.isPersisted,
                    messagesLoaded: true,
                    title: payload?.title || t.title,
                    updatedAt: Date.now(),
                    messages: [
                      ...t.messages,
                      { role: "assistant" as const, content: reply },
                    ].slice(-MAX_MESSAGES),
                  }
                : t
            )
            .slice(0, MAX_THREADS)
        );
        if (serverThreadId !== currentThreadId) {
          setActiveId(serverThreadId);
        }
      } catch (err) {
        const errMsg = `Sorry, I could not complete that request: ${getErrorMessage(err)}`;
        setThreads((prev) =>
          prev.map((t) =>
            t.id === currentThreadId
              ? {
                  ...t,
                  updatedAt: Date.now(),
                  messages: [
                    ...t.messages,
                    { role: "assistant" as const, content: errMsg },
                  ].slice(-MAX_MESSAGES),
                }
              : t
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [loading, activeThread, token]
  );

  return {
    canUseAi,
    hasAiFeature,
    threads,
    activeThread,
    loading,
    loadingThreads,
    selectThread,
    createNewChat,
    deleteThread,
    resetActiveWidgetChat,
    sendMessage,
  };
}
