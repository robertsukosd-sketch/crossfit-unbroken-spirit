import { useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import EventsAdminPage from './pages/EventsAdmin';
import About from './pages/About';
import Contact from './pages/Contact';
import Articles from './pages/Articles';
import ArticleDetail from './pages/ArticleDetail';
import ArticlesAdmin from './pages/ArticlesAdmin';
import AntrenamentDeGrup from './pages/AntrenamentDeGrup';
import Program from './pages/Program';
import Profile from './pages/Profile';
import Rezultate from './pages/Rezultate';
import ProgramAdmin from './pages/ProgramAdmin';
import AdminRoute from '@/components/AdminRoute';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ThemeProvider } from '@/lib/theme';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const CLEAN_LINK_PATHS = [
  'drop-in',
  'parteneri',
  'book-free-session',
  'clasa-gratis',
  'cookies-ro',
  'cookies-en',
  'privacy-policy-ro',
  'privacy-policy-en',
  'terms-and-conditions-ro',
  'terms-and-conditions-en',
];

const EncodedHashRedirect = () => {
  const location = useLocation();
  const encodedHash = location.pathname.match(/^\/%23(.+)$/)?.[1];

  if (encodedHash) {
    window.history.replaceState(null, '', `/#${encodedHash}${location.search || ''}`);
  }

  return null;
};

const LegacyProgramRedirect = () => {
  const location = useLocation();
  return <Navigate to={`/competitor-programming${location.search || ''}`} replace />;
};

const LoginRedirect = ({ navigateToLogin }) => {
  useEffect(() => {
    navigateToLogin();
  }, [navigateToLogin]);
  return null;
};

const MainOrCalendar = () => (
  <LayoutWrapper currentPageName={mainPageKey}>
    <MainPage />
  </LayoutWrapper>
);

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      return <LoginRedirect navigateToLogin={navigateToLogin} />;
    }
  }

  // Render the main app
  return (
    <>
      <EncodedHashRedirect />
      <Routes>
      <Route path="/" element={<MainOrCalendar />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/articole" element={<Articles />} />
      <Route path="/articole/:slug" element={<ArticleDetail />} />
      <Route path="/articles-admin-x7k2-art" element={<AdminRoute><ArticlesAdmin /></AdminRoute>} />
      <Route path="/antrenament-de-grup-bucuresti" element={<AntrenamentDeGrup />} />
      <Route path="/program" element={<LegacyProgramRedirect />} />
      <Route path="/competitor-programming" element={<Program />} />
      <Route path="/profil" element={<Profile />} />
      <Route path="/rezultate" element={<Rezultate />} />
      <Route path="/program-admin-x7k2-9pqr" element={<AdminRoute><ProgramAdmin /></AdminRoute>} />
      {CLEAN_LINK_PATHS.map((path) => (
        <Route
          key={`clean-${path}`}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={mainPageKey}>
              <MainPage />
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="/events-admin-x7k2-9pqr" element={<AdminRoute><EventsAdminPage /></AdminRoute>} />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </>
  );
};


function App() {

  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <NavigationTracker />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App