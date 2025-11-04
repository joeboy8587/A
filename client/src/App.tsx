import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import Dashboard from "@/pages/Dashboard";
import CommandCenter from "@/pages/CommandCenter";
import Evidence from "@/pages/Evidence";
import Search from "@/pages/Search";
import Analysis from "@/pages/Analysis";
import Chat from "@/pages/Chat";
import Legal from "@/pages/Legal";
import Narrative from "@/pages/Narrative";
import Statistics from "@/pages/Statistics";
import EvidenceLinking from "@/pages/EvidenceLinking";
import Timeline from "@/pages/Timeline";
import Import from "@/pages/Import";
import ActionableViolations from "@/pages/ActionableViolations";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/command-center" component={CommandCenter} />
      <Route path="/evidence" component={Evidence} />
      <Route path="/search" component={Search} />
      <Route path="/analysis" component={Analysis} />
      <Route path="/statistics" component={Statistics} />
      <Route path="/linking" component={EvidenceLinking} />
      <Route path="/timeline" component={Timeline} />
      <Route path="/import" component={Import} />
      <Route path="/chat" component={Chat} />
      <Route path="/legal" component={Legal} />
      <Route path="/narrative" component={Narrative} />
      <Route path="/actionable-violations" component={ActionableViolations} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1">
              <header className="flex items-center justify-between h-14 px-4 border-b border-primary bg-card">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-mono text-muted-foreground">
                    SYSTEM ACTIVE
                  </span>
                </div>
              </header>
              <main className="flex-1 overflow-auto">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
