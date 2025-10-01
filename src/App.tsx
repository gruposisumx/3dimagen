import React, { useState, Suspense } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ImageGenerator from './components/ImageGenerator';
import VideoGenerator from './components/VideoGenerator';
import ModelBrowser from './components/ModelBrowser';
import ModelManager from './components/ModelManager';
import Settings from './components/Settings';

// Enhanced Loading component
const LoadingScreen = React.memo(() => (
  <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
      <p className="text-gray-600 dark:text-gray-400 text-lg">Loading AI Studio...</p>
      <p className="text-gray-500 dark:text-gray-500 text-sm mt-2">Initializing application...</p>
    </div>
  </div>
));

LoadingScreen.displayName = 'LoadingScreen';

function AppContent() {
  const { loading } = useAuth();
  const [currentView, setCurrentView] = useState('home');

  if (loading) {
    return <LoadingScreen />;
  }

  const renderContent = () => {
    switch (currentView) {
      case 'home':
        return <Dashboard onViewChange={setCurrentView} />;
      case 'image-generator':
        return <ImageGenerator />;
      case 'video-generator':
        return <VideoGenerator />;
      case 'model-browser':
        return <ModelBrowser />;
      case 'model-manager':
        return <ModelManager />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onViewChange={setCurrentView} />;
    }
  };

  return (
    <Layout currentView={currentView} onViewChange={setCurrentView}>
      <Suspense fallback={<LoadingScreen />}>
        {renderContent()}
      </Suspense>
    </Layout>
  );
}

function App() {
  return (
    <ErrorBoundary context="app_root">
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <AppContent />
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;