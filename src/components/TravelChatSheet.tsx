import { useState, useRef, useEffect } from "react";
import { X, Send, Loader2, Bot, User, Compass } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface TravelChatSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const TravelChatSheet = ({ open, onOpenChange }: TravelChatSheetProps) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Namaste! 🙏 I'm your Yatra Saathi AI assistant. Ask me anything about your trip — temple timings, food, crowd levels, safety tips, accommodation, or anything else!" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const plannerData = localStorage.getItem("plannerData");
      const tripContext = plannerData ? JSON.parse(plannerData) : null;
      const contextStr = tripContext?.destination
        ? `User is planning a trip to ${tripContext.destination}.`
        : "";

      const resp = await fetch(`${SUPABASE_URL}/functions/v1/travel-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
          tripContext: contextStr,
        }),
      });

      if (resp.status === 429) {
        toast({ title: "Rate limit reached", description: "Please wait a moment and try again.", variant: "destructive" });
        setIsLoading(false);
        return;
      }
      if (resp.status === 402) {
        toast({ title: "Credits needed", description: "Please add credits to your workspace.", variant: "destructive" });
        setIsLoading(false);
        return;
      }
      if (!resp.ok || !resp.body) throw new Error("Stream failed");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let assistantSoFar = "";
      let textBuffer = "";
      let streamDone = false;

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            const chunk = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (chunk) {
              assistantSoFar += chunk;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: "assistant", content: assistantSoFar };
                return updated;
              });
            }
          } catch { textBuffer = line + "\n" + textBuffer; break; }
        }
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] flex flex-col p-0 rounded-t-3xl">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-sm">
            <div className="w-8 h-8 gradient-primary rounded-xl flex items-center justify-center">
              <Compass className="w-4 h-4 text-primary-foreground" />
            </div>
            AI Travel Assistant
          </SheetTitle>
        </SheetHeader>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${msg.role === "assistant" ? "gradient-primary" : "bg-secondary"}`}>
                {msg.role === "assistant" ? <Bot className="w-3.5 h-3.5 text-primary-foreground" /> : <User className="w-3.5 h-3.5 text-foreground" />}
              </div>
              <div className={`max-w-[78%] rounded-2xl px-3 py-2.5 text-xs leading-relaxed ${
                msg.role === "assistant" ? "bg-card shadow-card text-foreground" : "gradient-primary text-primary-foreground"
              }`}>
                {msg.content || (isLoading && i === messages.length - 1 ? <Loader2 className="w-3 h-3 animate-spin" /> : "")}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-4 pb-6 pt-2 border-t border-border">
          <div className="flex gap-2 items-end">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask anything about your trip..."
              rows={1}
              className="flex-1 bg-secondary rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:ring-2 focus:ring-primary/30 resize-none max-h-24"
            />
            <button
              onClick={send}
              disabled={isLoading || !input.trim()}
              className="w-11 h-11 gradient-primary rounded-xl flex items-center justify-center shadow-soft disabled:opacity-50 active:scale-95 transition-transform"
            >
              {isLoading ? <Loader2 className="w-4 h-4 text-primary-foreground animate-spin" /> : <Send className="w-4 h-4 text-primary-foreground" />}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default TravelChatSheet;
