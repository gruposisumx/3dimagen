import axios from 'axios';
import { GenerationParams, VideoGenerationParams, GenerationResult } from '../types';
import { errorHandler, withErrorHandling } from './errorService';

// Configuration for different AI services
const AI_SERVICES = {
  STABILITY_AI: {
    baseUrl: 'https://api.stability.ai/v1',
    endpoints: {
      textToImage: '/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
      engines: '/engines/list'
    }
  },
  REPLICATE: {
    baseUrl: 'https://api.replicate.com/v1',
    endpoints: {
      predictions: '/predictions',
    }
  },
  HUGGINGFACE: {
    baseUrl: 'https://api-inference.huggingface.co/models',
  }
};

// Stability AI supported dimensions (must be multiples of 64)
const STABILITY_DIMENSIONS = [
  { width: 1024, height: 1024 }, // 1:1
  { width: 1152, height: 896 },  // 9:7
  { width: 1216, height: 832 },  // 19:13
  { width: 1344, height: 768 },  // 7:4
  { width: 1536, height: 640 },  // 12:5
  { width: 640, height: 1536 },  // 5:12
  { width: 768, height: 1344 },  // 4:7
  { width: 832, height: 1216 },  // 13:19
  { width: 896, height: 1152 },  // 7:9
];

class AIService {
  private apiKey: string = '';
  private selectedService: string = 'STABILITY_AI';
  private settings: any = {};
  private backendUrl: string;

  constructor() {
    this.backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  setService(service: string) {
    this.selectedService = service;
  }

  setSettings(settings: any) {
    this.settings = settings;
    this.selectedService = settings.selectedAIService || 'STABILITY_AI';
    
    // Set the appropriate API key based on selected service
    switch (this.selectedService) {
      case 'STABILITY_AI':
        this.apiKey = settings.stabilityApiKey || '';
        break;
      case 'REPLICATE':
        this.apiKey = settings.replicateApiKey || '';
        break;
      case 'HUGGINGFACE':
        this.apiKey = settings.huggingfaceApiKey || '';
        break;
    }
  }

  async generateImage(params: GenerationParams): Promise<GenerationResult> {
    try {
      console.log('Starting image generation with params:', {
        service: this.selectedService,
        prompt: params.prompt.substring(0, 50) + '...',
        dimensions: `${params.width}x${params.height}`,
        steps: params.steps,
        cfgScale: params.cfgScale,
        hasApiKey: !!this.apiKey
      });

      // Check if we have a valid API key for the selected service
      if (!this.apiKey || this.apiKey.trim() === '') {
        console.warn(`No API key configured for ${this.selectedService}, using demo mode`);
        return this.generateDemoImage(params);
      }

      // Validate dimensions for Stability AI
      if (this.selectedService === 'STABILITY_AI') {
        const validDimensions = this.getValidStabilityDimensions(params.width, params.height);
        if (validDimensions.width !== params.width || validDimensions.height !== params.height) {
          console.log(`Adjusting dimensions from ${params.width}x${params.height} to ${validDimensions.width}x${validDimensions.height} for Stability AI`);
          params = { ...params, ...validDimensions };
        }
      }

      // Try backend first
      const { data: backendAvailable } = await withErrorHandling(
        () => this.healthCheck(),
        'backend_health_check',
        false
      );
      
      if (backendAvailable) {
        console.log('Using backend service for image generation');
        return await this.generateImageViaBackend(params);
      } else {
        console.warn('Backend not available, falling back to direct API calls');
        return await this.generateImageDirectly(params);
      }
    } catch (error) {
      const appError = errorHandler.handleGenerationError(error, 'image');
      
      return {
        id: Date.now().toString(),
        type: 'image',
        url: '',
        params,
        timestamp: new Date(),
        status: 'failed',
        error: appError.message
      };
    }
  }

  private async generateDemoImage(params: GenerationParams): Promise<GenerationResult> {
    // Simulate generation time
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));
    
