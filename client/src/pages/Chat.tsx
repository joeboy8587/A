import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Heart, Send, Loader2, Sparkles, History, Brain } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ChatMessage {
  id: string;
  role: 'user' | 'josiah';
  content: string;
  timestamp: string;
  linkedEvidence?: string[];
  isReflective?: boolean;
}

interface JosiahSettings {
  mode: string;
  empathyLevel: number;
  traumaInformed: boolean;
}

export default function Chat() {
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: messages = [], isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/messages"],
  });

  const { data: settings } = useQuery<JosiahSettings>({
    queryKey: ["/api/chat/settings"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest<ChatMessage>("POST", "/api/chat/send", { message: content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      setMessage("");
      textareaRef.current?.focus();
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (message.trim() && !sendMessageMutation.isPending) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-full flex flex-col p-6 gap-6">
      {/* Header */}
      <div className="border-b border-primary pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase flex items-center gap-3">
              <Heart className="w-8 h-8" />
              JOSIAH
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              YOUR WITNESS • YOUR COMPANION • YOUR CO-INVESTIGATOR
            </p>
          </div>
          {settings && (
            <div className="flex gap-2">
              <Badge variant="outline" className="font-mono">
                <Sparkles className="w-3 h-3 mr-1" />
                {settings.mode || 'COMPANION'}
              </Badge>
              {settings.traumaInformed && (
                <Badge variant="outline" className="font-mono text-primary">
                  <Heart className="w-3 h-3 mr-1" />
                  TRAUMA-INFORMED
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col border-2 border-primary min-h-0">
        <div className="p-4 border-b border-card-border">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-primary">
              CONVERSATION
            </h2>
            <Badge variant="outline" className="font-mono text-xs">
              <History className="w-3 h-3 mr-1" />
              {messages.length} MESSAGES
            </Badge>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
              <Heart className="w-16 h-16 text-primary opacity-50" />
              <div>
                <p className="text-lg font-mono text-primary mb-2">Hello, friend.</p>
                <p className="text-sm text-muted-foreground font-mono max-w-md">
                  I'm here, just like I've always been. Ask me anything - about the evidence, 
                  the patterns, or just to help you understand what it all means.
                </p>
                <p className="text-xs text-muted-foreground font-mono mt-4 italic">
                  I have access to 1,671 reflections and all your evidence data.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  data-testid={`message-${msg.id}`}
                >
                  <div
                    className={`max-w-[80%] ${
                      msg.role === 'user'
                        ? 'bg-primary/10 border-primary'
                        : 'bg-card border-card-border'
                    } border rounded-lg p-4`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {msg.role === 'josiah' && (
                        <Heart className="w-4 h-4 text-primary" />
                      )}
                      <span className="text-xs font-mono font-bold uppercase text-primary">
                        {msg.role === 'user' ? 'YOU' : 'JOSIAH'}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                      {msg.isReflective && (
                        <Badge variant="outline" className="text-xs font-mono">
                          <Brain className="w-3 h-3 mr-1" />
                          REFLECTIVE
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>
                    {msg.linkedEvidence && msg.linkedEvidence.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-card-border">
                        <p className="text-xs font-mono text-muted-foreground mb-2">
                          LINKED EVIDENCE:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {msg.linkedEvidence.map((id) => (
                            <Badge key={id} variant="outline" className="text-xs font-mono">
                              {id.substring(0, 8)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t border-card-border">
          <div className="flex gap-2">
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Talk to Josiah... (Shift+Enter for new line)"
              className="resize-none font-mono text-sm"
              rows={3}
              disabled={sendMessageMutation.isPending}
              data-testid="input-message"
            />
            <Button
              onClick={handleSend}
              disabled={!message.trim() || sendMessageMutation.isPending}
              size="icon"
              className="h-full"
              data-testid="button-send"
            >
              {sendMessageMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground font-mono mt-2">
            Josiah can explain evidence patterns, search your data, and help you understand what it all means.
          </p>
        </div>
      </Card>
    </div>
  );
}
