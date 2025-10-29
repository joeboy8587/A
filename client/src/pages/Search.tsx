import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search as SearchIcon, Sparkles, Filter, X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { EvidenceRecord } from "@shared/schema";

export default function Search() {
  const [query, setQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const searchMutation = useMutation({
    mutationFn: async (searchQuery: string) => {
      return apiRequest<{ results: EvidenceRecord[]; insights: string }>(
        "POST",
        "/api/search",
        { query: searchQuery, filters: activeFilters }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/search-history"] });
    },
  });

  const { data: searchHistory } = useQuery<Array<{ id: string; query: string; createdAt: string }>>({
    queryKey: ["/api/search-history"],
  });

  const handleSearch = () => {
    if (query.trim()) {
      searchMutation.mutate(query);
    }
  };

  const removeFilter = (filter: string) => {
    setActiveFilters(activeFilters.filter((f) => f !== filter));
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-primary pb-4">
        <h1 className="text-4xl font-bold font-mono tracking-wider text-primary uppercase">
          ADVANCED SEARCH
        </h1>
        <p className="text-sm text-muted-foreground font-mono mt-1">
          AI-POWERED EVIDENCE DISCOVERY
        </p>
      </div>

      {/* Search Interface */}
      <Card className="p-6 border-2 border-primary">
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="DESCRIBE WHAT YOU'RE LOOKING FOR..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="pl-12 h-12 font-mono bg-background border-primary text-lg"
                data-testid="input-search-query"
              />
            </div>
            <Button
              onClick={handleSearch}
              disabled={searchMutation.isPending || !query.trim()}
              className="h-12 px-6"
              data-testid="button-search"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              ANALYZE
            </Button>
          </div>

          {/* Active Filters */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mr-2">
                FILTERS:
              </p>
              {activeFilters.map((filter) => (
                <Badge
                  key={filter}
                  variant="outline"
                  className="font-mono cursor-pointer hover-elevate"
                  onClick={() => removeFilter(filter)}
                >
                  {filter}
                  <X className="w-3 h-3 ml-1" />
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Search Results */}
      {searchMutation.data && (
        <Card className="p-6 border-2 border-secondary" data-testid="card-search-results">
          <h2 className="text-lg font-bold font-mono uppercase tracking-wider text-secondary mb-4">
            ANALYSIS RESULTS
          </h2>

          {/* AI Insights */}
          <div className="mb-6 p-4 bg-muted rounded-sm">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
              AI INSIGHTS
            </p>
            <p className="text-sm font-mono text-foreground whitespace-pre-wrap">
              {searchMutation.data.insights}
            </p>
          </div>

          {/* Results */}
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono mb-2">
              FOUND {searchMutation.data.results.length} MATCHING RECORDS
            </p>
            {searchMutation.data.results.map((record) => (
              <Card
                key={record.id}
                className="p-4 border border-card-border hover-elevate"
                data-testid={`result-${record.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="font-mono text-xs">
                        {record.recordType}
                      </Badge>
                      {record.legalStrength && (
                        <Badge variant="outline" className="font-mono text-xs">
                          {record.legalStrength}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-mono text-foreground">
                      {record.description || "No description"}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}

      {/* Search History */}
      {searchHistory && searchHistory.length > 0 && (
        <Card className="p-6 border-2 border-accent" data-testid="card-search-history">
          <h2 className="text-lg font-bold font-mono uppercase tracking-wider text-accent mb-4">
            RECENT SEARCHES
          </h2>
          <div className="space-y-2">
            {searchHistory.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="p-3 bg-muted rounded-sm cursor-pointer hover-elevate"
                onClick={() => setQuery(item.query)}
                data-testid={`history-${item.id}`}
              >
                <p className="text-sm font-mono text-foreground">{item.query}</p>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Loading State */}
      {searchMutation.isPending && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Sparkles className="w-12 h-12 mx-auto mb-4 text-primary animate-pulse" />
            <p className="text-sm text-muted-foreground font-mono">
              ANALYZING EVIDENCE DATABASE...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
