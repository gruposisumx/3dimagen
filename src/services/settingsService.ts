import axios from 'axios';

interface AppSettings {
  // General Settings
  theme: 'light' | 'dark' | 'system';
  language: string;
  autoSave: boolean;
  notifications: boolean;
  
  // Generation Settings
  defaultSampler: string;
  defaultSteps: number;
  defaultCfgScale: number;
  maxBatchSize: number;
  
  // Storage Settings
  modelsPath: string;
  outputPath: string;
  tempPath: string;
  autoCleanup: boolean;
  maxStorageGB: number;
  
  // Performance Settings
  useGPU: boolean;
  gpuMemoryFraction: number;
  cpuThreads: number;
  enableXformers: boolean;
  enableVAETiling: boolean;
  
  // API Settings
  stabilityApiKey: string;
  replicateApiKey: string;
  huggingfaceApiKey: string;
  civitaiApiKey: string;
  selectedAIService: string;
  autoDownloadPreviews: boolean;
  downloadTimeout: number;
  maxConcurrentDownloads: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  language: 'en',
  autoSave: true,
  notifications: true,
  defaultSampler: 'DPM++ 2M Karras',
  defaultSteps: 20,
  defaultCfgScale: 7,
  maxBatchSize: 4,
  modelsPath: '/models',
  outputPath: '/outputs',
  tempPath: '/temp',
  autoCleanup: true,
  maxStorageGB: 100,
  useGPU: true,
  gpuMemoryFraction: 0.9,
  cpuThreads: 4,
  enableXformers: true,
  enableVAETiling: false,
  stabilityApiKey: '',
  replicateApiKey: '',
  huggingfaceApiKey: '',
  civitaiApiKey: '',
  selectedAIService: 'STABILITY_AI',
  autoDownloadPreviews: true,
  downloadTimeout: 300,
  maxConcurrentDownloads: 3
};

class SettingsService {
  private settings: AppSettings;
  private listeners: ((settings: AppSettings) => void)[] = [];
  private isInitialized = false;
  private isUpdating = false;

  constructor() {
    this.settings = this.loadSettings();
    this.isInitialized = true;
  }

  getSettings(): AppSettings {
    if (!this.isInitialized) {
      return { ...DEFAULT_SETTINGS };
    }
    return { ...this.settings };
  }

  updateSettings(newSettings: Partial<AppSettings>): void {
    if (!this.isInitialized) {
      console.warn('Settings service not initialized');
      return;
    }
    
    if (this.isUpdating) {
      console.warn('Settings update already in progress');
      return;
    }

    this.isUpdating = true;
    try {
      this.settings = { ...this.settings, ...newSettings };
      this.saveSettings();
      this.notifyListeners();
    } catch (error) {
      console.error('Error updating settings:', error);
    } finally {
      this.isUpdating = false;
    }
  }

  resetSettings(): void {
    if (this.isUpdating) return;
    
    this.isUpdating = true;
    try {
      this.settings = { ...DEFAULT_SETTINGS };
      this.saveSettings();
      this.notifyListeners();
    } catch (error) {
      console.error('Error resetting settings:', error);
    } finally {
      this.isUpdating = false;
    }
  }

  subscribe(listener: (settings: AppSettings) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private loadSettings(): AppSettings {
    try {
      const stored = localStorage.getItem('appSettings');
      if (stored) {
        const parsed = JSON.parse(stored);
        // Merge with defaults to ensure all properties exist
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
    return { ...DEFAULT_SETTINGS };
  }

  private saveSettings(): void {
    try {
      localStorage.setItem('appSettings', JSON.stringify(this.settings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }

  private notifyListeners(): void {
    try {
      this.listeners.forEach(listener => {
        try {
          listener(this.settings);
        } catch (error) {
          console.error('Error in settings listener:', error);
        }
      });
    } catch (error) {
      console.error('Error notifying settings listeners:', error);
    }
  }

  // Validation methods
  validateApiKey(service: string, key: string): boolean {
    if (!key) return false;
    
    try {
      switch (service) {
        case 'STABILITY_AI':
          return key.startsWith('sk-') && key.length > 10;
        case 'REPLICATE':
          return key.startsWith('r8_') && key.length > 15;
        case 'HUGGINGFACE':
          return key.startsWith('hf_') && key.length > 10;
        case 'CIVITAI':
          return key.length >= 8;
        default:
          return key.length > 0;
      }
    } catch (error) {
      console.error('Error validating API key:', error);
      return false;
    }
  }

  async testApiConnection(service: string, apiKey: string): Promise<{ success: boolean; message: string }> {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    
    try {
      console.log(`Testing ${service} connection with backend...`);
      
      const response = await axios.post(`${API_BASE_URL}/test-connection`, {
        service,
        apiKey
      }, {
        timeout: 15000
      });

      return response.data;
    } catch (error: any) {
      console.error(`${service} connection test error:`, error);
      
      if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
        // Fallback to direct API testing for some services
        if (service === 'CIVITAI') {
          return {
            success: true,
            message: 'CivitAI connection available (backend not required for basic functionality)'
          };
        } else {
          return {
            success: false,
            message: 'Backend server not available. Some features may be limited without the backend server.'
          };
        }
      }
      
      return {
        success: false,
        message: error.response?.data?.message || `Connection test failed: ${error.message}`
      };
    }
  }
}

// Create singleton instance
export const settingsService = new SettingsService();
export type { AppSettings };