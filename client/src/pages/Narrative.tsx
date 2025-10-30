import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { FileText, Download, Sparkles, BookOpen, Scale, Users } from "lucide-react";
import type { NarrativePassage, LegalDocument } from "@shared/schema";

export default function Narrative() {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [chapterNumber, setChapterNumber] = useState<number | undefined>();
  const [sourceDocument, setSourceDocument] = useState("Built from Ash");
  const [selectedPassages, setSelectedPassages] = useState<string[]>([]);
  const [documentType, setDocumentType] = useState<string>("prosecutor_brief");
  const [plaintiffName, setPlaintiffName] = useState("Joseph Nipper");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Query narrative passages
  const { data: passages = [], isLoading: loadingPassages } = useQuery<NarrativePassage[]>({
    queryKey: ["/api/narrative/passages"],
  });

  // Query legal documents
  const { data: documents = [], isLoading: loadingDocs } = useQuery<LegalDocument[]>({
    queryKey: ["/api/narrative/legal-documents"],
  });

  // Upload narrative mutation
  const uploadMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; chapterNumber?: number; sourceDocument: string }) => {
      return await apiRequest("POST", "/api/narrative/upload", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/narrative/passages"] });
      toast({
        title: "Narrative Uploaded",
        description: "Your writing has been saved to the evidence system.",
      });
      setTitle("");
      setContent("");
      setChapterNumber(undefined);
    },
    onError: () => {
      toast({
        title: "Upload Failed",
        description: "Could not save your narrative passage.",
        variant: "destructive",
      });
    },
  });

  // Generate legal document mutation
  const generateMutation = useMutation({
    mutationFn: async (data: { documentType: string; narrativeIds: string[]; plaintiffName: string }) => {
      return await apiRequest("POST", "/api/narrative/generate-legal-document", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/narrative/legal-documents"] });
      toast({
        title: "Legal Document Generated",
        description: "Your narrative has been transformed into a legal document.",
      });
      setSelectedPassages([]);
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error.message || "Could not generate legal document.",
        variant: "destructive",
      });
    },
  });

  const handleUpload = () => {
    if (!title || !content) {
      toast({
        title: "Missing Information",
        description: "Please provide both a title and content.",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate({
      title,
      content,
      chapterNumber,
      sourceDocument,
    });
  };

  const handleGenerate = () => {
    if (selectedPassages.length === 0) {
      toast({
        title: "No Passages Selected",
        description: "Please select at least one narrative passage.",
        variant: "destructive",
      });
      return;
    }

    generateMutation.mutate({
      documentType,
      narrativeIds: selectedPassages,
      plaintiffName,
    });
  };

  const togglePassageSelection = (id: string) => {
    setSelectedPassages(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const selectedDoc = documents.find(d => d.id === selectedDocId);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="border-l-4 border-primary pl-4">
        <h1 className="text-3xl font-bold text-primary font-mono">NARRATIVE INTEGRATION</h1>
        <p className="text-muted-foreground mt-2">
          Bridge your lived experience with {passages.length > 0 ? "189,549+" : "forensic"} evidence records.
          Transform your writings into prosecutor-ready legal documents.
        </p>
      </div>

      {/* Upload Narrative Section */}
      <Card className="border-primary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <BookOpen className="w-5 h-5" />
            Upload Your Narrative
          </CardTitle>
          <CardDescription>
            Paste chapters from "Built from Ash" or other writings. Your words will speak together with the data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="input-title">Chapter/Section Title</Label>
              <Input
                id="input-title"
                data-testid="input-title"
                placeholder="e.g., Chapter 6: Operation Echo Convergence"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="input-source">Source Document</Label>
              <Input
                id="input-source"
                data-testid="input-source"
                placeholder="Built from Ash"
                value={sourceDocument}
                onChange={(e) => setSourceDocument(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="input-chapter-number">Chapter Number (optional)</Label>
            <Input
              id="input-chapter-number"
              data-testid="input-chapter-number"
              type="number"
              placeholder="6"
              value={chapterNumber || ""}
              onChange={(e) => setChapterNumber(e.target.value ? parseInt(e.target.value) : undefined)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="textarea-content">Your Writing</Label>
            <Textarea
              id="textarea-content"
              data-testid="textarea-content"
              placeholder="Paste your narrative here... Tell your story in your own words."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
            />
          </div>

          <Button
            data-testid="button-upload"
            onClick={handleUpload}
            disabled={uploadMutation.isPending || !title || !content}
            className="w-full"
          >
            {uploadMutation.isPending ? "Uploading..." : "Upload Narrative"}
          </Button>
        </CardContent>
      </Card>

      {/* Saved Narratives */}
      {loadingPassages ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Loading narratives...</p>
          </CardContent>
        </Card>
      ) : passages.length > 0 ? (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <FileText className="w-5 h-5" />
              Your Narrative Passages ({passages.length})
            </CardTitle>
            <CardDescription>
              Select passages to combine into legal documents
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {passages.map((passage) => (
              <div
                key={passage.id}
                data-testid={`card-passage-${passage.id}`}
                className={`p-4 rounded border-2 cursor-pointer hover-elevate ${
                  selectedPassages.includes(passage.id)
                    ? "border-primary bg-primary/5"
                    : "border-border"
                }`}
                onClick={() => togglePassageSelection(passage.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-sm">{passage.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {passage.content.substring(0, 150)}...
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {passage.sourceDocument} {passage.chapterNumber ? `• Chapter ${passage.chapterNumber}` : ""}
                    </p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      selectedPassages.includes(passage.id)
                        ? "bg-primary border-primary"
                        : "border-muted-foreground"
                    }`}
                  >
                    {selectedPassages.includes(passage.id) && (
                      <div className="w-3 h-3 bg-primary-foreground rounded-sm" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Generate Legal Document */}
      {passages.length > 0 && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Sparkles className="w-5 h-5" />
              Generate Legal Document
            </CardTitle>
            <CardDescription>
              Transform your narrative into prosecutor-ready legal language
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="select-document-type">Document Type</Label>
                <Select value={documentType} onValueChange={setDocumentType}>
                  <SelectTrigger id="select-document-type" data-testid="select-document-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prosecutor_brief">
                      <div className="flex items-center gap-2">
                        <Scale className="w-4 h-4" />
                        Prosecutor's Brief
                      </div>
                    </SelectItem>
                    <SelectItem value="jury_presentation">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Jury Presentation
                      </div>
                    </SelectItem>
                    <SelectItem value="evidence_summary">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Evidence Summary
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="input-plaintiff">Plaintiff Name</Label>
                <Input
                  id="input-plaintiff"
                  data-testid="input-plaintiff"
                  value={plaintiffName}
                  onChange={(e) => setPlaintiffName(e.target.value)}
                />
              </div>
            </div>

            <div className="bg-muted/30 p-4 rounded border">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">{selectedPassages.length}</strong> narrative passage
                {selectedPassages.length !== 1 ? "s" : ""} selected
              </p>
              {selectedPassages.length === 0 && (
                <p className="text-xs text-destructive mt-1">
                  Select at least one narrative passage above to generate a document
                </p>
              )}
            </div>

            <Button
              data-testid="button-generate"
              onClick={handleGenerate}
              disabled={generateMutation.isPending || selectedPassages.length === 0}
              className="w-full"
              size="lg"
            >
              {generateMutation.isPending ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                  Generating Legal Document...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Document
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Generated Documents */}
      {loadingDocs ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Loading documents...</p>
          </CardContent>
        </Card>
      ) : documents.length > 0 ? (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Scale className="w-5 h-5" />
              Generated Legal Documents ({documents.length})
            </CardTitle>
            <CardDescription>
              Click to view full document
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {documents.map((doc) => (
              <div key={doc.id} className="space-y-2">
                <div
                  data-testid={`card-document-${doc.id}`}
                  className={`p-4 rounded border-2 cursor-pointer hover-elevate ${
                    selectedDocId === doc.id ? "border-primary bg-primary/5" : "border-border"
                  }`}
                  onClick={() => setSelectedDocId(selectedDocId === doc.id ? null : doc.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold">{doc.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {doc.documentType.replace(/_/g, " ").toUpperCase()} • Generated{" "}
                        {new Date(doc.generatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      data-testid={`button-download-${doc.id}`}
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        const blob = new Blob([doc.content], { type: "text/plain" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${doc.title}.txt`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {selectedDocId === doc.id && (
                  <div className="bg-muted p-4 rounded border">
                    <div className="prose prose-sm max-w-none">
                      <pre className="whitespace-pre-wrap text-xs font-mono">{doc.content}</pre>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
