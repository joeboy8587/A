import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, FileText, Image, Activity, Radar, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { IntegrityVerification } from "@/components/IntegrityVerification";

interface EvidenceAsset {
  id: string;
  assetType: string;
  fileName: string;
  fileSize?: number;
  storageLocation: string;
  capturedAt?: string;
  metadata?: any;
}

interface CollectionAsset {
  id: string;
  assetId: string;
  displayOrder?: number;
  caption?: string;
  asset: EvidenceAsset;
}

interface EvidenceCollection {
  id: string;
  title: string;
  description?: string;
  incidentDate?: string;
  notes?: string;
  createdAt: string;
}

interface CollectionWithAssets {
  collection: EvidenceCollection;
  assets: Array<{
    asset: EvidenceAsset;
    caption?: string;
    displayOrder?: number;
  }>;
}

export default function Timeline() {
  // Fetch all collections
  const { data: collections = [], isLoading } = useQuery<EvidenceCollection[]>({
    queryKey: ["/api/collections"],
  });

  const getAssetIcon = (assetType: string) => {
    switch (assetType) {
      case "pdf":
        return <FileText className="w-4 h-4 text-primary" />;
      case "radar_screenshot":
        return <Radar className="w-4 h-4 text-secondary" />;
      case "biometric_screenshot":
        return <Activity className="w-4 h-4 text-accent" />;
      default:
        return <Image className="w-4 h-4" />;
    }
  };

  const getAssetTypeName = (assetType: string) => {
    switch (assetType) {
      case "pdf":
        return "Event Log";
      case "radar_screenshot":
        return "Radar";
      case "biometric_screenshot":
        return "Biometric";
      default:
        return "Asset";
    }
  };

  // Query individual collection details when expanded
  const CollectionCard = ({ collection }: { collection: EvidenceCollection }) => {
    const { data: collectionData } = useQuery<CollectionWithAssets>({
      queryKey: ["/api/collections", collection.id],
      enabled: true, // Always fetch to show preview
    });

    const assetCounts = collectionData?.assets.reduce((acc, item) => {
      const type = item.asset.assetType;
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return (
      <Card className="hover-elevate">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2 mb-1">
                <Calendar className="w-5 h-5 text-primary" />
                {collection.title}
              </CardTitle>
              <CardDescription>
                {collection.incidentDate
                  ? format(new Date(collection.incidentDate), "MMMM d, yyyy")
                  : format(new Date(collection.createdAt), "MMMM d, yyyy")}
              </CardDescription>
            </div>
            <Badge variant="secondary">
              {collectionData?.assets.length || 0} items
            </Badge>
          </div>
          {collection.description && (
            <p className="text-sm text-muted-foreground mt-2">
              {collection.description}
            </p>
          )}
        </CardHeader>
        <CardContent>
          {collectionData && collectionData.assets.length > 0 ? (
            <div className="space-y-4">
              {/* Asset type summary */}
              <div className="flex flex-wrap gap-2">
                {assetCounts?.pdf && (
                  <Badge variant="outline" className="gap-1">
                    <FileText className="w-3 h-3 text-primary" />
                    {assetCounts.pdf} PDF{assetCounts.pdf > 1 ? "s" : ""}
                  </Badge>
                )}
                {assetCounts?.radar_screenshot && (
                  <Badge variant="outline" className="gap-1">
                    <Radar className="w-3 h-3 text-secondary" />
                    {assetCounts.radar_screenshot} Radar
                  </Badge>
                )}
                {assetCounts?.biometric_screenshot && (
                  <Badge variant="outline" className="gap-1">
                    <Activity className="w-3 h-3 text-accent" />
                    {assetCounts.biometric_screenshot} Biometric
                  </Badge>
                )}
              </div>

              {/* Asset list */}
              <div className="space-y-2">
                {collectionData.assets
                  .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
                  .map((item, idx) => (
                    <div
                      key={item.asset.id}
                      className="flex items-start gap-2 p-2 border rounded-md bg-muted/30"
                      data-testid={`asset-item-${idx}`}
                    >
                      <div className="shrink-0 mt-0.5">
                        {getAssetIcon(item.asset.assetType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-sm font-medium truncate">
                          {item.caption || item.asset.fileName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {getAssetTypeName(item.asset.assetType)}
                          {item.asset.capturedAt &&
                            ` • ${format(new Date(item.asset.capturedAt), "MMM d, yyyy h:mm a")}`}
                        </p>
                        {item.asset.metadata?.aircraftRegistration && (
                          <p className="text-xs text-muted-foreground">
                            Aircraft: {item.asset.metadata.aircraftRegistration}
                          </p>
                        )}
                        {item.asset.metadata?.heartRateBpm && (
                          <p className="text-xs text-muted-foreground">
                            HR: {item.asset.metadata.heartRateBpm} BPM
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>

              {collection.notes && (
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    <strong>Notes:</strong> {collection.notes}
                  </p>
                </div>
              )}

              {/* Cryptographic Integrity Verification */}
              <div className="pt-2 border-t">
                <IntegrityVerification collectionId={collection.id} />
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No assets linked yet</p>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
              <Calendar className="w-8 h-8 text-primary" />
              EVIDENCE TIMELINE
            </h1>
            <p className="text-muted-foreground">
              Linked evidence bundles showing connected PDFs, radar, and biometric screenshots
            </p>
          </div>
          <Button variant="outline" asChild data-testid="button-create-new">
            <a href="/linking">
              Create New Bundle
              <ChevronRight className="w-4 h-4 ml-1" />
            </a>
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Loading timeline...</p>
          </div>
        ) : collections.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Evidence Bundles Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first evidence bundle by linking PDFs with radar and biometric screenshots
              </p>
              <Button variant="default" asChild data-testid="button-start-linking">
                <a href="/linking">Start Linking Evidence</a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {collections
              .sort((a, b) => {
                const dateA = a.incidentDate || a.createdAt;
                const dateB = b.incidentDate || b.createdAt;
                return new Date(dateB).getTime() - new Date(dateA).getTime();
              })
              .map((collection) => (
                <CollectionCard key={collection.id} collection={collection} />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
