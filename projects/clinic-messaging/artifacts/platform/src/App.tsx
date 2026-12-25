import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { Landing } from "./pages/public/Landing";
import { Login } from "./pages/public/Login";
import { AdminLayout } from "./components/admin/AdminLayout";
import { Dashboard } from "./pages/admin/Dashboard";
import { Patients } from "./pages/admin/Patients";
import { PatientDetail } from "./pages/admin/PatientDetail";
import { Appointments } from "./pages/admin/Appointments";
import { CalendarPage } from "./pages/admin/Calendar";
import { Templates } from "./pages/admin/Templates";
import { Contents } from "./pages/admin/Contents";
import { Logs } from "./pages/admin/Logs";
import { Settings } from "./pages/admin/Settings";

import { MobileLayout } from "./components/mobile/MobileLayout";
import { MobileHome } from "./pages/mobile/MobileHome";
import { MobileAppointments } from "./pages/mobile/MobileAppointments";
import { MobileContents } from "./pages/mobile/MobileContents";
import { MobileNotifications } from "./pages/mobile/MobileNotifications";
import { MobileInfo } from "./pages/mobile/MobileInfo";

const queryClient = new QueryClient();

function AdminRouter() {
  return (
    <AdminLayout>
      <Switch>
        <Route path="/admin" component={Dashboard} />
        <Route path="/admin/patients" component={Patients} />
        <Route path="/admin/patients/:id" component={PatientDetail} />
        <Route path="/admin/appointments" component={Appointments} />
        <Route path="/admin/calendar" component={CalendarPage} />
        <Route path="/admin/templates" component={Templates} />
        <Route path="/admin/contents" component={Contents} />
        <Route path="/admin/logs" component={Logs} />
        <Route path="/admin/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AdminLayout>
  );
}

function MobileRouter() {
  return (
    <MobileLayout>
      <Switch>
        <Route path="/m" component={MobileHome} />
        <Route path="/m/:id" component={MobileHome} />
        <Route path="/m/:id/appointments" component={MobileAppointments} />
        <Route path="/m/:id/contents" component={MobileContents} />
        <Route path="/m/:id/notifications" component={MobileNotifications} />
        <Route path="/m/:id/info" component={MobileInfo} />
        <Route component={NotFound} />
      </Switch>
    </MobileLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/" component={Landing} />
            <Route path="/login" component={Login} />
            <Route path="/admin/*" component={AdminRouter} />
            <Route path="/admin" component={AdminRouter} />
            <Route path="/m/*" component={MobileRouter} />
            <Route path="/m" component={MobileRouter} />
            <Route component={NotFound} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
