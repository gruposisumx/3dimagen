import React, { useState, useEffect } from 'react';
import { Menu, X, Home, Image, Video, Search, Settings, User, Zap, Database, Sun, Moon, Monitor } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToastContext } from '../contexts/ToastContext';
import { ErrorBoundary } from './ErrorBoundary';
import { guestService } from '../services/guestService';
import AuthModal from './Auth/AuthModal';
import DatabaseStatus from './DatabaseStatus';
import DatabaseSetupWizard from './DatabaseSetupWizard';

interface LayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
}

export default function Layout({ children, currentView, onViewChange }: LayoutProps) {
  const { user, profile, signOut, connectionError } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showError, showSuccess } = useToastContext();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [setupWizardOpen, setSetupWizardOpen] = useState(false);
  const [guestLimits, setGuestLimits] = useState(guestService.getGuestLimits());

  // Update guest limits periodically
  useEffect(() => {
    if (!user) {
      const interval = setInterval(() => {
        setGuestLimits(guestService.getGuestLimits());
      }, 60000); // Update every minute

      return () => clearInterval(interval);
    }
  }, [user]);

  // Show connection error as toast
  useEffect(() => {
    if (connectionError) {
      showError(
        'Database Connection Error',
        connectionError,
        0, // Don't auto-dismiss
        {
          label: 'Setup Guide',
          onClick: () => setSetupWizardOpen(true)
        }
      );
    }
  }, [connectionError, showError]);
  const navigation = [
    { id: 'home', name: 'Dashboard', icon: Home },
    { id: 'image-generator', name: 'Image Generator', icon: Image },
    { id: 'video-generator', name: 'Video Generator', icon: Video },
    { id: 'model-browser', name: 'Model Browser', icon: Search },
    { id: 'model-manager', name: 'Model Manager', icon: Database },
    { id: 'settings', name: 'Settings', icon: Settings },
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      setSidebarOpen(false);
      showSuccess('Signed Out', 'You have been successfully signed out.');
    } catch (error) {
      showError('Sign Out Error', 'Failed to sign out. Please try again.');
    }
  };

  const getThemeIcon = () => {
    switch (theme) {
      case 'light': return Sun;
      case 'dark': return Moon;
      case 'system': return Monitor;
      default: return Sun;
    }
  };

  const cycleTheme = () => {
    const themes: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
    const currentIndex = themes.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  const ThemeIcon = getThemeIcon();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 shadow-lg transform ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
              <Database className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white">AI Studio</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-6 px-3">
          <div className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onViewChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-gradient-primary text-white shadow-orange'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {item.name}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Database Status */}
        <div className="mt-6 px-3">
          <DatabaseStatus />
        </div>

        {/* User Section */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-gray-200 dark:border-gray-700">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center space-x-3 px-3 py-3 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/30 dark:to-teal-900/30 rounded-xl border-2 border-green-200 dark:border-green-800">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center shadow-lg">
                  <User className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                      {profile?.full_name || user.email?.split('@')[0]}
                    </p>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <Zap className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-bold text-gray-900 dark:text-white">
                        {profile?.credits || 0}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-gray-400">créditos</span>
                    </div>
                    <span className="text-xs px-2 py-0.5 bg-green-500 text-white rounded-full font-medium">
                      Activo
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="w-full text-left px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors border border-red-200 dark:border-red-800"
              >
                Cerrar Sesión
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="px-3 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-center space-x-2 mb-1">
                  <User className="h-4 w-4 text-blue-500" />
                  <span className="text-xs font-medium text-blue-700 dark:text-blue-300">Modo Invitado</span>
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  {guestLimits.maxGenerations - guestLimits.currentGenerations} generaciones restantes
                </p>
                <p className="text-xs text-blue-500 dark:text-blue-500">
                  Se restablece en {guestService.getTimeUntilReset()}
                </p>
              </div>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="w-full bg-gradient-primary text-white py-2.5 px-4 rounded-lg hover:shadow-orange transition-all duration-200 font-bold text-sm"
              >
                Iniciar Sesión
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 lg:ml-0">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between h-16 px-6">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                {navigation.find(nav => nav.id === currentView)?.name || 'Dashboard'}
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              {connectionError && (
                <button
                  onClick={() => setSetupWizardOpen(true)}
                  className="flex items-center space-x-2 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm hover:bg-yellow-200 transition-colors"
                >
                  <Database className="h-4 w-4" />
                  <span>Setup Required</span>
                </button>
              )}
              
              <button
                onClick={cycleTheme}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={`Current theme: ${theme}`}
              >
                <ThemeIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">
          <ErrorBoundary context={`layout_${currentView}`}>
            {children}
          </ErrorBoundary>
        </main>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Modals */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <DatabaseSetupWizard
        isOpen={setupWizardOpen}
        onClose={() => setSetupWizardOpen(false)}
        onComplete={() => {
          // Refresh the page or update state after successful setup
          window.location.reload();
        }}
      />
    </div>
  );
}