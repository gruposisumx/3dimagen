import React from 'react';
import { Image, Video, Download, Zap, Clock, CheckCircle, ArrowRight, User, CreditCard, Settings, Sparkles, TrendingUp, Star, Play, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { settingsService } from '../services/settingsService';
import { generationService } from '../services/generationService';
import { guestService } from '../services/guestService';
import AuthModal from './Auth/AuthModal';
import CreditsModal from './Credits/CreditsModal';
import DatabaseSetupAlert from './DatabaseSetupAlert';
import MigrationGuide from './MigrationGuide';

interface DashboardProps {
  onViewChange: (view: string) => void;
}

export default function Dashboard({ onViewChange }: DashboardProps) {
  const { user, profile, loading, connectionError } = useAuth();
  const [hasApiKeys, setHasApiKeys] = React.useState(false);
  const [recentGenerations, setRecentGenerations] = React.useState<any[]>([]);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [creditsModalOpen, setCreditsModalOpen] = React.useState(false);
  const [generationsLoading, setGenerationsLoading] = React.useState(false);
  const [showDatabaseAlert, setShowDatabaseAlert] = React.useState(false);
  const [showMigrationGuide, setShowMigrationGuide] = React.useState(false);
  const [guestLimits, setGuestLimits] = React.useState(guestService.getGuestLimits());

  // Show database setup alert if there's a connection error
  React.useEffect(() => {
    if (connectionError) {
      if (connectionError.includes('base de datos') || connectionError.includes('migración')) {
        setShowDatabaseAlert(true);
      }
    }
  }, [connectionError]);

  React.useEffect(() => {
    const settings = settingsService.getSettings();
    const hasKeys = !!(
      settings.stabilityApiKey || 
      settings.replicateApiKey || 
      settings.huggingfaceApiKey
    );
    setHasApiKeys(hasKeys);

    const unsubscribe = settingsService.subscribe((newSettings) => {
      const hasKeys = !!(
        newSettings.stabilityApiKey || 
        newSettings.replicateApiKey || 
        newSettings.huggingfaceApiKey
      );
      setHasApiKeys(hasKeys);
    });

    return unsubscribe;
  }, []);

  // Update guest limits periodically
  React.useEffect(() => {
    const interval = setInterval(() => {
      setGuestLimits(guestService.getGuestLimits());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Load recent generations for authenticated users
  React.useEffect(() => {
    if (user && !loading) {
      loadRecentGenerations();
    }
  }, [user, loading, connectionError]);

  const loadRecentGenerations = React.useCallback(async () => {
    if (!user || connectionError) {
      setGenerationsLoading(false);
      return;
    }
    
    setGenerationsLoading(true);
    try {
      const { generations, error } = await generationService.getUserGenerations(user.id, 4);
      if (!error && generations) {
        setRecentGenerations(generations);
      }
    } catch (error) {
      console.error('Error loading recent generations:', error);
    } finally {
      setGenerationsLoading(false);
    }
  }, [user, loading]);

  const handleQuickAction = (action: string) => {
    onViewChange(action);
  };

  const getWelcomeMessage = () => {
    if (connectionError) {
      return 'Welcome to AI Studio (Offline Mode)';
    }
    
    if (loading) return 'Loading...';
    if (!user) return 'Welcome to AI Studio';
    return `Welcome back, ${profile?.full_name || user.email?.split('@')[0] || 'Creator'}!`;
  };

  const getSubtitleMessage = () => {
    if (connectionError) {
      return 'Database connection unavailable. Some features may be limited. Please check your Supabase configuration.';
    }
    
    if (loading) return 'Please wait...';
    if (!user) return 'Create stunning images and videos with AI. Sign in to get started and track your generations.';
    
    const creditsText = `You have ${profile?.credits || 0} credits available for generating content.`;
    const apiKeyWarning = !hasApiKeys ? ' Configure an API key in Settings to generate real content.' : '';
    
    return creditsText + apiKeyWarning;
  };

  const stats = [
    { 
      title: 'Credits Available', 
      value: user ? (profile?.credits || 0).toString() : '0', 
      change: user ? 'Ready to use' : 'Sign in required', 
      icon: Zap, 
      color: 'from-primary-500 to-orange-600',
      bgColor: 'bg-gradient-to-br from-primary-50 to-orange-50 dark:from-primary-900/20 dark:to-orange-900/20',
      action: user ? () => setCreditsModalOpen(true) : () => setAuthModalOpen(true)
    },
    { 
      title: 'Images Generated', 
      value: user ? recentGenerations.filter(g => g.type === 'image').length.toString() : '0', 
      change: user ? 'Recent activity' : 'Sign in to track', 
      icon: Image, 
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20',
      action: () => handleQuickAction('image-generator')
    },
    { 
      title: 'Videos Created', 
      value: user ? recentGenerations.filter(g => g.type === 'video').length.toString() : '0', 
      change: user ? 'Recent activity' : 'Sign in to track', 
      icon: Video, 
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20',
      action: () => handleQuickAction('video-generator')
    },
    { 
      title: 'Account Status', 
      value: user ? (profile?.subscription_status || 'Free').charAt(0).toUpperCase() + (profile?.subscription_status || 'Free').slice(1) : 'Guest', 
      change: user ? 'Active' : 'Not signed in', 
      icon: Star, 
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20',
      action: user ? () => onViewChange('settings') : () => setAuthModalOpen(true)
    },
  ];

  const mockGenerations = [
    { 
      id: 1, 
      type: 'image', 
      result_url: 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=2', 
      prompt: 'Cyberpunk city at sunset with neon lights', 
      status: 'completed',
      created_at: new Date().toISOString()
    },
    { 
      id: 2, 
      type: 'video', 
      result_url: 'https://images.pexels.com/photos/3861972/pexels-photo-3861972.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=2', 
      prompt: 'Floating islands in the sky with waterfalls', 
      status: 'processing',
      created_at: new Date().toISOString()
    },
    { 
      id: 3, 
      type: 'image', 
      result_url: 'https://images.pexels.com/photos/3861458/pexels-photo-3861458.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=2', 
      prompt: 'Medieval castle on mountain peak', 
      status: 'completed',
      created_at: new Date().toISOString()
    },
  ];

  const displayGenerations = user ? recentGenerations : mockGenerations;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className={`relative overflow-hidden rounded-2xl p-8 text-white shadow-2xl ${
        user ? 'bg-gradient-to-br from-green-600 via-teal-600 to-blue-600' : 'bg-gradient-hero'
      }`}>
        <div className="absolute inset-0 bg-black bg-opacity-20"></div>
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-sm ${
                user ? 'bg-white bg-opacity-30' : 'bg-white bg-opacity-20'
              }`}>
                {user ? <User className="h-6 w-6 text-white" /> : <Sparkles className="h-6 w-6 text-white" />}
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-2">
                  {getWelcomeMessage()}
                </h1>
                <p className={`text-lg ${user ? 'text-green-100' : 'text-orange-100'}`}>
                  {getSubtitleMessage()}
                </p>
              </div>
            </div>
            {user && profile && (
              <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-2xl p-4 text-center min-w-[120px]">
                <div className="flex items-center justify-center space-x-2 mb-1">
                  <Zap className="h-5 w-5 text-yellow-300" />
                  <span className="text-3xl font-bold">{profile.credits}</span>
                </div>
                <p className="text-xs text-white text-opacity-80">Créditos disponibles</p>
              </div>
            )}
          </div>
          
          <div className="flex flex-wrap gap-4 mb-6">
            <button
              onClick={() => handleQuickAction('image-generator')}
              className={`px-6 py-3 rounded-xl transition-all duration-200 flex items-center space-x-3 backdrop-blur-sm group ${
                user
                  ? 'bg-white bg-opacity-30 hover:bg-opacity-40 shadow-lg'
                  : 'bg-white bg-opacity-20 hover:bg-opacity-30'
              }`}
            >
              <Image className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span className="font-medium">Generar Imagen</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => handleQuickAction('video-generator')}
              className={`px-6 py-3 rounded-xl transition-all duration-200 flex items-center space-x-3 backdrop-blur-sm group ${
                user
                  ? 'bg-white bg-opacity-30 hover:bg-opacity-40 shadow-lg'
                  : 'bg-white bg-opacity-20 hover:bg-opacity-30'
              }`}
            >
              <Video className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span className="font-medium">Generar Video</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>
            {user ? (
              <button
                onClick={() => setCreditsModalOpen(true)}
                className="bg-yellow-500 hover:bg-yellow-600 px-6 py-3 rounded-xl transition-all duration-200 flex items-center space-x-3 shadow-lg group"
              >
                <Zap className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span className="font-medium">Comprar Créditos</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="bg-primary-500 hover:bg-primary-600 px-6 py-3 rounded-xl transition-all duration-200 flex items-center space-x-3 shadow-orange group"
              >
                <User className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span className="font-medium">Iniciar Sesión</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>

          {/* Status Messages */}
          {!user && (
            <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm space-y-2">
              <p className="text-sm text-orange-100">
                <Sparkles className="inline h-4 w-4 mr-2" />
                <strong>Comenzar:</strong> Inicia sesión para rastrear tus generaciones, gestionar créditos y acceder a todas las funciones.
              </p>
              <p className="text-sm text-orange-100">
                <Zap className="inline h-4 w-4 mr-2" />
                <strong>Modo Invitado:</strong> {guestLimits.maxGenerations - guestLimits.currentGenerations} generaciones gratuitas restantes hoy (se restablece en {guestService.getTimeUntilReset()})
              </p>
            </div>
          )}

          {user && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-300" />
                  <span className="font-semibold text-sm">Estado de Cuenta</span>
                </div>
                <p className="text-2xl font-bold capitalize">{profile?.subscription_status || 'Free'}</p>
                <p className="text-xs text-white text-opacity-70 mt-1">Plan activo</p>
              </div>

              <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center space-x-2 mb-2">
                  <User className="h-5 w-5 text-blue-300" />
                  <span className="font-semibold text-sm">Sesión Activa</span>
                </div>
                <p className="text-lg font-bold">{profile?.full_name || user.email?.split('@')[0]}</p>
                <p className="text-xs text-white text-opacity-70 mt-1">{user.email}</p>
              </div>

              {profile && profile.credits < 10 ? (
                <div className="bg-yellow-500 bg-opacity-40 rounded-xl p-4 backdrop-blur-sm border-2 border-yellow-300">
                  <div className="flex items-center space-x-2 mb-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-200" />
                    <span className="font-semibold text-sm">Créditos Bajos</span>
                  </div>
                  <p className="text-2xl font-bold">{profile.credits} créditos</p>
                  <button
                    onClick={() => setCreditsModalOpen(true)}
                    className="text-xs underline hover:text-yellow-100 font-medium mt-1"
                  >
                    Comprar más créditos
                  </button>
                </div>
              ) : (
                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-2 mb-2">
                    <Zap className="h-5 w-5 text-yellow-300" />
                    <span className="font-semibold text-sm">Créditos</span>
                  </div>
                  <p className="text-2xl font-bold">{profile?.credits || 0} disponibles</p>
                  <p className="text-xs text-white text-opacity-70 mt-1">Listo para usar</p>
                </div>
              )}
            </div>
          )}

          {user && !hasApiKeys && (
            <div className="bg-yellow-500 bg-opacity-30 rounded-xl p-4 backdrop-blur-sm mt-3">
              <p className="text-sm text-yellow-100">
                <Settings className="inline h-4 w-4 mr-2" />
                <strong>API Configuration Required:</strong> Configure an API key in 
                <button 
                  onClick={() => onViewChange('settings')}
                  className="underline ml-1 hover:text-white font-medium"
                >
                  Settings
                </button> to generate real content.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Connection Error Warning */}
      {connectionError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            <div>
              <h3 className="text-lg font-medium text-red-900 dark:text-red-100">⚠️ Configuración de Base de Datos Requerida</h3>
              <p className="text-red-700 dark:text-red-300 mt-1">{connectionError}</p>
              <div className="mt-3 text-sm text-red-600 dark:text-red-400">
                <p className="font-medium">🔧 SOLUCIÓN INMEDIATA:</p>
                <ol className="list-decimal list-inside mt-2 space-y-1">
                  <li>Ve a: <a href="https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql" target="_blank" rel="noopener noreferrer" className="underline hover:text-red-800">Supabase SQL Editor</a></li>
                  <li>Copia y pega el contenido de: <code className="bg-red-100 dark:bg-red-800 px-1 rounded">supabase/migrations/20250709123113_polished_glade.sql</code></li>
                  <li>Haz clic en "Run" para ejecutar la migración</li>
                  <li>Recarga esta página después de ejecutar la migración</li>
                </ol>
                <p className="mt-2 font-medium text-red-800 dark:text-red-200">
                  ❌ Sin la migración de base de datos, no funcionará el login, registro ni generación de imágenes.
                </p>
              </div>
              <button 
                onClick={() => setShowMigrationGuide(true)}
                className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
              >
                📖 Abrir Guía Completa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div 
              key={index} 
              className={`${stat.bgColor} rounded-2xl p-6 border border-gray-200 dark:border-dark-700 hover:shadow-lg transition-all duration-300 cursor-pointer group hover:scale-105`}
              onClick={stat.action}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{stat.value}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {stat.change}
                  </p>
                </div>
                <div className={`p-4 rounded-xl bg-gradient-to-br ${stat.color} shadow-lg group-hover:scale-110 transition-transform`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Generations */}
      <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-lg border border-gray-200 dark:border-dark-700">
        <div className="p-6 border-b border-gray-200 dark:border-dark-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center">
                <Clock className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Generations</h2>
            </div>
            {!user && (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="text-sm text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 font-medium"
              >
                Sign in to see your generations
              </button>
            )}
          </div>
        </div>
        
        <div className="p-6">
          {generationsLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">Loading generations...</p>
            </div>
          ) : displayGenerations.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayGenerations.map((item) => (
                <div key={item.id} className="flex items-center space-x-4 p-4 border border-gray-200 dark:border-dark-700 rounded-xl hover:bg-gray-50 dark:hover:bg-dark-700 transition-all duration-200 cursor-pointer group">
                  <div className="relative">
                    <img 
                      src={item.result_url || 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=2'} 
                      alt={item.prompt}
                      className="w-16 h-16 rounded-xl object-cover shadow-md group-hover:shadow-lg transition-shadow"
                    />
                    {item.type === 'video' && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Play className="h-6 w-6 text-white drop-shadow-lg" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate mb-1">{item.prompt}</p>
                    <div className="flex items-center space-x-3 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center space-x-1">
                        {item.type === 'image' ? (
                          <Image className="h-4 w-4 text-blue-500" />
                        ) : (
                          <Video className="h-4 w-4 text-purple-500" />
                        )}
                        <span className="capitalize font-medium">{item.type}</span>
                      </div>
                      <span className="text-xs">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center">
                    {item.status === 'completed' && (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    )}
                    {item.status === 'processing' && (
                      <Clock className="h-5 w-5 text-primary-500 animate-pulse" />
                    )}
                    {item.status === 'pending' && (
                      <Clock className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-dark-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
                {user ? (
                  <Image className="h-8 w-8 text-gray-400" />
                ) : (
                  <User className="h-8 w-8 text-gray-400" />
                )}
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-lg font-medium mb-2">
                {user ? 'No generations yet' : 'Sign in to see your generations'}
              </p>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                {user ? 'Start creating to see your generations here' : 'Track your AI creations and manage your account'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-lg border border-gray-200 dark:border-dark-700 p-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Quick Generate</h3>
          </div>
          <div className="space-y-3">
            <button 
              onClick={() => handleQuickAction('image-generator')}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-4 px-6 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl group"
            >
              <Image className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span className="font-medium">Generate Image</span>
            </button>
            <button 
              onClick={() => handleQuickAction('video-generator')}
              className="w-full bg-gradient-to-r from-purple-500 to-purple-600 text-white py-4 px-6 rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all duration-200 flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl group"
            >
              <Video className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span className="font-medium">Generate Video</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-lg border border-gray-200 dark:border-dark-700 p-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-gradient-primary rounded-xl flex items-center justify-center">
              <User className="h-5 w-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {user ? 'Account Status' : 'Get Started'}
            </h3>
          </div>
          {user && profile ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-primary-50 to-orange-50 dark:from-primary-900/20 dark:to-orange-900/20 p-4 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Credits</span>
                    <Zap className="h-4 w-4 text-primary-500" />
                  </div>
                  <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                    {profile.credits}
                  </span>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-4 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Plan</span>
                    <Star className="h-4 w-4 text-green-500" />
                  </div>
                  <span className="text-lg font-bold text-green-600 dark:text-green-400 capitalize">
                    {profile.subscription_status}
                  </span>
                </div>
              </div>
              <div className="flex space-x-3">
                <button 
                  onClick={() => setCreditsModalOpen(true)}
                  className="flex-1 bg-gradient-primary text-white py-3 px-4 rounded-xl hover:shadow-orange transition-all duration-200 flex items-center justify-center space-x-2 group"
                >
                  <Zap className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Buy Credits</span>
                </button>
                <button 
                  onClick={() => onViewChange('settings')}
                  className="flex-1 bg-gray-600 dark:bg-dark-600 text-white py-3 px-4 rounded-xl hover:bg-gray-700 dark:hover:bg-dark-500 transition-colors flex items-center justify-center space-x-2 group"
                >
                  <Settings className="h-4 w-4 group-hover:rotate-90 transition-transform" />
                  <span className="font-medium">Settings</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Sign in to track your generations, manage credits, and access all features.
              </p>
              <div className="space-y-3">
                <button 
                  onClick={() => setAuthModalOpen(true)}
                  className="w-full bg-gradient-primary text-white py-3 px-4 rounded-xl hover:shadow-orange transition-all duration-200 font-medium"
                >
                  Sign In / Sign Up
                </button>
                <button 
                  onClick={() => onViewChange('settings')}
                  className="w-full bg-gray-600 dark:bg-dark-600 text-white py-3 px-4 rounded-xl hover:bg-gray-700 dark:hover:bg-dark-500 transition-colors font-medium"
                >
                  View Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
      {user && (
        <CreditsModal
          isOpen={creditsModalOpen}
          onClose={() => setCreditsModalOpen(false)}
        />
      )}

      {/* Database Setup Alert */}
      <DatabaseSetupAlert
        isVisible={showDatabaseAlert}
        onDismiss={() => setShowDatabaseAlert(false)}
      />

      {/* Migration Guide Modal */}
      {showMigrationGuide && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Database Migration Guide</h2>
              <button
                onClick={() => setShowMigrationGuide(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <MigrationGuide />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}