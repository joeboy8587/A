import { useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Upload,
  FileText,
  Image,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Loader2,
  Trash2,
} from "lucide-react";

interface UploadedFile {
  id: string;
  file: File;
  status: "pending" | "processing" | "success" | "error";
  progress: number;
  message?: string;
  extractedData?: {
    timestamp?: string;
    flightId?: string;
    biometricData?: string[];
    eventType?: string;
  };
}

export function UploadCenter() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = async (uploadedFile: UploadedFile) => {
    // Update status to processing
    setFiles((prev) =>
      prev.map((f) =>
        f.id === uploadedFile.id
          ? { ...f, status: "processing" as const, progress: 10 }
          : f
      )
    );

    try {
      const formData = new FormData();
      formData.append("file", uploadedFile.file);

      // Simulate progress
      for (let i = 20; i <= 80; i += 20) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        setFiles((prev) =>
          prev.map((f) => (f.id === uploadedFile.id ? { ...f, progress: i } : f))
        );
      }

      // Upload to backend
      const response = await fetch("/api/command/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const result = await response.json();

      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadedFile.id
            ? {
                ...f,
                status: "success" as const,
                progress: 100,
                message: "Successfully processed and linked to database",
                extractedData: result.extractedData,
              }
            : f
        )
      );

      toast({
        title: "File processed successfully",
        description: `${uploadedFile.file.name} has been integrated into your database`,
      });
    } catch (error) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadedFile.id
            ? {
                ...f,
                status: "error" as const,
                progress: 0,
                message: error instanceof Error ? error.message : "Processing failed",
              }
            : f
        )
      );

      toast({
        title: "Processing failed",
        description: `Failed to process ${uploadedFile.file.name}`,
        variant: "destructive",
      });
    }
  };

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList) return;

      const newFiles: UploadedFile[] = Array.from(fileList).map((file) => ({
        id: `${Date.now()}-${Math.random()}`,
        file,
        status: "pending" as const,
        progress: 0,
      }));

      // Validate file types
      const validTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/jpg",
      ];
      const validFiles = newFiles.filter((f) =>
        validTypes.includes(f.file.type)
      );
      const invalidFiles = newFiles.filter(
        (f) => !validTypes.includes(f.file.type)
      );

      if (invalidFiles.length > 0) {
        toast({
          title: "Invalid file types",
          description: `${invalidFiles.length} file(s) were rejected. Only PDF and images are supported.`,
          variant: "destructive",
        });
      }

      if (validFiles.length > 0) {
        setFiles((prev) => [...prev, ...validFiles]);

        // Start processing each file
        validFiles.forEach((file) => {
          processFile(file);
        });
      }
    },
    [toast]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFiles(e.target.files);
      e.target.value = ""; // Reset input
    },
    [handleFiles]
  );

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setFiles((prev) => prev.filter((f) => f.status !== "success"));
    toast({
      title: "Cleared",
      description: "Completed uploads have been removed from the list",
    });
  }, [toast]);

  const getFileIcon = (file: File) => {
    if (file.type === "application/pdf") {
      return <FileText className="w-8 h-8 text-red-500" />;
    }
    return <Image className="w-8 h-8 text-blue-500" />;
  };

  const getStatusIcon = (status: UploadedFile["status"]) => {
    switch (status) {
      case "pending":
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case "processing":
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case "success":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "error":
        return <XCircle className="w-5 h-5 text-red-500" />;
    }
  };

  const getStatusBadge = (status: UploadedFile["status"]) => {
    const variants: Record<UploadedFile["status"], string> = {
      pending: "border-yellow-500 text-yellow-500",
      processing: "border-blue-500 text-blue-500",
      success: "border-green-500 text-green-500",
      error: "border-red-500 text-red-500",
    };

    return (
      <Badge variant="outline" className={variants[status]}>
        {status}
      </Badge>
    );
  };

  const stats = {
    total: files.length,
    pending: files.filter((f) => f.status === "pending").length,
    processing: files.filter((f) => f.status === "processing").length,
    success: files.filter((f) => f.status === "success").length,
    error: files.filter((f) => f.status === "error").length,
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-500/50">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-yellow-500">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card className="border-blue-500/50">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-blue-500">{stats.processing}</div>
            <p className="text-xs text-muted-foreground">Processing</p>
          </CardContent>
        </Card>
        <Card className="border-green-500/50">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-500">{stats.success}</div>
            <p className="text-xs text-muted-foreground">Success</p>
          </CardContent>
        </Card>
        <Card className="border-red-500/50">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-500">{stats.error}</div>
            <p className="text-xs text-muted-foreground">Error</p>
          </CardContent>
        </Card>
      </div>

      {/* Drop Zone */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-6 h-6 text-secondary" />
            Upload Historical Data
          </CardTitle>
          <CardDescription>
            Drag and drop your fragmented logs (PDFs) and screenshots here.
            We'll extract timestamps, metadata, and integrate them into your database.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-sm p-12 text-center transition-all ${
              isDragging
                ? "border-secondary bg-secondary/10 scale-[1.02]"
                : "border-secondary/50 hover:border-secondary"
            }`}
          >
            <Upload
              className={`w-16 h-16 mx-auto mb-4 transition-colors ${
                isDragging ? "text-secondary" : "text-secondary/50"
              }`}
            />
            <p className="text-lg font-medium mb-2">
              {isDragging ? "Drop files here" : "Drop files here or click to browse"}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Supports: PDF logs, PNG/JPG screenshots, multiple files at once
            </p>
            <input
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileInput}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="inline-block px-6 py-3 bg-secondary/20 hover:bg-secondary/30 border border-secondary rounded-sm transition-colors text-secondary font-medium cursor-pointer"
            >
              Select Files
            </label>
          </div>

          {/* Processing Info */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-500" />
                What happens next?
              </h3>
              {files.length > 0 && (
                <Button
                  onClick={clearCompleted}
                  variant="outline"
                  size="sm"
                  disabled={stats.success === 0}
                >
                  Clear Completed
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border border-border rounded-sm">
                <div className="text-2xl font-bold text-secondary mb-2">1</div>
                <h4 className="font-medium mb-1">Extract Text</h4>
                <p className="text-sm text-muted-foreground">
                  We'll read PDFs and extract timestamps from the content
                </p>
              </div>
              <div className="p-4 border border-border rounded-sm">
                <div className="text-2xl font-bold text-primary mb-2">2</div>
                <h4 className="font-medium mb-1">Parse Metadata</h4>
                <p className="text-sm text-muted-foreground">
                  Flight IDs, biometric data, and event details are identified
                </p>
              </div>
              <div className="p-4 border border-border rounded-sm">
                <div className="text-2xl font-bold text-accent mb-2">3</div>
                <h4 className="font-medium mb-1">Link to Database</h4>
                <p className="text-sm text-muted-foreground">
                  Everything gets organized and connected in your Neon database
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* File List */}
      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Queue</CardTitle>
            <CardDescription>
              {stats.processing > 0
                ? `Processing ${stats.processing} file(s)...`
                : stats.pending > 0
                ? `${stats.pending} file(s) waiting to be processed`
                : "All files processed"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="border border-border rounded-sm p-4 space-y-3"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">{getFileIcon(file.file)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{file.file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(file.file.size / 1024).toFixed(2)} KB
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {getStatusIcon(file.status)}
                          {getStatusBadge(file.status)}
                          {file.status !== "processing" && (
                            <Button
                              onClick={() => removeFile(file.id)}
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                      {file.status === "processing" && (
                        <Progress value={file.progress} className="mt-2" />
                      )}
                      {file.message && (
                        <p className="text-sm text-muted-foreground mt-2">
                          {file.message}
                        </p>
                      )}
                      {file.extractedData && (
                        <div className="mt-3 p-3 bg-muted/50 rounded-sm border border-border">
                          <p className="text-xs font-semibold mb-2">
                            Extracted Data:
                          </p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {file.extractedData.timestamp && (
                              <div>
                                <span className="text-muted-foreground">
                                  Timestamp:
                                </span>{" "}
                                <span className="font-mono">
                                  {file.extractedData.timestamp}
                                </span>
                              </div>
                            )}
                            {file.extractedData.flightId && (
                              <div>
                                <span className="text-muted-foreground">
                                  Flight ID:
                                </span>{" "}
                                <span className="font-mono">
                                  {file.extractedData.flightId}
                                </span>
                              </div>
                            )}
                            {file.extractedData.eventType && (
                              <div>
                                <span className="text-muted-foreground">
                                  Event Type:
                                </span>{" "}
                                {file.extractedData.eventType}
                              </div>
                            )}
                            {file.extractedData.biometricData && (
                              <div className="col-span-2">
                                <span className="text-muted-foreground">
                                  Biometric Data:
                                </span>{" "}
                                {file.extractedData.biometricData.join(", ")}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