    // Generate a demo image URL based on the prompt
    const demoImages = [
      'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=1024&h=1024&dpr=2',
      'https://images.pexels.com/photos/3861458/pexels-photo-3861458.jpeg?auto=compress&cs=tinysrgb&w=1024&h=1024&dpr=2',
      'https://images.pexels.com/photos/3861964/pexels-photo-3861964.jpeg?auto=compress&cs=tinysrgb&w=1024&h=1024&dpr=2',
      'https://images.pexels.com/photos/3861972/pexels-photo-3861972.jpeg?auto=compress&cs=tinysrgb&w=1024&h=1024&dpr=2',
      'https://images.pexels.com/photos/1181671/pexels-photo-1181671.jpeg?auto=compress&cs=tinysrgb&w=1024&h=1024&dpr=2',
      'https://images.pexels.com/photos/1181677/pexels-photo-1181677.jpeg?auto=compress&cs=tinysrgb&w=1024&h=1024&dpr=2'
    ];
    
    const randomImage = demoImages[Math.floor(Math.random() * demoImages.length)];
    
    return {
      id: Date.now().toString(),
      type: 'image',
      url: randomImage,
      params,
      timestamp: new Date(),
      status: 'completed'
    };
  }
  async generateVideo(params: VideoGenerationParams): Promise<GenerationResult> {
    try {
      console.log('Starting video generation with params:', {
        service: this.selectedService,
        prompt: params.prompt.substring(0, 50) + '...',
        frames: params.frames,
        fps: params.fps,
        hasApiKey: !!this.apiKey
      });

      if (!this.apiKey || this.apiKey.trim() === '') {
        console.warn(`No API key configured for ${this.selectedService}, using demo mode`);
        return this.generateDemoVideo(params);
      }

      // For now, only Replicate supports video generation
      if (this.selectedService !== 'REPLICATE') {
        throw new Error('Video generation is only supported with Replicate API. Please select Replicate in Settings.');
      }

      // Try backend first
      const backendAvailable = await this.healthCheck();
      
      if (backendAvailable) {
        console.log('Using backend service for video generation');
        return await this.generateVideoViaBackend(params);
      } else {
        console.warn('Backend not available, falling back to direct API calls');
        return await this.generateVideoDirectly(params);
      }
    } catch (error) {
      console.error('Video generation error:', error);
      return {
        id: Date.now().toString(),
        type: 'video',
        url: '',
        params,
        timestamp: new Date(),
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  private async generateDemoVideo(params: VideoGenerationParams): Promise<GenerationResult> {
    // Simulate longer generation time for videos
    await new Promise(resolve => setTimeout(resolve, 5000 + Math.random() * 5000));
    
    // For demo purposes, return a placeholder video thumbnail
    const demoVideoThumbnails = [
      'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=512&h=512&dpr=2',
      'https://images.pexels.com/photos/3861458/pexels-photo-3861458.jpeg?auto=compress&cs=tinysrgb&w=512&h=512&dpr=2',
      'https://images.pexels.com/photos/3861964/pexels-photo-3861964.jpeg?auto=compress&cs=tinysrgb&w=512&h=512&dpr=2'
    ];
    
    const randomThumbnail = demoVideoThumbnails[Math.floor(Math.random() * demoVideoThumbnails.length)];
    
    return {
      id: Date.now().toString(),
      type: 'video',
      url: randomThumbnail,
      params,
      timestamp: new Date(),
      status: 'completed'
    };
  }
  private async generateImageViaBackend(params: GenerationParams): Promise<GenerationResult> {
    try {
      const { data: response, error } = await withErrorHandling(
        () => axios.post(`${this.backendUrl}/generate-image`, {
          service: this.selectedService,
          apiKey: this.apiKey,
          params
        }, {
          timeout: 120000 // 2 minutes
        }),
        'backend_image_generation'
      );

      if (error) {
        throw new Error(error.message);
      }

      if (response?.data.success) {
        return {
          id: response.data.id || Date.now().toString(),
          type: 'image',
          url: response.data.imageUrl,
          params,
          timestamp: new Date(),
          status: 'completed'
        };
      } else {
        throw new Error(response?.data.error || 'Generation failed');
      }
    } catch (error: any) {
      const appError = errorHandler.handleAPIError(error, 'backend');
      
      if (error.code === 'ERR_NETWORK') {
        throw new Error('Servidor backend no disponible. Inicia el servidor backend con "npm run server:dev".');
      }
      
      throw new Error(appError.message);
    }
  }

  private async generateVideoViaBackend(params: VideoGenerationParams): Promise<GenerationResult> {
    try {
      const response = await axios.post(`${this.backendUrl}/generate-video`, {
        service: this.selectedService,
        apiKey: this.apiKey,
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
      
      if (error.code === 'ERR_NETWORK') {
        throw new Error('Backend server not available. Please start the backend server.');
      }
      
      const errorMessage = error.response?.data?.error || error.message || 'Video generation failed';
      throw new Error(errorMessage);
    }
  }

  private async generateImageDirectly(params: GenerationParams): Promise<GenerationResult> {
    switch (this.selectedService) {
      case 'STABILITY_AI':
        return await this.generateWithStabilityAI(params);
      case 'REPLICATE':
        return await this.generateWithReplicate(params);
      case 'HUGGINGFACE':
        return await this.generateWithHuggingFace(params);
      default:
        throw new Error(`Unsupported service: ${this.selectedService}`);
    }
  }

  private async generateVideoDirectly(params: VideoGenerationParams): Promise<GenerationResult> {
    if (this.selectedService === 'REPLICATE') {
      return await this.generateVideoWithReplicate(params);
    } else {
      throw new Error('Video generation is only supported with Replicate API');
    }
  }

  private getValidStabilityDimensions(width: number, height: number): { width: number; height: number } {
    // Find the closest valid dimensions
    let bestMatch = STABILITY_DIMENSIONS[0];
    let bestDistance = Math.abs(width - bestMatch.width) + Math.abs(height - bestMatch.height);

    for (const dim of STABILITY_DIMENSIONS) {
      const distance = Math.abs(width - dim.width) + Math.abs(height - dim.height);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestMatch = dim;
      }
    }

    return bestMatch;
  }

  private async generateWithStabilityAI(params: GenerationParams): Promise<GenerationResult> {
    try {
      console.log('Generating with Stability AI directly:', {
        prompt: params.prompt.substring(0, 50) + '...',
        dimensions: `${params.width}x${params.height}`,
        steps: params.steps,
        cfgScale: params.cfgScale
      });

      const requestBody = {
        text_prompts: [
          {
            text: params.prompt,
            weight: 1
          }
        ],
        cfg_scale: params.cfgScale,
        height: params.height,
        width: params.width,
        samples: Math.min(params.batchSize, 4),
        steps: Math.min(Math.max(params.steps, 10), 150),
        style_preset: (params as any).stylePreset && (params as any).stylePreset !== 'none' ? (params as any).stylePreset : undefined,
        clip_guidance_preset: (params as any).clipGuidancePreset && (params as any).clipGuidancePreset !== 'NONE' ? (params as any).clipGuidancePreset : undefined
      };

      if (params.negativePrompt && params.negativePrompt.trim()) {
        requestBody.text_prompts.push({
          text: params.negativePrompt,
          weight: -1
        });
      }

      if (params.seed && params.seed > 0) {
        requestBody.seed = params.seed;
      }

      const { data: response, error } = await withErrorHandling(
        () => axios.post(
          `${AI_SERVICES.STABILITY_AI.baseUrl}${AI_SERVICES.STABILITY_AI.endpoints.textToImage}`,
          requestBody,
          {
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': `Bearer ${this.apiKey}`
            },
            timeout: 60000
          }
        ),
        'stability_ai_generation'
      );

      if (error) {
        throw error;
      }

      if (response?.data.artifacts && response.data.artifacts.length > 0) {
        const imageUrl = `data:image/png;base64,${response.data.artifacts[0].base64}`;
        
        console.log('Stability AI generation successful');
        
        return {
          id: Date.now().toString(),
          type: 'image',
          url: imageUrl,
          params,
          timestamp: new Date(),
          status: 'completed'
        };
      } else {
        throw new Error('No image data received from Stability AI');
      }
    } catch (error: any) {
      const appError = errorHandler.handleAPIError(error, 'stability_ai');
      
      if (error.response?.status === 401) {
        throw new Error('Clave de API inválida para Stability AI. Verifica tu configuración.');
      } else if (error.response?.status === 402) {
        throw new Error('Créditos insuficientes en Stability AI. Verifica tu saldo.');
      } else if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.message || 'Invalid request parameters';
        throw new Error(`Error en parámetros de Stability AI: ${errorMsg}`);
      } else if (error.response?.status === 429) {
        throw new Error('Límite de velocidad excedido en Stability AI. Espera un momento.');
      } else if (error.code === 'ECONNABORTED') {
        throw new Error('Tiempo de espera agotado. La generación está tardando mucho.');
      } else {
        throw new Error(appError.message);
      }
    }
  }

  private async generateWithReplicate(params: GenerationParams): Promise<GenerationResult> {
    try {
      console.log('Generating with Replicate directly:', {
        prompt: params.prompt.substring(0, 50) + '...',
        dimensions: `${params.width}x${params.height}`
      });

      const requestBody = {
        version: "39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b", // SDXL
        input: {
          prompt: params.prompt,
          negative_prompt: params.negativePrompt || '',
          width: params.width,
          height: params.height,
          num_inference_steps: params.steps,
          guidance_scale: params.cfgScale,
          num_outputs: Math.min(params.batchSize, 4),
          scheduler: this.mapReplicateSampler(params.sampler)
        }
      };

      if (params.seed && params.seed > 0) {
        requestBody.input.seed = params.seed;
      }

      const response = await axios.post(
        `${AI_SERVICES.REPLICATE.baseUrl}${AI_SERVICES.REPLICATE.endpoints.predictions}`,
        requestBody,
        {
          headers: {
            'Authorization': `Token ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      // Poll for completion
      let result = response.data;
      let attempts = 0;
      const maxAttempts = 60;
      
      console.log('Polling Replicate for completion...');
      
      while ((result.status === 'starting' || result.status === 'processing') && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const pollResponse = await axios.get(
          `${AI_SERVICES.REPLICATE.baseUrl}${AI_SERVICES.REPLICATE.endpoints.predictions}/${result.id}`,
          {
            headers: {
              'Authorization': `Token ${this.apiKey}`
            },
            timeout: 10000
          }
        );
        result = pollResponse.data;
        attempts++;
        
        if (attempts % 10 === 0) {
          console.log(`Still waiting for Replicate... (${attempts}s)`);
        }
      }

      if (result.status === 'succeeded' && result.output && result.output.length > 0) {
        console.log('Replicate generation successful');
        
        return {
          id: result.id,
          type: 'image',
          url: result.output[0],
          params,
          timestamp: new Date(),
          status: 'completed'
        };
      } else if (result.status === 'failed') {
        throw new Error(`Replicate generation failed: ${result.error || 'Unknown error'}`);
      } else {
        throw new Error('Replicate generation timed out');
      }
    } catch (error: any) {
      console.error('Replicate generation error:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Invalid API key for Replicate. Please check your API key in Settings.');
      } else if (error.response?.status === 402) {
        throw new Error('Insufficient credits for Replicate. Please check your account balance.');
      } else if (error.response?.status === 429) {
        throw new Error('Rate limit exceeded for Replicate. Please wait a moment and try again.');
      } else {
        throw new Error(`Replicate error: ${error.message}`);
      }
    }
  }

  private async generateWithHuggingFace(params: GenerationParams): Promise<GenerationResult> {
    try {
      console.log('Generating with Hugging Face directly:', {
        prompt: params.prompt.substring(0, 50) + '...',
        dimensions: `${params.width}x${params.height}`
      });

      const response = await axios.post(
        `${AI_SERVICES.HUGGINGFACE.baseUrl}/stabilityai/stable-diffusion-xl-base-1.0`,
        {
          inputs: params.prompt,
          parameters: {
            negative_prompt: params.negativePrompt || '',
            num_inference_steps: params.steps,
            guidance_scale: params.cfgScale,
            width: params.width,
            height: params.height,
            seed: params.seed && params.seed > 0 ? params.seed : undefined
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          responseType: 'blob',
          timeout: 60000
        }
      );

      const imageUrl = URL.createObjectURL(response.data);
      
      console.log('Hugging Face generation successful');
      
      return {
        id: Date.now().toString(),
        type: 'image',
        url: imageUrl,
        params,
        timestamp: new Date(),
        status: 'completed'
      };
    } catch (error: any) {
      console.error('Hugging Face generation error:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Invalid API key for Hugging Face. Please check your API key in Settings.');
      } else if (error.response?.status === 503) {
        throw new Error('Hugging Face model is loading, please try again in a few minutes.');
      } else if (error.response?.status === 429) {
        throw new Error('Rate limit exceeded for Hugging Face. Please wait a moment and try again.');
      } else {
        throw new Error(`Hugging Face error: ${error.message}`);
      }
    }
  }

  private async generateVideoWithReplicate(params: VideoGenerationParams): Promise<GenerationResult> {
    try {
      console.log('Generating video with Replicate directly:', {
        prompt: params.prompt.substring(0, 50) + '...',
        frames: params.frames,
        fps: params.fps
      });

      const response = await axios.post(
        `${AI_SERVICES.REPLICATE.baseUrl}${AI_SERVICES.REPLICATE.endpoints.predictions}`,
        {
          version: "9f747673945c62801b13b84701c783929c0ee784e4748ec062204894dda1a351",
          input: {
            prompt: params.prompt,
            negative_prompt: params.negativePrompt || '',
            width: params.width,
            height: params.height,
            num_frames: params.frames,
            num_inference_steps: params.steps,
            guidance_scale: params.cfgScale,
            fps: params.fps,
            motion_bucket_id: Math.round(params.motionStrength * 255),
            seed: params.seed && params.seed > 0 ? params.seed : undefined
          }
        },
        {
          headers: {
            'Authorization': `Token ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      // Poll for completion
      let result = response.data;
      let attempts = 0;
      const maxAttempts = 120;
      
      console.log('Polling Replicate for video completion...');
      
      while ((result.status === 'starting' || result.status === 'processing') && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        const pollResponse = await axios.get(
          `${AI_SERVICES.REPLICATE.baseUrl}${AI_SERVICES.REPLICATE.endpoints.predictions}/${result.id}`,
          {
            headers: {
              'Authorization': `Token ${this.apiKey}`
            },
            timeout: 10000
          }
        );
        result = pollResponse.data;
        attempts++;
        
        if (attempts % 15 === 0) {
          console.log(`Still generating video... (${attempts * 2}s)`);
        }
      }

      if (result.status === 'succeeded' && result.output) {
        console.log('Replicate video generation successful');
        
        return {
          id: result.id,
          type: 'video',
          url: result.output,
          params,
          timestamp: new Date(),
          status: 'completed'
        };
      } else if (result.status === 'failed') {
        throw new Error(`Video generation failed: ${result.error || 'Unknown error'}`);
      } else {
        throw new Error('Video generation timed out');
      }
    } catch (error: any) {
      console.error('Replicate video generation error:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Invalid API key for Replicate. Please check your API key in Settings.');
      } else if (error.response?.status === 402) {
        throw new Error('Insufficient credits for Replicate. Please check your account balance.');
      } else {
        throw new Error(`Video generation error: ${error.message}`);
      }
    }
  }

  private mapReplicateSampler(sampler: string): string {
    const samplerMap: Record<string, string> = {
      'DPM++ 2M Karras': 'DPMSolverMultistep',
      'DPM++ SDE Karras': 'DPMSolverMultistep',
      'Euler a': 'EulerAncestralDiscrete',
      'Euler': 'EulerDiscrete',
      'LMS': 'LMSDiscrete',
      'Heun': 'HeunDiscrete',
      'DPM2': 'DDIM',
      'DPM2 a': 'DPMSolverMultistep'
    };
    return samplerMap[sampler] || 'DPMSolverMultistep';
  }

  // Health check for backend
  async healthCheck(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.backendUrl}/health`, {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      console.error('Backend health check failed:', error);
      return false;
    }
  }

  // Test API connection
  async testConnection(service?: string): Promise<{ success: boolean; message: string }> {
    const testService = service || this.selectedService;
    const testKey = this.getApiKeyForService(testService);

    if (!testKey) {
      return {
        success: false,
        message: 'No API key configured for this service'
      };
    }

    // Try backend first
    const { data: backendAvailable } = await withErrorHandling(
      () => this.healthCheck(),
      'backend_health_check',
      false
    );
    
    if (backendAvailable) {
      try {
        const { data: response, error } = await withErrorHandling(
          () => axios.post(`${this.backendUrl}/test-connection`, {
            service: testService,
            apiKey: testKey
          }, {
            timeout: 15000
          }),
          'backend_connection_test'
        );
        
        if (error) {
          console.warn('Backend connection test failed:', error.message);
        } else {
          return response?.data || { success: false, message: 'Invalid response' };
        }
      } catch (error: any) {
        errorHandler.handleAPIError(error, 'backend_test');
      }
    }
    
    // Fallback to direct API calls
    try {
      switch (testService) {
        case 'STABILITY_AI':
          const { data: stabilityResponse, error: stabilityError } = await withErrorHandling(
            () => axios.get(
              `${AI_SERVICES.STABILITY_AI.baseUrl}/user/account`,
              {
                headers: {
                  'Authorization': `Bearer ${testKey}`,
                  'Accept': 'application/json'
                },
                timeout: 10000
              }
            ),
            'stability_ai_test'
          );
          
          if (stabilityError) {
            return { success: false, message: stabilityError.message };
          }
          
          return {
            success: stabilityResponse?.status === 200,
            message: stabilityResponse?.status === 200 
              ? 'Stability AI connection successful' 
              : 'Stability AI connection failed'
          };

        case 'REPLICATE':
          const { data: replicateResponse, error: replicateError } = await withErrorHandling(
            () => axios.get(
              `${AI_SERVICES.REPLICATE.baseUrl}/account`,
              {
                headers: {
                  'Authorization': `Token ${testKey}`,
                  'Accept': 'application/json'
                },
                timeout: 10000
              }
            ),
            'replicate_test'
          );
          
          if (replicateError) {
            return { success: false, message: replicateError.message };
          }
          
          return {
            success: replicateResponse?.status === 200,
            message: replicateResponse?.status === 200 
              ? 'Replicate connection successful' 
              : 'Replicate connection failed'
          };

        case 'HUGGINGFACE':
          const { data: hfResponse, error: hfError } = await withErrorHandling(
            () => axios.get(
              'https://huggingface.co/api/whoami',
              {
                headers: {
                  'Authorization': `Bearer ${testKey}`,
                  'Accept': 'application/json'
                },
                timeout: 10000
              }
            ),
            'huggingface_test'
          );
          
          if (hfError) {
            return { success: false, message: hfError.message };
          }
          
          return {
            success: hfResponse?.status === 200,
            message: hfResponse?.status === 200 
              ? 'Hugging Face connection successful' 
              : 'Hugging Face connection failed'
          };

        default:
          return {
            success: false,
            message: 'Unknown service'
          };
      }
    } catch (error: any) {
      const appError = errorHandler.handleAPIError(error, testService);
      
      if (error.response?.status === 401) {
        return {
          success: false,
          message: 'Clave de API inválida'
        };
      } else if (error.response?.status === 429) {
        return {
          success: false,
          message: 'Límite de velocidad excedido'
        };
      } else {
        return {
          success: false,
          message: appError.message
        };
      }
    }
  }

  private getApiKeyForService(service: string): string {
    switch (service) {
      case 'STABILITY_AI':
        return this.settings.stabilityApiKey || '';
      case 'REPLICATE':
        return this.settings.replicateApiKey || '';
      case 'HUGGINGFACE':
        return this.settings.huggingfaceApiKey || '';
      default:
        return '';
    }
  }
}

export const aiService = new AIService();