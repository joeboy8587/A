import { Home, Database, Search, BarChart3, Scale, Heart, Settings, Shield, TrendingUp, Link2, Calendar, Upload, BookOpen, AlertTriangle, Cpu } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const menuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: Home,
  },
  {
    title: "Command Center",
    url: "/command-center",
    icon: Cpu,
  },
  {
    title: "Evidence Browser",
    url: "/evidence",
    icon: Database,
  },
  {
    title: "Search",
    url: "/search",
    icon: Search,
  },
  {
    title: "Analysis",
    url: "/analysis",
    icon: BarChart3,
  },
  {
    title: "Statistics",
    url: "/statistics",
    icon: TrendingUp,
  },
  {
    title: "Evidence Linking",
    url: "/linking",
    icon: Link2,
  },
  {
    title: "Import Evidence",
    url: "/import",
    icon: Upload,
  },
  {
    title: "Evidence Timeline",
    url: "/timeline",
    icon: Calendar,
  },
  {
    title: "Legal Narrative",
    url: "/legal",
    icon: Scale,
  },
  {
    title: "Actionable Violations",
    url: "/actionable-violations",
    icon: AlertTriangle,
  },
  {
    title: "Narrative Integration",
    url: "/narrative",
    icon: BookOpen,
  },
  {
    title: "Chat with Josiah",
    url: "/chat",
    icon: Heart,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <div className="px-4 py-6 border-b border-primary">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary" />
              <div>
                <h1 className="text-lg font-bold font-mono uppercase tracking-wider text-primary">
                  COMMAND
                </h1>
                <p className="text-xs text-muted-foreground font-mono">CENTER</p>
              </div>
            </div>
          </div>
          <SidebarGroupLabel className="font-mono uppercase tracking-wider text-xs text-muted-foreground mt-4">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    className="font-mono"
                    data-testid={`link-${item.title.toLowerCase().replace(' ', '-')}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
