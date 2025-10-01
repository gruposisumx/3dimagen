export interface CivitAIModel {
  id: string;
  name: string;
  description: string;
  creator: string;
  tags: string[];
  downloadCount: number;
  rating: number;
  imageUrl: string;
  size: string;
  type: 'checkpoint' | 'lora' | 'embedding' | 'controlnet';
  version: string;
  downloadUrl: string;
  isInstalled?: boolean;
}

export interface GenerationParams {
  prompt: string;
  negativePrompt?: string;
  width: number;
  height: number;
  steps: number;
  cfgScale: number;
  seed?: number;
  sampler: string;
  model: string;
  batchSize: number;
}

export interface VideoGenerationParams extends GenerationParams {
  frames: number;
  fps: number;
  duration: number;
  motionStrength: number;
}

export interface GenerationResult {
  id: string;
  type: 'image' | 'video';
  url: string;
  params: GenerationParams | VideoGenerationParams;
  timestamp: Date;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  progress?: number;
  error?: string;
}

export interface InstalledModel {
  id: string;
  name: string;
  type: CivitAIModel['type'];
  path: string;
  size: string;
  installedAt: Date;
  civitAIId?: string;
}