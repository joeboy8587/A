import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { FileText, Image, Activity, Radar, Plus, X, Save, Link2 } from "lucide-react";

interface FileRegistryEntry {
  id: string;
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  fileHash: string;
  zipSource?: string;
  extractionDate?: string;
}

interface BiometricScreenshot {
  id: string;
  screenshotFilename: string;
  screenshotPath: string;
  screenshotTimestamp: string;
  heartRateBpm?: number;
  dataType?: string;
  dataSource?: string;
}

interface FlightScreenshot {
  id: string;
  weaviateId?: string;
  screenshotFilename?: string;
  timestamp: string;
  aircraftRegistration?: string;
  aircraftType?: string;
}

export default function EvidenceLinking() {
  const { toast } = useToast();
  const [selectedEventLog, setSelectedEventLog] = useState<FileRegistryEntry | null>(null);
  const [selectedRadarShots, setSelectedRadarShots] = useState<FlightScreenshot[]>([]);
  const [selectedBioShots, setSelectedBioShots] = useState<BiometricScreenshot[]>([]);
  const [collectionTitle, setCollectionTitle] = useState("");
  const [collectionNotes, setCollectionNotes] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch PDFs from file registry
  const { data: pdfs = [], isLoading: loadingPdfs } = useQuery<FileRegistryEntry[]>({
    queryKey: ["/api/file-registry", { fileType: "PDF" }],
  });

  // Fetch all files for images too
  const { data: allFiles = [] } = useQuery<FileRegistryEntry[]>({
    queryKey: ["/api/file-registry"],
  });

  // Fetch biometric screenshots
  const { data: bioScreenshots = [], isLoading: loadingBio } = useQuery<BiometricScreenshot[]>({
    queryKey: ["/api/biometric-screenshots"],
  });

  // Fetch flight screenshots
  const { data: flightScreenshots = [], isLoading: loadingFlight } = useQuery<FlightScreenshot[]>({
    queryKey: ["/api/flight-screenshots"],
  });

  // Create collection mutation
  const createCollectionMutation = useMutation({
    mutationFn: async (collectionData: any) => {
      const res = await apiRequest("POST", "/api/collections", collectionData);
      const collection = await res.json();
      return collection;
    },
    onSuccess: async (collection) => {
      // Now link all selected assets
      const assetPromises = [];
      
      // Create asset entries and link them
      if (selectedEventLog) {
        const assetRes = await apiRequest("POST", "/api/assets", {
          assetType: "pdf",
          fileName: selectedEventLog.fileName,
          fileSize: selectedEventLog.fileSize,
          mimeType: "application/pdf",
          storageLocation: selectedEventLog.filePath,
          fileHash: selectedEventLog.fileHash,
          metadata: { source: "file_registry", registryId: selectedEventLog.id },
        });
        const asset = await assetRes.json();
        
        assetPromises.push(
          apiRequest("POST", `/api/collections/${collection.id}/assets`, {
            assetId: asset.id,
            displayOrder: 0,
            caption: "Event Log PDF",
          })
        );
      }
      
      // Link radar screenshots
      for (let i = 0; i < selectedRadarShots.length; i++) {
        const shot = selectedRadarShots[i];
        const assetRes = await apiRequest("POST", "/api/assets", {
          assetType: "radar_screenshot",
          fileName: shot.screenshotFilename || `flight_${shot.id}.png`,
          storageLocation: shot.weaviateId || shot.id,
          capturedAt: shot.timestamp,
          metadata: { 
            source: "live_flight_detections",
            weaviateId: shot.weaviateId,
            aircraftRegistration: shot.aircraftRegistration,
            aircraftType: shot.aircraftType,
          },
        });
        const asset = await assetRes.json();
        
        assetPromises.push(
          apiRequest("POST", `/api/collections/${collection.id}/assets`, {
            assetId: asset.id,
            displayOrder: i + 1,
            caption: `Radar: ${shot.aircraftRegistration || 'Unknown aircraft'}`,
          })
        );
      }
      
      // Link biometric screenshots
      const bioOffset = selectedRadarShots.length + 1;
      for (let i = 0; i < selectedBioShots.length; i++) {
        const shot = selectedBioShots[i];
        const assetRes = await apiRequest("POST", "/api/assets", {
          assetType: "biometric_screenshot",
          fileName: shot.screenshotFilename,
          storageLocation: shot.screenshotPath,
          capturedAt: shot.screenshotTimestamp,
          metadata: {
            source: "biometric_evidence",
            heartRateBpm: shot.heartRateBpm,
            dataType: shot.dataType,
            dataSource: shot.dataSource,
          },
        });
        const asset = await assetRes.json();
        
        assetPromises.push(
          apiRequest("POST", `/api/collections/${collection.id}/assets`, {
            assetId: asset.id,
            displayOrder: bioOffset + i,
            caption: `Biometric: HR ${shot.heartRateBpm || 'N/A'} BPM`,
          })
        );
      }
      
      await Promise.all(assetPromises);
      
      toast({
        title: "Evidence Bundle Created",
        description: `Linked ${selectedRadarShots.length} radar + ${selectedBioShots.length} biometric screenshots to event log`,
      });
      
      // Reset form
      setSelectedEventLog(null);
      setSelectedRadarShots([]);
      setSelectedBioShots([]);
      setCollectionTitle("");
      setCollectionNotes("");
      
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to create bundle",
        description: error.message,
      });
    },
  });

  const handleCreateBundle = () => {
    if (!selectedEventLog) {
      toast({
        variant: "destructive",
        title: "Select an event log",
        description: "Please select a PDF event log first",
      });
      return;
    }

    if (!collectionTitle.trim()) {
      toast({
        variant: "destructive",
        title: "Add a title",
        description: "Please give this incident a descriptive title",
      });
      return;
    }

    createCollectionMutation.mutate({
      title: collectionTitle,
      description: collectionNotes,
      incidentDate: selectedEventLog.extractionDate || new Date().toISOString(),
      notes: `Event log: ${selectedEventLog.fileName}\nRadar screenshots: ${selectedRadarShots.length}\nBiometric screenshots: ${selectedBioShots.length}`,
    });
  };

  const filteredPdfs = pdfs.filter(pdf =>
    pdf.fileName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Link2 className="w-8 h-8 text-primary" />
            EVIDENCE LINKING
          </h1>
          <p className="text-muted-foreground">
            Connect event log PDFs with radar and biometric screenshots to create complete evidence bundles
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Step 1: Select Event Log PDF */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Step 1: Select Event Log (PDF)
              </CardTitle>
              <CardDescription>
                Choose the PDF that documents this incident ({pdfs.length} total PDFs)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <Input
                  placeholder="Search PDFs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-pdfs"
                />
              </div>

              {selectedEventLog ? (
                <div className="border border-primary rounded-md p-4 bg-primary/10">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-mono font-semibold text-primary">{selectedEventLog.fileName}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(selectedEventLog.fileSize / 1024).toFixed(1)} KB • {selectedEventLog.fileType}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedEventLog(null)}
                      data-testid="button-clear-pdf"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-auto">
                  {loadingPdfs ? (
                    <p className="text-muted-foreground">Loading PDFs...</p>
                  ) : (
                    filteredPdfs.map((pdf) => (
                      <button
                        key={pdf.id}
                        onClick={() => setSelectedEventLog(pdf)}
                        className="text-left p-3 border rounded-md hover-elevate active-elevate-2"
                        data-testid={`button-select-pdf-${pdf.id}`}
                      >
                        <div className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-sm font-medium truncate">{pdf.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {(pdf.fileSize / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 2: Add Radar Screenshots */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radar className="w-5 h-5 text-secondary" />
                Step 2: Add Radar Screenshots (Optional)
              </CardTitle>
              <CardDescription>
                Select radar/flight screenshots that show aircraft activity during this incident ({selectedRadarShots.length} selected)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-h-96 overflow-auto">
                {loadingFlight ? (
                  <p className="text-muted-foreground">Loading flight data...</p>
                ) : (
                  flightScreenshots.map((shot) => {
                    const isSelected = selectedRadarShots.some(s => s.id === shot.id);
                    return (
                      <button
                        key={shot.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedRadarShots(prev => prev.filter(s => s.id !== shot.id));
                          } else {
                            setSelectedRadarShots(prev => [...prev, shot]);
                          }
                        }}
                        className={`text-left p-3 border rounded-md hover-elevate active-elevate-2 ${
                          isSelected ? 'border-secondary bg-secondary/10' : ''
                        }`}
                        data-testid={`button-radar-${shot.id}`}
                      >
                        <div className="flex items-start gap-2">
                          <Image className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-sm font-medium">{shot.aircraftRegistration || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {shot.aircraftType || 'Unknown type'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(shot.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                          {isSelected && (
                            <Badge variant="secondary" className="shrink-0">✓</Badge>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Add Biometric Screenshots */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-accent" />
                Step 3: Add Biometric Screenshots (Optional)
              </CardTitle>
              <CardDescription>
                Select biometric screenshots showing your physiological response ({selectedBioShots.length} selected)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-h-96 overflow-auto">
                {loadingBio ? (
                  <p className="text-muted-foreground">Loading biometric data...</p>
                ) : (
                  bioScreenshots.map((shot) => {
                    const isSelected = selectedBioShots.some(s => s.id === shot.id);
                    return (
                      <button
                        key={shot.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedBioShots(prev => prev.filter(s => s.id !== shot.id));
                          } else {
                            setSelectedBioShots(prev => [...prev, shot]);
                          }
                        }}
                        className={`text-left p-3 border rounded-md hover-elevate active-elevate-2 ${
                          isSelected ? 'border-accent bg-accent/10' : ''
                        }`}
                        data-testid={`button-bio-${shot.id}`}
                      >
                        <div className="flex items-start gap-2">
                          <Activity className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-sm font-medium">{shot.dataType || 'Biometric Data'}</p>
                            <p className="text-xs text-muted-foreground">
                              HR: {shot.heartRateBpm || 'N/A'} BPM
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(shot.screenshotTimestamp).toLocaleDateString()}
                            </p>
                          </div>
                          {isSelected && (
                            <Badge variant="default" className="shrink-0 bg-accent text-accent-foreground">✓</Badge>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 4: Save Bundle */}
          {selectedEventLog && (
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Save className="w-5 h-5" />
                  Step 4: Save Evidence Bundle
                </CardTitle>
                <CardDescription>
                  Give this incident a title and any notes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Bundle Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g. 'January 15 Low-Altitude Flights + Heart Spike'"
                    value={collectionTitle}
                    onChange={(e) => setCollectionTitle(e.target.value)}
                    data-testid="input-bundle-title"
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Any additional context about this incident..."
                    value={collectionNotes}
                    onChange={(e) => setCollectionNotes(e.target.value)}
                    data-testid="textarea-bundle-notes"
                  />
                </div>

                <div className="p-4 border rounded-md bg-muted/50">
                  <h4 className="font-semibold mb-2">Bundle Summary:</h4>
                  <ul className="space-y-1 text-sm">
                    <li className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <span>Event Log: {selectedEventLog.fileName}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Radar className="w-4 h-4 text-secondary" />
                      <span>Radar Screenshots: {selectedRadarShots.length}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-accent" />
                      <span>Biometric Screenshots: {selectedBioShots.length}</span>
                    </li>
                  </ul>
                </div>

                <Button
                  onClick={handleCreateBundle}
                  disabled={createCollectionMutation.isPending || !collectionTitle.trim()}
                  className="w-full"
                  data-testid="button-create-bundle"
                >
                  {createCollectionMutation.isPending ? "Creating..." : "Create Evidence Bundle"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
