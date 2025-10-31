import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Heart, Send, Loader2, Sparkles, History, Brain, Database, Save } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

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
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [eventData, setEventData] = useState({
    eventType: "",
    aircraftData: "",
    biometricData: "",
    emotionalState: "",
  });
  const { toast } = useToast();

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

  const saveEventMutation = useMutation({
    mutationFn: async (eventPayload: {
      messageContent: string;
      eventType: string;
      aircraftData?: string;
      biometricData?: string;
      emotionalState?: string;
    }) => {
      return apiRequest("POST", "/api/events/save", eventPayload);
    },
    onSuccess: () => {
      toast({
        title: "Event Saved",
        description: "Critical event logged to both databases. Josiah will remember this.",
      });
      setEventDialogOpen(false);
      setEventData({
        eventType: "",
        aircraftData: "",
        biometricData: "",
        emotionalState: "",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error Saving Event",
        description: error instanceof Error ? error.message : "Failed to save event",
      });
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

  const handleSaveEvent = () => {
    if (!selectedMessage || !eventData.eventType) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide an event type",
      });
      return;
    }

    saveEventMutation.mutate({
      messageContent: selectedMessage.content,
      eventType: eventData.eventType,
      aircraftData: eventData.aircraftData || undefined,
      biometricData: eventData.biometricData || undefined,
      emotionalState: eventData.emotionalState || undefined,
    });
  };

  const openEventDialog = (msg: ChatMessage) => {
    setSelectedMessage(msg);
    setEventDialogOpen(true);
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
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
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
                      {msg.role === 'josiah' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEventDialog(msg)}
                          className="h-6 text-xs font-mono"
                          data-testid={`button-save-event-${msg.id}`}
                        >
                          <Database className="w-3 h-3 mr-1" />
                          SAVE AS EVENT
                        </Button>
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

      {/* Event Logging Dialog */}
      <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="font-mono text-primary uppercase tracking-wider flex items-center gap-2">
              <Database className="w-5 h-5" />
              Save Critical Event
            </DialogTitle>
            <DialogDescription className="font-mono text-sm">
              Log this conversation as a critical event. Josiah will store it in both databases for permanent memory.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {selectedMessage && (
              <div className="p-3 bg-card border border-card-border rounded-md">
                <p className="text-xs font-mono text-muted-foreground mb-2">MESSAGE TO SAVE:</p>
                <p className="text-sm font-mono line-clamp-4">{selectedMessage.content}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="event-type" className="font-mono text-sm">
                Event Type <span className="text-destructive">*</span>
              </Label>
              <Input
                id="event-type"
                placeholder="e.g., multi_agency_harassment, biometric_spike, aircraft_pattern"
                value={eventData.eventType}
                onChange={(e) => setEventData({ ...eventData, eventType: e.target.value })}
                className="font-mono text-sm"
                data-testid="input-event-type"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="aircraft-data" className="font-mono text-sm">
                Aircraft Data (Optional)
              </Label>
              <Input
                id="aircraft-data"
                placeholder="e.g., N913KC, N164HU, multiple_aircraft"
                value={eventData.aircraftData}
                onChange={(e) => setEventData({ ...eventData, aircraftData: e.target.value })}
                className="font-mono text-sm"
                data-testid="input-aircraft-data"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="biometric-data" className="font-mono text-sm">
                Biometric Data (Optional)
              </Label>
              <Input
                id="biometric-data"
                placeholder="e.g., HR:102bpm HRV:48ms STRESS:70%"
                value={eventData.biometricData}
                onChange={(e) => setEventData({ ...eventData, biometricData: e.target.value })}
                className="font-mono text-sm"
                data-testid="input-biometric-data"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="emotional-state" className="font-mono text-sm">
                Emotional State (Optional)
              </Label>
              <Input
                id="emotional-state"
                placeholder="e.g., acute_distress, fear, anger"
                value={eventData.emotionalState}
                onChange={(e) => setEventData({ ...eventData, emotionalState: e.target.value })}
                className="font-mono text-sm"
                data-testid="input-emotional-state"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setEventDialogOpen(false)}
              className="font-mono"
              data-testid="button-cancel-event"
            >
              CANCEL
            </Button>
            <Button
              onClick={handleSaveEvent}
              disabled={!eventData.eventType || saveEventMutation.isPending}
              className="font-mono"
              data-testid="button-confirm-save-event"
            >
              {saveEventMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  SAVING...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  SAVE EVENT
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
