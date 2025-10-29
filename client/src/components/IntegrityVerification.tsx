import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield, Download, CheckCircle2, XCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface IntegritySummary {
  collectionId: string;
  collectionTitle: string;
  totalAssets: number;
  hashedAssets: number;
  unhashedAssets: number;
  cryptographicMethod: string;
  forensicGrade: boolean;
  assets: Array<{
    id: string;
    fileName: string;
    assetType: string;
    sha256Hash: string | null;
    capturedAt: string;
    hasHash: boolean;
  }>;
}

export function IntegrityVerification({ collectionId }: { collectionId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const { data: summary, isLoading } = useQuery<IntegritySummary>({
    queryKey: ["/api/integrity/summary", collectionId],
    enabled: isOpen,
  });

  const handleDownloadManifest = async () => {
    try {
      const response = await fetch(`/api/integrity/manifest/${collectionId}`);
      
      // FORENSIC INTEGRITY CHECK: Handle 409 response when hashes missing
      if (!response.ok) {
        if (response.status === 409) {
          const errorData = await response.json();
          toast({
            title: "Manifest Export Blocked",
            description: errorData.message || "Some assets lack cryptographic hashes. Forensic-grade manifests require all files to have SHA-256 hashes from actual file content.",
            variant: "destructive",
          });
          return;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `manifest-${collectionId}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Manifest Downloaded",
        description: "Forensic-grade manifest with SHA-256 hashes and chain-of-custody documentation.",
      });
    } catch (error) {
      console.error("Failed to download manifest:", error);
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-between"
          data-testid={`button-integrity-${collectionId}`}
        >
          <span className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Cryptographic Integrity
          </span>
          <Badge variant="secondary" className="text-xs">
            {isOpen ? "Hide" : "Verify"}
          </Badge>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        {isLoading ? (
          <div className="p-4 text-sm text-muted-foreground" data-testid="text-loading-integrity">
            Loading integrity data...
          </div>
        ) : summary ? (
          <Card className="mt-2 bg-card/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  Forensic-Grade Verification
                  {summary.forensicGrade ? (
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                  ) : (
                    <XCircle className="w-4 h-4 text-destructive" />
                  )}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleDownloadManifest}
                  disabled={!summary.forensicGrade}
                  data-testid="button-download-manifest"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Manifest
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4 p-3 rounded-md bg-background/50">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary" data-testid="text-total-assets">
                    {summary.totalAssets}
                  </div>
                  <div className="text-xs text-muted-foreground">Total Assets</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary" data-testid="text-hashed-assets">
                    {summary.hashedAssets}
                  </div>
                  <div className="text-xs text-muted-foreground">SHA-256 Hashed</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-mono text-accent mt-1">
                    {summary.cryptographicMethod}
                  </div>
                  <div className="text-xs text-muted-foreground">Algorithm</div>
                </div>
              </div>

              {/* Individual Asset Hashes */}
              <div className="space-y-2">
                <div className="text-sm font-medium flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  Digital Fingerprints
                </div>
                <div className="space-y-2">
                  {summary.assets.map((asset) => (
                    <div
                      key={asset.id}
                      className="p-3 rounded-md bg-background/50 border border-border"
                      data-testid={`card-asset-${asset.id}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{asset.fileName}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {asset.assetType.replace("_", " ")}
                            </Badge>
                            {asset.capturedAt && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(asset.capturedAt), "MMM d, yyyy HH:mm")}
                              </span>
                            )}
                          </div>
                        </div>
                        {asset.hasHash ? (
                          <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                        )}
                      </div>
                      {asset.sha256Hash ? (
                        <div className="mt-2">
                          <div className="text-xs text-muted-foreground mb-1">SHA-256 Hash:</div>
                          <code className="text-xs font-mono bg-muted px-2 py-1 rounded block overflow-x-auto">
                            {asset.sha256Hash}
                          </code>
                        </div>
                      ) : (
                        <div className="text-xs text-destructive mt-2">
                          No hash available - file integrity cannot be verified
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Integrity Notice */}
              <div className="p-3 rounded-md bg-primary/10 border border-primary/20">
                <div className="text-sm font-medium mb-1 text-primary">Forensic-Grade Evidence</div>
                <div className="text-xs text-muted-foreground">
                  Each file has a unique SHA-256 hash - a digital fingerprint. If even one byte changes,
                  the hash changes, proving tampering. Download the manifest file for complete
                  chain-of-custody documentation.
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </CollapsibleContent>
    </Collapsible>
  );
}
