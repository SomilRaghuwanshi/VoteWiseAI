import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { MainLayout } from "@/layouts/MainLayout";
import { Home } from "@/pages/Home";

const About = lazy(() => import("@/pages/About").then((m) => ({ default: m.About })));
const ActivityPage = lazy(() =>
  import("@/pages/Activity").then((m) => ({ default: m.ActivityPage }))
);
const AdminAnalytics = lazy(() =>
  import("@/pages/AdminAnalytics").then((m) => ({ default: m.AdminAnalytics }))
);
const Bookmarks = lazy(() =>
  import("@/pages/Bookmarks").then((m) => ({ default: m.Bookmarks }))
);
const Candidate = lazy(() =>
  import("@/pages/Candidate").then((m) => ({ default: m.Candidate }))
);
const Collections = lazy(() =>
  import("@/pages/Collections").then((m) => ({ default: m.Collections }))
);
const Compare = lazy(() =>
  import("@/pages/Compare").then((m) => ({ default: m.Compare }))
);
const Dashboard = lazy(() =>
  import("@/pages/Dashboard").then((m) => ({ default: m.Dashboard }))
);
const DownloadsPage = lazy(() =>
  import("@/pages/Downloads").then((m) => ({ default: m.DownloadsPage }))
);
const ElectionExplorer = lazy(() =>
  import("@/pages/ElectionExplorer").then((m) => ({ default: m.ElectionExplorer }))
);
const Login = lazy(() => import("@/pages/Login").then((m) => ({ default: m.Login })));
const NotFound = lazy(() =>
  import("@/pages/NotFound").then((m) => ({ default: m.NotFound }))
);
const Profile = lazy(() =>
  import("@/pages/Profile").then((m) => ({ default: m.Profile }))
);
const SearchHistoryPage = lazy(() =>
  import("@/pages/SearchHistory").then((m) => ({ default: m.SearchHistoryPage }))
);
const SettingsPage = lazy(() =>
  import("@/pages/Settings").then((m) => ({ default: m.SettingsPage }))
);
const StateDashboard = lazy(() =>
  import("@/pages/StateDashboard").then((m) => ({ default: m.StateDashboard }))
);
const WorkspaceDetail = lazy(() =>
  import("@/pages/WorkspaceDetail").then((m) => ({ default: m.WorkspaceDetail }))
);
const Workspaces = lazy(() =>
  import("@/pages/Workspaces").then((m) => ({ default: m.Workspaces }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-10 w-64 animate-pulse rounded-2xl bg-[#F3F0FF] dark:bg-[#191B3A]" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="h-36 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 dark:border-[#2C2F5A] dark:bg-[#11132B]"
          />
        ))}
      </div>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <MainLayout>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/explorer" element={<ElectionExplorer />} />
                <Route path="/explorer/state/:stateName" element={<StateDashboard />} />
                <Route path="/search" element={<Candidate />} />
                <Route path="/compare" element={<Compare />} />
                <Route path="/candidates" element={<Candidate />} />
                <Route path="/candidates/:id" element={<Candidate />} />
                <Route path="/candidate" element={<Candidate />} />
                <Route path="/candidate/:id" element={<Candidate />} />
                <Route path="/about" element={<About />} />

                {/* Authenticated Civic Research Workspace Routes */}
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/workspaces" element={<ProtectedRoute><Workspaces /></ProtectedRoute>} />
                <Route path="/workspaces/:id" element={<ProtectedRoute><WorkspaceDetail /></ProtectedRoute>} />
                <Route path="/bookmarks" element={<ProtectedRoute><Bookmarks /></ProtectedRoute>} />
                <Route path="/collections" element={<ProtectedRoute><Collections /></ProtectedRoute>} />
                <Route path="/activity" element={<ProtectedRoute><ActivityPage /></ProtectedRoute>} />
                <Route path="/search-history" element={<ProtectedRoute><SearchHistoryPage /></ProtectedRoute>} />
                <Route path="/downloads" element={<ProtectedRoute><DownloadsPage /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute><AdminAnalytics /></ProtectedRoute>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </MainLayout>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
