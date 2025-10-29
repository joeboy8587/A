import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Download, Brain, ChevronRight } from "lucide-react";
import type { EvidenceRecord } from "@shared/schema";

export default function Evidence() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<EvidenceRecord | null>(null);

  const { data: records, isLoading } = useQuery<EvidenceRecord[]>({
    queryKey: ["/api/evidence", searchTerm],
  });

  const getStrengthColor = (strength: string | null) => {
    switch (strength?.toLowerCase()) {
      case "conclusive":
        return "border-primary text-primary";
      case "strong":
        return "border-secondary text-secondary";
      case "moderate":
        return "border-accent text-accent";
      default:
        return "border-muted-foreground text-muted-foreground";
    }
  };

  return (
    <div className="flex h-full">
      {/* Evidence List */}
      <div className="flex-1 flex flex-col border-r border-primary">
        {/* Search Header */}
        <div className="p-6 border-b border-primary bg-card">
          <h1 className="text-2xl font-bold font-mono uppercase tracking-wider text-primary mb-4">
            EVIDENCE BROWSER
          </h1>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="SEARCH RECORDS..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 font-mono bg-background border-primary"
                data-testid="input-search"
              />
            </div>
            <Button variant="outline" size="icon" data-testid="button-filter">
              <Filter className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" data-testid="button-export">
              <Download className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Evidence Table */}
        <div className="flex-1 overflow-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-muted-foreground font-mono">LOADING EVIDENCE...</p>
            </div>
          ) : (
            <div className="space-y-2">
              {records?.map((record) => (
                <Card
                  key={record.id}
                  className={`p-4 border-2 cursor-pointer hover-elevate active-elevate-2 ${
                    selectedRecord?.id === record.id ? "border-primary" : "border-card-border"
                  }`}
                  onClick={() => setSelectedRecord(record)}
                  data-testid={`card-evidence-${record.id}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {record.recordType}
                        </Badge>
                        {record.legalStrength && (
                          <Badge
                            variant="outline"
                            className={`font-mono text-xs ${getStrengthColor(record.legalStrength)}`}
                          >
                            {record.legalStrength}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-mono text-foreground line-clamp-2">
                        {record.description || "No description available"}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono mt-2">
                        {new Date(record.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  </div>
                </Card>
              ))}
              {records?.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground font-mono">NO RECORDS FOUND</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Detail Panel */}
      <div className="w-1/3 flex flex-col bg-card">
        {selectedRecord ? (
          <>
            <div className="p-6 border-b border-primary">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-lg font-bold font-mono uppercase tracking-wider text-primary">
                  RECORD DETAILS
                </h2>
                <Button variant="outline" size="sm" data-testid="button-analyze">
                  <Brain className="w-4 h-4 mr-2" />
                  ANALYZE
                </Button>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-1">
                    TYPE
                  </p>
                  <Badge variant="outline" className="font-mono">
                    {selectedRecord.recordType}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-1">
                    TIMESTAMP
                  </p>
                  <p className="text-sm font-mono">
                    {new Date(selectedRecord.timestamp).toLocaleString()}
                  </p>
                </div>
                {selectedRecord.legalStrength && (
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-1">
                      LEGAL STRENGTH
                    </p>
                    <Badge
                      variant="outline"
                      className={`font-mono ${getStrengthColor(selectedRecord.legalStrength)}`}
                    >
                      {selectedRecord.legalStrength}
                    </Badge>
                  </div>
                )}
                {selectedRecord.actionability && (
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-1">
                      ACTIONABILITY
                    </p>
                    <p className="text-sm font-mono">{selectedRecord.actionability}</p>
                  </div>
                )}
                {selectedRecord.category && (
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-1">
                      CATEGORY
                    </p>
                    <Badge variant="outline" className="font-mono">
                      {selectedRecord.category}
                    </Badge>
                  </div>
                )}
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
                DESCRIPTION
              </p>
              <p className="text-sm font-mono text-foreground whitespace-pre-wrap">
                {selectedRecord.description || "No description available"}
              </p>
              {selectedRecord.metadata && (
                <>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2 mt-6">
                    METADATA
                  </p>
                  <pre className="text-xs font-mono bg-muted p-4 rounded-sm overflow-auto">
                    {JSON.stringify(selectedRecord.metadata, null, 2)}
                  </pre>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground font-mono">
              SELECT A RECORD TO VIEW DETAILS
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
