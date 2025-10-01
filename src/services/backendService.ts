import axios from 'axios';
import { GenerationParams, VideoGenerationParams, GenerationResult, CivitAIModel } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class BackendService {
  private baseURL: string;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  // Test API connection through backend
  async testConnection(service: string, apiKey: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await axios.post(`${this.baseURL}/test-connection`, {
        service,
        apiKey
      }, {
        timeout: 15000
      });

      return response.data;
    } catch (error: any) {
      console.error('Backend connection test error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Backend connection failed'
      };
    }
  }

  // Generate image through backend
  async generateImage(service: string, apiKey: string, params: GenerationParams): Promise<GenerationResult> {
    try {
      console.log('Generating image via backend:', { service, params: { ...params, prompt: params.prompt.substring(0, 50) + '...' } });

      const response = await axios.post(`${this.baseURL}/generate-image`, {
        service,
        apiKey,
        params
      }, {
        timeout: 120000 // 2 minutes
      });

      if (response.data.success) {
        return {
          id: response.data.id,
          type: 'image',
          url: response.data.imageUrl,
          params,
          timestamp: new Date(),
          status: 'completed'
        };
      } else {
        throw new Error(response.data.error || 'Generation failed');
      }
    } catch (error: any) {
      console.error('Backend image generation error:', error);
      
      const errorMessage = error.response?.data?.error || error.message || 'Generation failed';
      
      return {
        id: Date.now().toString(),
        type: 'image',
        url: '',
        params,
        timestamp: new Date(),
        status: 'failed',
        error: errorMessage
      };
    }
  }

  // Generate video through backend
  async generateVideo(service: string, apiKey: string, params: VideoGenerationParams): Promise<GenerationResult> {
    try {
      console.log('Generating video via backend:', { service, params: { ...params, prompt: params.prompt.substring(0, 50) + '...' } });

      const response = await axios.post(`${this.baseURL}/generate-video`, {
        service,
        apiKey,
        params
      }, {
        timeout: 300000 // 5 minutes
      });

      if (response.data.success) {
        return {
          id: response.data.id,
          type: 'video',
          url: response.data.videoUrl,
          params,
          timestamp: new Date(),
          status: 'completed'
        };
      } else {
        throw new Error(response.data.error || 'Video generation failed');
      }
    } catch (error: any) {
      console.error('Backend video generation error:', error);
      
      const errorMessage = error.response?.data?.error || error.message || 'Video generation failed';
      
      return {
        id: Date.now().toString(),
        type: 'video',
        url: '',
        params,
        timestamp: new Date(),
        status: 'failed',
        error: errorMessage
      };
    }
  }

  // Search CivitAI models through backend
  async searchCivitAIModels(
    query: string = '',
    type: string = 'all',
    sort: string = 'Most Downloaded',
    nsfw: string = 'false',
    page: number = 1,
    limit: number = 20,
    apiKey?: string
  ): Promise<{ models: CivitAIModel[]; hasMore: boolean; nextPage: number }> {
    try {
      const params = new URLSearchParams({
        query,
        type,
        sort,
        nsfw,
        page: page.toString(),
        limit: limit.toString()
      });

      const headers: Record<string, string> = {};
      if (apiKey && apiKey.trim() !== '') {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const response = await axios.get(`${this.baseURL}/civitai/models?${params}`, {
        headers,
        timeout: 15000
      });

      if (response.data.success && response.data.data) {
        const items = response.data.data.items || [];
        const models = items.map((item: any) => this.mapCivitAIModel(item));
        const hasMore = response.data.data.metadata?.nextPage !== null;
        const nextPage = response.data.data.metadata?.nextPage || page + 1;

        return {
          models,
          hasMore,
          nextPage
        };
      } else {
        throw new Error('Invalid response from CivitAI API');
      }
    } catch (error: any) {
      console.error('Backend CivitAI search error:', error);
      
      // Return empty results instead of throwing
      return {
        models: [],
        hasMore: false,
        nextPage: page
      };
    }
  }

  // Download model through backend
  async downloadModel(model: CivitAIModel, apiKey?: string, onProgress?: (progress: number) => void): Promise<boolean> {
    try {
      console.log('Downloading model via backend:', model.name);

      const headers: Record<string, string> = {};
      if (apiKey && apiKey.trim() !== '') {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      // Simulate progress for now
      if (onProgress) {
        let progress = 0;
        const interval = setInterval(() => {
          progress += Math.random() * 10;
          if (progress >= 90) {
            clearInterval(interval);
            progress = 90;
          }
          onProgress(Math.min(progress, 90));
        }, 500);

        // Clear interval after download
        setTimeout(() => clearInterval(interval), 10000);
      }

      const response = await axios.post(`${this.baseURL}/civitai/download`, {
        modelId: model.id,
        versionId: model.version,
        downloadUrl: model.downloadUrl
      }, {
        headers,
        timeout: 300000 // 5 minutes
      });

      if (onProgress) {
        onProgress(100);
      }

      return response.data.success;
    } catch (error: any) {
      console.error('Backend model download error:', error);
      return false;
    }
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseURL}/health`, {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      console.warn('Backend not available - this is normal if backend server is not running');
      return false;
    }
  }

  private mapCivitAIModel(item: any): CivitAIModel {
    try {
      const latestVersion = item.modelVersions?.[0] || {};
      const images = latestVersion.images || [];
      const safeImages = images.filter((img: any) => !img.nsfw);
      const primaryImage = safeImages.length > 0 ? safeImages[0] : images[0];
      const files = latestVersion.files || [];
      const primaryFile = files.find((file: any) => file.primary) || files[0];

      return {
        id: item.id.toString(),
        name: item.name || 'Unknown Model',
        description: item.description || 'No description available',
        creator: item.creator?.username || 'Unknown',
        tags: (item.tags || []).slice(0, 10),
        downloadCount: latestVersion.stats?.downloadCount || item.stats?.downloadCount || 0,
        rating: item.stats?.rating || 0,
        imageUrl: this.getSafeImageUrl(primaryImage?.url),
        size: this.formatFileSize(primaryFile?.sizeKB || 0),
        type: this.mapModelType(item.type),
        version: latestVersion.name || '1.0',
        downloadUrl: primaryFile?.downloadUrl || '',
        isInstalled: false // Will be determined by local storage
      };
    } catch (error) {
      console.error('Error mapping CivitAI model:', error);
      return this.createFallbackModel(item);
    }
  }

  private getSafeImageUrl(url?: string): string {
    if (!url) {
      return 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=2';
    }
    return url;
  }

  private createFallbackModel(item: any): CivitAIModel {
    return {
      id: item?.id?.toString() || `fallback-${Date.now()}`,
      name: item?.name || 'Unknown Model',
      description: 'Model data could not be fully loaded',
      creator: 'Unknown',
      tags: [],
      downloadCount: 0,
      rating: 0,
      imageUrl: 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=2',
      size: 'Unknown',
      type: 'checkpoint',
      version: '1.0',
      downloadUrl: '',
      isInstalled: false
    };
  }

  private mapModelType(type: string): CivitAIModel['type'] {
    const typeMap: Record<string, CivitAIModel['type']> = {
      'Checkpoint': 'checkpoint',
      'LORA': 'lora',
      'LoCon': 'lora',
      'TextualInversion': 'embedding',
      'Hypernetwork': 'embedding',
      'AestheticGradient': 'embedding',
      'ControlNet': 'controlnet',
      'Poses': 'controlnet'
    };
    return typeMap[type] || 'checkpoint';
  }

  private formatFileSize(sizeKB: number): string {
    if (!sizeKB || sizeKB === 0) return 'Unknown';
    if (sizeKB < 1024) return `${sizeKB} KB`;
    if (sizeKB < 1024 * 1024) return `${(sizeKB / 1024).toFixed(1)} MB`;
    return `${(sizeKB / (1024 * 1024)).toFixed(2)} GB`;
  }
}

export const backendService = new BackendService();