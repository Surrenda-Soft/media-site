import { useEffect } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { CampaignProvider } from './context/CampaignContext';
import { AdminPage } from './pages/AdminPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { PrivacyPage, TermsPage } from './pages/LegalPage';
import { LightUpAustraliaPage } from './pages/LightUpAustraliaPage';
import { MediaPage } from './pages/MediaPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { SocialsPage } from './pages/SocialsPage';
import { SupportUsPage } from './pages/SupportUsPage';
import { VisionPage } from './pages/VisionPage';
import { RouterProvider, useRouter } from './router';
import { applyRouteSeo } from './services/seo';

function AppShell() {
  const { route, search } = useRouter();

  useEffect(() => {
    applyRouteSeo(route);
  }, [route]);

  const renderPage = () => {
    switch (route) {
      case '/':
        return <HomePage />;
      case '/media':
        return <MediaPage />;
      case '/resources':
        return <ResourcesPage />;
      case '/socials':
        return <SocialsPage />;
      case '/light-up-australia':
        return <LightUpAustraliaPage />;
      case '/contact':
        return <ContactPage key={search} />;
      case '/supportus-today-gdday':
        return <SupportUsPage key={search} />;
      case '/vision':
        return <VisionPage />;
      case '/privacy':
        return <PrivacyPage />;
      case '/terms':
        return <TermsPage />;
      case '/admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main id="main-content" style={{ flex: 1 }}>
        {renderPage()}
      </main>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <CampaignProvider>
      <RouterProvider>
        <AppShell />
      </RouterProvider>
    </CampaignProvider>
  );
}

export default App;
