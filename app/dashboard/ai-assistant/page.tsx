"use client";

import * as React from "react";
import {
  Bot,
  Sparkles,
  Send,
  Plus,
  Trash2,
  Loader2,
  MessageSquare,
  Lock,
  PanelLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiChat } from "@/hooks/use-ai-chat";
import { AiMessageBubble } from "@/components/ai/ai-message-bubble";

const SUGGESTED_PROMPTS = [
  {
    title: "Today's Cash & UPI Sales",
    prompt: "What are today's sales broken down by cash, UPI, and card?",
  },
  {
    title: "Low Stock Alerts",
    prompt: "Which products are currently low on stock or out of stock?",
  },
  {
    title: "Top Selling Products",
    prompt: "Show my top-selling products over the last 7 days.",
  },
  {
    title: "Pending Customer Khata",
    prompt: "Who are the top customers with pending udhar balance?",
  },
  {
    title: "Monthly Expenses",
    prompt: "Summarize this month's expenses by category.",
  },
  {
    title: "Recent Orders",
    prompt: "Show my last 5 orders with their payment status.",
  },
];

export default function AiAssistantPage() {
  const [input, setInput] = React.useState("");
  const [showThreadsMobile, setShowThreadsMobile] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const {
    hasAiFeature,
    threads,
    activeThread,
    loading,
    loadingThreads,
    selectThread,
    createNewChat,
    deleteThread,
    sendMessage,
  } = useAiChat({ loadThreads: true });

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeThread?.messages.length, loading]);

  if (!hasAiFeature) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center p-6">
        <div className="max-w-md space-y-3 rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-foreground">
            Hisab AI Not Included
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Your current plan does not include{" "}
            <span className="font-semibold text-foreground">ai_assistant</span>.
            Upgrade to a plan with AI Business Assistant enabled to chat with
            your store data.
          </p>
        </div>
      </div>
    );
  }

  const handleSubmit = (text: string) => {
    if (!text.trim() || loading) return;
    setInput("");
    sendMessage(text);
  };

  return (
    <div className="flex h-[calc(100vh-7.5rem)] min-h-[520px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <aside
        className={`${
          showThreadsMobile
            ? "fixed inset-y-16 left-4 z-40 flex shadow-2xl"
            : "hidden"
        } w-64 shrink-0 flex-col border-r border-border bg-muted/30 md:flex`}
      >
        <div className="border-b border-border p-3">
          <Button
            type="button"
            onClick={() => {
              createNewChat();
              setShowThreadsMobile(false);
            }}
            className="h-9 w-full justify-start gap-2 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            New Chat
          </Button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {loadingThreads ? (
            <div className="flex items-center gap-2 px-3 py-4 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading chats...
            </div>
          ) : (
            threads.map((t) => {
              const isActive = t.id === activeThread?.id;
              return (
                <div
                  key={t.id}
                  onClick={() => {
                    selectThread(t.id);
                    setShowThreadsMobile(false);
                  }}
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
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

        <div className="border-t border-border p-3 text-[11px] text-muted-foreground">
          <p className="font-medium text-foreground/80">Saved in Database</p>
          <p>Keeps your latest 15 chats (30 days).</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowThreadsMobile((v) => !v)}
              className="cursor-pointer rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted md:hidden"
              title="Toggle chats"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Hisab AI</h1>
              <p className="text-[11px] text-muted-foreground">
                Ask about sales, cash/UPI, stock, khata, or how Mini Hisab works
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={createNewChat}
            className="h-8 gap-1 text-xs md:hidden"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </Button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
          {!activeThread || activeThread.messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="text-xl font-bold text-foreground">
                How can I help your store today?
              </h2>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                I answer using your live store records — sales, payment
                methods, low stock, customer udhar, expenses, and Mini Hisab guides.
              </p>

              <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleSubmit(item.prompt)}
                    className="cursor-pointer rounded-xl border border-border bg-muted/30 p-3 text-left transition-colors hover:bg-accent"
                  >
                    <p className="text-xs font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              {activeThread.messages.map((m, idx) => (
                <AiMessageBubble key={idx} message={m} variant="full" />
              ))}

              {loading && (
                <div className="flex justify-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking your store data...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-border bg-card p-3 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit(input);
            }}
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-border bg-background p-2 shadow-2xs focus-within:ring-2 focus-within:ring-ring"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(input);
                }
              }}
              placeholder="Message Hisab AI... (Shift+Enter for new line)"
              className="max-h-36 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
              disabled={loading}
              maxLength={1000}
            />
            <Button
              type="submit"
              size="icon"
              disabled={loading || !input.trim()}
              className="h-9 w-9 shrink-0 rounded-xl"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
