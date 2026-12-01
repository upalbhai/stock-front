"use client";

import * as React from "react";
import { Bot, Check, Copy } from "lucide-react";
import { AiChatMessage } from "@/services/ai.service";
import { toast } from "react-hot-toast";

type AiMessageBubbleProps = {
  message: AiChatMessage;
  variant?: "compact" | "full";
};

export const AiMessageBubble = React.memo(function AiMessageBubble({
  message,
  variant = "full",
}: AiMessageBubbleProps) {
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === "user";

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success("Copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard unavailability
    }
  }, [message.content]);

  if (variant === "compact") {
    return (
      <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
        <div
          className={`max-w-[85%] whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-xl px-3 py-2 text-xs leading-relaxed ${
            isUser
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-muted/60 text-foreground"
          }`}
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Bot className="h-4 w-4" />
        </div>
      )}
      <div
        className={`group relative max-w-[82%] whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-muted/40 text-foreground"
        }`}
      >
        {message.content}
        {!isUser && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy answer"
            className="mt-2 flex cursor-pointer items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
});
