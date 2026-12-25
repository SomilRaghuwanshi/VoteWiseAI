import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { MainLayout } from "@/layouts/MainLayout";
import { About } from "@/pages/About";
import { ActivityPage } from "@/pages/Activity";
import { AdminAnalytics } from "@/pages/AdminAnalytics";
import { Bookmarks } from "@/pages/Bookmarks";
import { Candidate } from "@/pages/Candidate";
import { Collections } from "@/pages/Collections";
import { Compare } from "@/pages/Compare";
import { Dashboard } from "@/pages/Dashboard";
import { DownloadsPage } from "@/pages/Downloads";
import { ElectionExplorer } from "@/pages/ElectionExplorer";
import { Home } from "@/pages/Home";
import { Login } from "@/pages/Login";
import { NotFound } from "@/pages/NotFound";
import { Profile } from "@/pages/Profile";
import { SearchHistoryPage } from "@/pages/SearchHistory";
import { SettingsPage } from "@/pages/Settings";
import { StateDashboard } from "@/pages/StateDashboard";
import { WorkspaceDetail } from "@/pages/WorkspaceDetail";
import { Workspaces } from "@/pages/Workspaces";

export function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <MainLayout>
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
          </MainLayout>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
