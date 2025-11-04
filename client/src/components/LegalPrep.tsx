import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  FileText,
  Download,
  Plus,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Scale,
  Folder,
  Search
} from "lucide-react";

interface EvidenceRecord {
  id: string;
  recordType: string;
  timestamp: string;
  source: string;
  legalStrength: string;
  category: string;
}

export function LegalPrep() {
  const [packetName, setPacketName] = useState("");
  const [packetDescription, setPacketDescription] = useState("");
  const [selectedEvidence, setSelectedEvidence] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: evidence, isLoading } = useQuery<EvidenceRecord[]>({
    queryKey: ["/api/evidence", { limit: 100, offset: 0 }],
  });

  const filteredEvidence = evidence?.filter((record) =>
    searchTerm === "" ||
    record.source?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.recordType?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const toggleEvidence = (id: string) => {
    setSelectedEvidence((prev) =>
      prev.includes(id)
        ? prev.filter((eid) => eid !== id)
        : [...prev, id]
    );
  };

  const handleCreatePacket = async () => {
    if (!packetName || selectedEvidence.length === 0) {
      return;
    }

    // In a real implementation, this would create a legal packet
    console.log("Creating packet:", {
      name: packetName,
      description: packetDescription,
      evidence: selectedEvidence,
    });

    // Reset form
    setPacketName("");
    setPacketDescription("");
    setSelectedEvidence([]);
  };

  const getLegalStrengthColor = (strength: string) => {
    switch (strength) {
      case "Conclusive":
        return "border-cyan-500 text-cyan-500";
      case "Strong":
        return "border-blue-500 text-blue-500";
      case "Moderate":
        return "border-yellow-500 text-yellow-500";
      case "Weak":
        return "border-orange-500 text-orange-500";
      default:
        return "border-gray-500 text-gray-500";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <Card className="border-accent/50 bg-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="w-6 h-6 text-accent" />
            Legal Preparation Workspace
          </CardTitle>
          <CardDescription>
            Organize your evidence into coherent legal packets for review, filing, or presenting to counsel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3 p-4 border border-border rounded-sm bg-card">
            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Important Note</p>
              <p className="text-sm text-muted-foreground">
                This tool helps you organize your evidence, but is not a substitute for legal advice. Always consult with a qualified attorney before taking legal action.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create New Packet */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="w-5 h-5 text-secondary" />
              New Legal Packet
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Packet Name *
              </label>
              <Input
                placeholder="e.g., Flight Harassment - Jan 2024"
                value={packetName}
                onChange={(e) => setPacketName(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Description
              </label>
              <Textarea
                placeholder="Brief description of what this packet contains..."
                value={packetDescription}
                onChange={(e) => setPacketDescription(e.target.value)}
                rows={4}
              />
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Selected Evidence</p>
              <div className="p-3 border border-border rounded-sm bg-muted/50">
                <p className="text-2xl font-bold text-secondary">
                  {selectedEvidence.length}
                </p>
                <p className="text-xs text-muted-foreground">
                  records selected
                </p>
              </div>
            </div>

            <Button
              onClick={handleCreatePacket}
              disabled={!packetName || selectedEvidence.length === 0}
              className="w-full bg-accent hover:bg-accent/80 text-accent-foreground"
            >
              <Folder className="w-4 h-4 mr-2" />
              Create Packet
            </Button>

            <Button
              variant="outline"
              className="w-full"
              disabled={selectedEvidence.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Export as PDF
            </Button>
          </CardContent>
        </Card>

        {/* Evidence Selection */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Select Evidence to Include
            </CardTitle>
            <CardDescription>
              Choose evidence records to add to your legal packet
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search evidence..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Evidence List */}
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Loading evidence...</p>
                </div>
              ) : filteredEvidence.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No evidence found</p>
                </div>
              ) : (
                filteredEvidence.map((record) => (
                  <div
                    key={record.id}
                    onClick={() => toggleEvidence(record.id)}
                    className={`p-4 border rounded-sm cursor-pointer transition-all ${
                      selectedEvidence.includes(record.id)
                        ? "border-secondary bg-secondary/10"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {selectedEvidence.includes(record.id) ? (
                          <CheckCircle className="w-5 h-5 text-secondary" />
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-border" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1">
                            <p className="font-medium truncate">
                              {record.source || "Unknown Source"}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {record.recordType || "General Record"}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={getLegalStrengthColor(record.legalStrength)}
                          >
                            {record.legalStrength || "Unknown"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          {record.timestamp && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(record.timestamp).toLocaleDateString()}
                            </span>
                          )}
                          {record.category && (
                            <Badge variant="outline" className="text-xs">
                              {record.category}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Existing Packets (Placeholder) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Folder className="w-5 h-5 text-primary" />
            Your Legal Packets
          </CardTitle>
          <CardDescription>
            Previously created legal packets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Folder className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No legal packets created yet</p>
            <p className="text-xs">Create your first packet above to get started</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
