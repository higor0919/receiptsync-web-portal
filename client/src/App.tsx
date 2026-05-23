import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

// Landing selector
import Landing from "./pages/Landing";

// Admin dashboard pages
import Home          from "./pages/Home";
import Members       from "./pages/Members";
import Receipts      from "./pages/Receipts";
import Analytics     from "./pages/Analytics";
import AdminSettings from "./pages/AdminSettings";

// User portal pages
import PortalHome     from "./pages/PortalHome";
import PortalReceipts from "./pages/PortalReceipts";
import PortalInsights from "./pages/PortalInsights";
import PortalBudget   from "./pages/PortalBudget";
import PortalSettings from "./pages/PortalSettings";

// Invite acceptance
import AcceptInvite from "./pages/AcceptInvite";

function Router() {
  return (
    <Switch>
      {/* ── Landing selector ── */}
      <Route path="/" component={Landing} />

      {/* ── Admin dashboard routes ── */}
      <Route path="/admin"            component={Home} />
      <Route path="/admin/members"    component={Members} />
      <Route path="/admin/receipts"   component={Receipts} />
      <Route path="/admin/analytics"  component={Analytics} />
      <Route path="/admin/settings"   component={AdminSettings} />

      {/* ── User portal routes ── */}
      <Route path="/portal"           component={PortalHome} />
      <Route path="/portal/receipts"  component={PortalReceipts} />
      <Route path="/portal/insights"  component={PortalInsights} />
      <Route path="/portal/budget"    component={PortalBudget} />
      <Route path="/portal/settings"  component={PortalSettings} />

      {/* ── Invite acceptance ── */}
      <Route path="/invite/:token" component={AcceptInvite} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
