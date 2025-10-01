import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { ErrorBoundary } from './ErrorBoundary';
import { Settings as SettingsIcon, Save, Folder, Zap, Shield, Monitor, Key, TestTube, CheckCircle, XCircle, Info, ExternalLink, BookOpen, AlertCircle } from 'lucide-react';
import { settingsService, AppSettings } from '../services/settingsService';
import { aiService } from '../services/aiService';
import { civitaiService } from '../services/civitaiService';
import { errorHandler, withErrorHandling } from '../services/errorService';
import ProfileModal from './UserProfile/ProfileModal';

export default function Settings() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const { user, profile } = useAuth();
  const { showError, showSuccess, showInfo } = useToastContext();
  const [settings, setSettings] = useState<AppSettings>(settingsService.getSettings());
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<Record<string, boolean | null>>({});
  const [hasChanges, setHasChanges] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = settingsService.subscribe((newSettings) => {
      setSettings(newSettings);
      setHasChanges(false);
      // Clear connection status when settings change to avoid stale status
      setConnectionStatus({});
    });

    return unsubscribe;
  }, []);

  const handleSettingChange = (key: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    setHasChanges(true);
    
    // Apply theme change immediately for better UX
    if (key === 'theme') {
      settingsService.updateSettings({ [key]: value });
      setHasChanges(false);
    }
    
    // Clear connection status for API key changes
    if (key.includes('ApiKey')) {
      const serviceMap: Record<string, string> = {
        'stabilityApiKey': 'STABILITY_AI',
        'replicateApiKey': 'REPLICATE',
        'huggingfaceApiKey': 'HUGGINGFACE',
        'civitaiApiKey': 'CIVITAI'
      };
      const service = serviceMap[key];
      if (service) {
        setConnectionStatus(prev => ({ ...prev, [service]: null }));
      }
    }
  };

  const handleSave = () => {
    try {
      settingsService.updateSettings(settings);
      
      // Apply settings to services after saving
      aiService.setSettings(settings);
      civitaiService.setApiKey(settings.civitaiApiKey);
      
      setHasChanges(false);
      showSuccess('Settings Saved', 'Your settings have been saved successfully.');
    } catch (error) {
      errorHandler.logError(error, 'save_settings');
      showError('Save Failed', 'Failed to save settings. Please try again.');
    }
  };

  const handleReset = () => {
    try {
      settingsService.resetSettings();
      setHasChanges(false);
      setConnectionStatus({});
      showInfo('Settings Reset', 'Settings have been reset to default values.');
    } catch (error) {
      errorHandler.logError(error, 'reset_settings');
      showError('Reset Failed', 'Failed to reset settings. Please try again.');
    }
  };

  const testApiConnection = async (service: string) => {
    setTestingConnection(service);
    // Clear previous status for this service
    setConnectionStatus(prev => ({ ...prev, [service]: null }));
    
    try {
      let apiKey = '';
      switch (service) {
        case 'STABILITY_AI':
          apiKey = settings.stabilityApiKey;
          break;
        case 'REPLICATE':
          apiKey = settings.replicateApiKey;
          break;
        case 'HUGGINGFACE':
          apiKey = settings.huggingfaceApiKey;
          break;
        case 'CIVITAI':
          apiKey = settings.civitaiApiKey;
          break;
      }
      
      // Allow testing even without API key for some services
      if (!apiKey || apiKey.trim() === '') {
        if (service === 'CIVITAI') {
          // CivitAI can work without API key
          console.log('Testing CivitAI without API key');
        } else {
          setConnectionStatus(prev => ({ ...prev, [service]: false }));
          showWarning('API Key Missing', `Please enter an API key for ${service} before testing.`);
          return;
        }
      }
      
      const { data: result, error } = await withErrorHandling(
        () => settingsService.testApiConnection(service, apiKey),
        `test_${service.toLowerCase()}_connection`
      );
      
      if (error.error) {
        setConnectionStatus(prev => ({ ...prev, [service]: false }));
        showError('Connection Test Failed', error.error.message);
      } else if (result) {
        setConnectionStatus(prev => ({ ...prev, [service]: result.success }));
        if (result.success) {
          showSuccess('Connection Successful', result.message);
        } else {
          showError('Connection Failed', result.message);
        }
      }
    } catch (error) {
      const appError = errorHandler.handleAPIError(error, service);
      setConnectionStatus(prev => ({ ...prev, [service]: false }));
      showError('Connection Test Error', appError.message);
    } finally {
      setTestingConnection(null);
    }
  };

  const getConnectionIcon = (service: string) => {
    if (testingConnection === service) {
      return <TestTube className="h-4 w-4 animate-pulse text-blue-500" />;
    }
    
    const status = connectionStatus[service];
    if (status === true) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    } else if (status === false) {
      return <XCircle className="h-4 w-4 text-red-500" />;
    }
    return <Key className="h-4 w-4 text-gray-400" />;
  };

  return (
    <ErrorBoundary context="settings">
      <div className="space-y-6">
      {/* Instructions Panel */}
      {showInstructions && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <BookOpen className="h-6 w-6 text-blue-600 mt-1" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-blue-900 mb-3">
                  🚀 Guía de Configuración - AI Media Generator
                </h3>
                
                <div className="space-y-4 text-sm text-blue-800">
                  <div>
                    <h4 className="font-medium mb-2">📋 Pasos para usar la aplicación:</h4>
                    <ol className="list-decimal list-inside space-y-2 ml-4">
                      <li><strong>Configura al menos una API Key</strong> para generar imágenes reales</li>
                      <li><strong>Selecciona tu servicio preferido</strong> en la configuración de IA</li>
                      <li><strong>Prueba la conexión</strong> usando el botón "Test" junto a cada API key</li>
                      <li><strong>Ve al Generador de Imágenes</strong> y comienza a crear</li>
                      <li><strong>Explora modelos</strong> en el navegador de CivitAI</li>
                    </ol>
                  </div>

                  <div className="bg-white bg-opacity-50 rounded-lg p-4">
                    <h4 className="font-medium mb-2 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-2" />
                      🔑 Servicios de IA Recomendados:
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <strong>🎨 Para Imágenes:</strong>
                        <ul className="ml-4 mt-1 space-y-1">
                          <li>• <strong>Stability AI</strong> - Mejor calidad, más caro</li>
                          <li>• <strong>Replicate</strong> - Versátil, precio medio</li>
                          <li>• <strong>Hugging Face</strong> - Gratis limitado</li>
                        </ul>
                      </div>
                      <div>
                        <strong>🎬 Para Videos:</strong>
                        <ul className="ml-4 mt-1 space-y-1">
                          <li>• <strong>Replicate</strong> - Único soportado</li>
                          <li>• Requiere API key de Replicate</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <h4 className="font-medium mb-2 flex items-center text-yellow-800">
                      <Info className="h-4 w-4 mr-2" />
                      💡 Consejos importantes:
                    </h4>
                    <ul className="text-xs text-yellow-700 space-y-1">
                      <li>• <strong>Sin API keys:</strong> La app funciona con datos de demostración</li>
                      <li>• <strong>CivitAI API key:</strong> Opcional, mejora límites de descarga</li>
                      <li>• <strong>Costos:</strong> Cada servicio cobra por uso, revisa sus precios</li>
                      <li>• <strong>Calidad:</strong> Stability AI {'>'} Replicate {'>'} Hugging Face</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowInstructions(false)}
              className="text-blue-600 hover:text-blue-800 p-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {!showInstructions && (
        <button
          onClick={() => setShowInstructions(true)}
          className="w-full bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg p-3 text-blue-700 font-medium transition-colors flex items-center justify-center space-x-2"
        >
          <BookOpen className="h-4 w-4" />
          <span>Mostrar Guía de Configuración</span>
        </button>
      )}

      {/* User Profile Section */}
      {user && profile && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            User Account
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Profile Information</h3>
              <div className="space-y-2">
                <div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Name: </span>
                  <span className="text-sm text-gray-900 dark:text-white">{profile.full_name || 'Not set'}</span>
                </div>
                <div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Email: </span>
                  <span className="text-sm text-gray-900 dark:text-white">{user.email}</span>
                </div>
                <div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">Credits: </span>
                  <span className="text-sm font-medium text-yellow-600 dark:text-yellow-400">{profile.credits}</span>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Account Actions</h3>
              <button
                onClick={() => setProfileModalOpen(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                Manage Profile
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
          <SettingsIcon className="h-5 w-5 mr-2" />
          {t('settings.title')}
        </h2>

        <div className="space-y-8">
          {/* General Settings */}
          <div>
            <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <Monitor className="h-4 w-4 mr-2" />
              {t('settings.general')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tema
                </label>
                <select
                  value={settings.theme}
                  onChange={(e) => handleSettingChange('theme', e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="light">Claro</option>
                  <option value="dark">Oscuro</option>
                  <option value="system">Sistema</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Idioma
                </label>
                <select
                  value={settings.language}
                  onChange={(e) => handleSettingChange('language', e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                </select>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => handleSettingChange('autoSave', e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Guardar automáticamente las imágenes generadas</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={settings.notifications}
                  onChange={(e) => handleSettingChange('notifications', e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Habilitar notificaciones</span>
              </label>
            </div>
          </div>

          {/* AI Service Configuration */}
          <div>
            <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <Shield className="h-4 w-4 mr-2" />
              {t('settings.aiService')}
            </h3>
            
            <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2 flex items-center">
                <Info className="h-4 w-4 mr-2" />
                Cómo obtener API Keys:
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800 dark:text-blue-200">
                <div>
                  <p><strong>Stability AI:</strong></p>
                  <p>1. Ve a <a href="https://platform.stability.ai/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">platform.stability.ai</a></p>
                  <p>2. Crea cuenta y ve a API Keys</p>
                  <p>3. Copia la key que empieza con "sk-"</p>
                </div>
                <div>
                  <p><strong>Replicate:</strong></p>
                  <p>1. Ve a <a href="https://replicate.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">replicate.com</a></p>
                  <p>2. Crea cuenta y ve a Account → API tokens</p>
                  <p>3. Copia el token que empieza con "r8_"</p>
                </div>
                <div>
                  <p><strong>Hugging Face:</strong></p>
                  <p>1. Ve a <a href="https://huggingface.co/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">huggingface.co</a></p>
                  <p>2. Crea cuenta y ve a Settings → Access Tokens</p>
                  <p>3. Crea token y copia el que empieza con "hf_"</p>
                </div>
                <div>
                  <p><strong>CivitAI (Opcional):</strong></p>
                  <p>1. Ve a <a href="https://civitai.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">civitai.com</a></p>
                  <p>2. Crea cuenta y ve a Account → API Keys</p>
                  <p>3. Genera y copia tu API key</p>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('settings.primaryService')}
              </label>
              <select
                value={settings.selectedAIService}
                onChange={(e) => handleSettingChange('selectedAIService', e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="STABILITY_AI">Stability AI (Recomendado para imágenes)</option>
                <option value="REPLICATE">Replicate (Versátil - imágenes y videos)</option>
                <option value="HUGGINGFACE">Hugging Face (Gratis limitado)</option>
              </select>
            </div>

            <div className="space-y-4">
              {/* Stability AI */}
              <div className="border dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Stability AI API Key
                  </label>
                  <div className="flex items-center space-x-2">
                    {getConnectionIcon('STABILITY_AI')}
                    <button
                      onClick={() => testApiConnection('STABILITY_AI')}
                      disabled={!settings.stabilityApiKey || testingConnection === 'STABILITY_AI'}
                      className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
                    >
                      Test
                    </button>
                    <a
                      href="https://platform.stability.ai/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
                <input
                  type="password"
                  value={settings.stabilityApiKey}
                  onChange={(e) => handleSettingChange('stabilityApiKey', e.target.value)}
                  placeholder="sk-..."
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p>💰 <strong>Costo:</strong> ~$0.04 por imagen de 1024x1024 (muy preciso)</p>
                  <p>⭐ <strong>Calidad:</strong> Excelente para fotorrealismo</p>
                  <p>🚀 <strong>Velocidad:</strong> Rápida (10-30 segundos)</p>
                </div>
              </div>

              {/* Replicate */}
              <div className="border dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Replicate API Key
                  </label>
                  <div className="flex items-center space-x-2">
                    {getConnectionIcon('REPLICATE')}
                    <button
                      onClick={() => testApiConnection('REPLICATE')}
                      disabled={!settings.replicateApiKey || testingConnection === 'REPLICATE'}
                      className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
                    >
                      Test
                    </button>
                    <a
                      href="https://replicate.com/account/api-tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
                <input
                  type="password"
                  value={settings.replicateApiKey}
                  onChange={(e) => handleSettingChange('replicateApiKey', e.target.value)}
                  placeholder="r8_..."
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p>💰 <strong>Costo:</strong> ~$0.01-0.03 por imagen, $0.50+ por video</p>
                  <p>⭐ <strong>Ventaja:</strong> Único que soporta generación de videos</p>
                  <p>🚀 <strong>Velocidad:</strong> Media (30-60 segundos)</p>
                </div>
              </div>

              {/* Hugging Face */}
              <div className="border dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Hugging Face API Key
                  </label>
                  <div className="flex items-center space-x-2">
                    {getConnectionIcon('HUGGINGFACE')}
                    <button
                      onClick={() => testApiConnection('HUGGINGFACE')}
                      disabled={!settings.huggingfaceApiKey || testingConnection === 'HUGGINGFACE'}
                      className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
                    >
                      Test
                    </button>
                    <a
                      href="https://huggingface.co/settings/tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
                <input
                  type="password"
                  value={settings.huggingfaceApiKey}
                  onChange={(e) => handleSettingChange('huggingfaceApiKey', e.target.value)}
                  placeholder="hf_..."
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p>💰 <strong>Costo:</strong> Gratis con límites, luego por uso</p>
                  <p>⭐ <strong>Ventaja:</strong> Bueno para experimentar sin costo inicial</p>
                  <p>🚀 <strong>Velocidad:</strong> Lenta (60-120 segundos, puede fallar)</p>
                </div>
              </div>

              {/* CivitAI */}
              <div className="border dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    CivitAI API Key (Opcional)
                  </label>
                  <div className="flex items-center space-x-2">
                    {getConnectionIcon('CIVITAI')}
                    <button
                      onClick={() => testApiConnection('CIVITAI')}
                      disabled={!settings.civitaiApiKey || testingConnection === 'CIVITAI'}
                      className="text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400"
                    >
                      Test
                    </button>
                    <a
                      href="https://civitai.com/user/account"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
                <input
                  type="password"
                  value={settings.civitaiApiKey}
                  onChange={(e) => handleSettingChange('civitaiApiKey', e.target.value)}
                  placeholder="Opcional - mejora límites de descarga de modelos"
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p>💰 <strong>Costo:</strong> Gratis - solo mejora límites de descarga</p>
                  <p>⭐ <strong>Función:</strong> Acceso a más modelos y descargas más rápidas</p>
                </div>
              </div>
            </div>
          </div>

          {/* Generation Settings */}
          <div>
            <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <Zap className="h-4 w-4 mr-2" />
              {t('settings.generationDefaults')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.defaultSampler')}
                </label>
                <select
                  value={settings.defaultSampler}
                  onChange={(e) => handleSettingChange('defaultSampler', e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="DPM++ 2M Karras">DPM++ 2M Karras (Recomendado)</option>
                  <option value="DPM++ SDE Karras">DPM++ SDE Karras</option>
                  <option value="Euler a">Euler a</option>
                  <option value="Euler">Euler</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.defaultSteps')}
                </label>
                <input
                  type="number"
                  value={settings.defaultSteps}
                  onChange={(e) => handleSettingChange('defaultSteps', parseInt(e.target.value) || 20)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                  max="150"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.defaultCfgScale')}
                </label>
                <input
                  type="number"
                  value={settings.defaultCfgScale}
                  onChange={(e) => handleSettingChange('defaultCfgScale', parseFloat(e.target.value) || 7)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                  max="20"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.maxBatchSize')}
                </label>
                <input
                  type="number"
                  value={settings.maxBatchSize}
                  onChange={(e) => handleSettingChange('maxBatchSize', parseInt(e.target.value) || 4)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                  max="16"
                />
              </div>
            </div>
          </div>

          {/* Storage Settings */}
          <div>
            <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <Folder className="h-4 w-4 mr-2" />
              {t('settings.storage')}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.modelsDirectory')}
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={settings.modelsPath}
                    onChange={(e) => handleSettingChange('modelsPath', e.target.value)}
                    className="flex-1 p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-white">
                    {t('common.browse')}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.outputDirectory')}
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={settings.outputPath}
                    onChange={(e) => handleSettingChange('outputPath', e.target.value)}
                    className="flex-1 p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-white">
                    {t('common.browse')}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('settings.maxStorage')}
                </label>
                <input
                  type="number"
                  value={settings.maxStorageGB}
                  onChange={(e) => handleSettingChange('maxStorageGB', parseInt(e.target.value) || 100)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="10"
                  max="1000"
                />
              </div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={settings.autoCleanup}
                  onChange={(e) => handleSettingChange('autoCleanup', e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">{t('settings.autoCleanup')}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4 mt-8 pt-6 border-t dark:border-gray-700">
          <button
            onClick={handleReset}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            {t('settings.reset')}
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
          >
            <Save className="h-4 w-4" />
            <span>{t('settings.save')}</span>
          </button>
        </div>
      </div>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
    </ErrorBoundary>
  );
}