import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

// Admin dashboard pages
import Home         from "./pages/Home";
import Members      from "./pages/Members";
import Receipts     from "./pages/Receipts";
import Analytics    from "./pages/Analytics";
import AdminSettings from "./pages/AdminSettings";

// User portal pages
import PortalHome     from "./pages/PortalHome";
import PortalReceipts from "./pages/PortalReceipts";
import PortalInsights from "./pages/PortalInsights";
import PortalBudget   from "./pages/PortalBudget";
import PortalSettings from "./pages/PortalSettings";

function Router() {
  return (
    <Switch>
      {/* ── Admin dashboard routes ── */}
      <Route path="/"          component={Home} />
      <Route path="/members"   component={Members} />
      <Route path="/receipts"  component={Receipts} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/settings"  component={AdminSettings} />

      {/* ── User portal routes ── */}
      <Route path="/portal"           component={PortalHome} />
      <Route path="/portal/receipts"  component={PortalReceipts} />
      <Route path="/portal/insights"  component={PortalInsights} />
      <Route path="/portal/budget"    component={PortalBudget} />
      <Route path="/portal/settings"  component={PortalSettings} />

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
