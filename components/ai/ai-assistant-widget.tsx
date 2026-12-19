"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles, X, Send, Loader2, Bot, Plus, Maximize2, History, Trash2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAiChat } from "@/hooks/use-ai-chat";
import { AiMessageBubble } from "@/components/ai/ai-message-bubble";
import { APP_ROUTES } from "@/lib/routes";

const QUICK_PROMPTS = [
  "What are today's sales?",
  "Show low stock items",
  "Who has pending udhar?",
  "Summarize this month's expenses",
];

const WELCOME_MSG = {
  role: "assistant" as const,
  content:
    "Hi! I am Hisab AI. Ask me about your store's sales, low stock, customer khata, expenses, or how to use any feature.",
};

export function AiAssistantWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [showHistory, setShowHistory] = React.useState(false);
  const [input, setInput] = React.useState("");
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const {
    canUseAi,
    threads,
    activeThread,
    loading,
    loadingThreads,
    selectThread,
    createNewChat,
    deleteThread,
    sendMessage,
  } = useAiChat({ loadThreads: open });

  const messages = activeThread?.messages?.length
    ? activeThread.messages
    : [WELCOME_MSG];

  React.useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, open, loading]);

  const isHiddenPage =
    pathname?.startsWith(APP_ROUTES.BILLING) ||
    pathname?.startsWith(APP_ROUTES.AI_ASSISTANT);

  if (!canUseAi || isHiddenPage) return null;

  const handleSubmit = (text: string) => {
    if (!text.trim() || loading) return;
    setInput("");
    sendMessage(text);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 hidden lg:block print:hidden">
      {open ? (
        <div className="flex h-[480px] w-[350px] sm:w-[390px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          <div className="flex items-center justify-between border-b border-border bg-primary/5 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Hisab AI</p>
                <p className="text-[10px] text-muted-foreground">
                  Scoped to your store data only
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                title="Chat history"
                className={`cursor-pointer rounded-md p-1.5 hover:bg-muted ${
                  showHistory ? "bg-muted text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <History className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  createNewChat();
                  setShowHistory(false);
                }}
                title="New chat"
                className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push(APP_ROUTES.AI_ASSISTANT);
                }}
                title="Open full page"
                className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showHistory ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-border/60">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Recent Chats (Saved in DB)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    createNewChat();
                    setShowHistory(false);
                  }}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  + New Chat
                </button>
              </div>
              {loadingThreads ? (
                <div className="flex items-center gap-2 py-6 justify-center text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading history...
                </div>
              ) : (
                threads.map((t) => {
                  const isActive = t.id === activeThread?.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        selectThread(t.id);
                        setShowHistory(false);
                      }}
                      className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                        isActive
                          ? "bg-primary/10 font-semibold text-primary"
                          : "text-foreground/80 hover:bg-muted"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                        <span className="truncate">{t.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteThread(t.id);
                        }}
                        title="Delete chat"
                        className="cursor-pointer rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              <div
                ref={scrollRef}
                className="flex-1 space-y-3 overflow-y-auto p-3"
              >
                {messages.map((m, idx) => (
                  <AiMessageBubble key={idx} message={m} variant="compact" />
                ))}

                {loading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Checking your store data...</span>
                    </div>
                  </div>
                )}
              </div>

              {!activeThread?.messages.length && !loading && (
                <div className="flex flex-wrap gap-1.5 border-t border-border/60 bg-muted/20 px-3 py-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSubmit(q)}
                      className="cursor-pointer rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-foreground hover:bg-accent"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit(input);
                }}
                className="flex items-center gap-2 border-t border-border bg-card p-2.5"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about sales, stock, khata..."
                  className="h-9 text-xs"
                  disabled={loading}
                  maxLength={1000}
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={loading || !input.trim()}
                  className="h-9 w-9 shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </>
          )}
        </div>
      ) : (
        <Button
          type="button"
          onClick={() => setOpen(true)}
          className="h-11 gap-2 rounded-full px-4 shadow-lg"
        >
          <Sparkles className="h-4 w-4" />
          <span className="text-xs font-semibold">Ask Hisab AI</span>
        </Button>
      )}
    </div>
  );
}
