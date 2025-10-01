import React, { useState } from 'react';
import { Image, Settings, Play, Download, RefreshCw, Copy, Loader2, Palette, Sliders, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { ErrorBoundary } from './ErrorBoundary';
import { aiService } from '../services/aiService';
import { settingsService } from '../services/settingsService';
import { generationService } from '../services/generationService';
import { guestService } from '../services/guestService';
import { errorHandler, withErrorHandling } from '../services/errorService';
import { CREDIT_COSTS } from '../lib/stripe';
import AuthModal from './Auth/AuthModal';
import CreditsModal from './Credits/CreditsModal';

export default function ImageGenerator() {
  const { user, profile, refreshProfile } = useAuth();
  const { showError, showSuccess, showWarning } = useToastContext();
  const appSettings = settingsService.getSettings();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [creditsModalOpen, setCreditsModalOpen] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  
  // Initialize AI service with current settings
  React.useEffect(() => {
    aiService.setSettings(appSettings);
  }, [appSettings]);

  const [params, setParams] = useState({
    prompt: '',
    negativePrompt: '',
    width: 1024,
    height: 1024,
    steps: appSettings.defaultSteps,
    cfgScale: appSettings.defaultCfgScale,
    seed: -1,
    sampler: appSettings.defaultSampler,
    model: 'stable-diffusion-xl',
    batchSize: 1,
    // Additional parameters
    aspectRatio: '1:1',
    stylePreset: 'none',
    clipGuidancePreset: 'NONE',
    initImageMode: 'IMAGE_STRENGTH',
    initImageStrength: 0.35,
  });

  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [guestLimits, setGuestLimits] = useState(guestService.getGuestLimits());

  // Calculate credits needed
  const creditsNeeded = CREDIT_COSTS.image[appSettings.selectedAIService as keyof typeof CREDIT_COSTS.image] || 1;

  const models = [
    { id: 'stable-diffusion-xl', name: 'Stable Diffusion XL' },
    { id: 'realistic-vision', name: 'Realistic Vision V6.0' },
    { id: 'anime-model', name: 'Anime Diffusion' },
    { id: 'dream-shaper', name: 'DreamShaper' },
  ];

  const samplers = [
    'DPM++ 2M Karras',
    'DPM++ SDE Karras',
    'Euler a',
    'Euler',
    'LMS',
    'Heun',
    'DPM2',
    'DPM2 a',
  ];

  const aspectRatios = [
    { label: '1:1 (Square)', value: '1:1', width: 1024, height: 1024 },
    { label: '16:9 (Landscape)', value: '16:9', width: 1344, height: 768 },
    { label: '9:16 (Portrait)', value: '9:16', width: 768, height: 1344 },
    { label: '4:3 (Standard)', value: '4:3', width: 1024, height: 768 },
    { label: '3:4 (Portrait)', value: '3:4', width: 768, height: 1024 },
    { label: 'Custom', value: 'custom', width: params.width, height: params.height },
  ];

  const stylePresets = [
    'none', 'enhance', 'anime', 'photographic', 'digital-art', 'comic-book', 
    'fantasy-art', 'line-art', 'analog-film', 'neon-punk', 'isometric', 
    'low-poly', 'origami', 'modeling-compound', 'cinematic', '3d-model'
  ];

  const clipGuidancePresets = [
    'NONE', 'FAST_BLUE', 'FAST_GREEN', 'SIMPLE', 'SLOW', 'SLOWER', 'SLOWEST'
  ];

  const handleGenerate = async () => {
    setError(null);
    
    if (!user) {
      // Guest mode - check limits
      if (!guestService.canGenerate()) {
        const errorMsg = `Guest limit reached! You can generate ${guestLimits.maxGenerations} images per day. Next reset in: ${guestService.getTimeUntilReset()}. Sign in for unlimited generations.`;
        setError(errorMsg);
        showWarning('Generation Limit Reached', errorMsg);
        return;
      }
      
      // Use a generation attempt
      if (!guestService.useGeneration()) {
        const errorMsg = 'Unable to use generation attempt. Please try again.';
        setError(errorMsg);
        showError('Generation Error', errorMsg);
        return;
      }
      
      // Update guest limits display
      setGuestLimits(guestService.getGuestLimits());
    }

    // Check if user has enough credits (only if API key is configured)
    const currentSettings = settingsService.getSettings();
    const selectedService = currentSettings.selectedAIService;
    let hasApiKey = false;
    
    switch (selectedService) {
      case 'STABILITY_AI':
        hasApiKey = !!currentSettings.stabilityApiKey;
        break;
      case 'REPLICATE':
        hasApiKey = !!currentSettings.replicateApiKey;
        break;
      case 'HUGGINGFACE':
        hasApiKey = !!currentSettings.huggingfaceApiKey;
        break;
    }

    if (hasApiKey && (!profile || profile.credits < creditsNeeded)) {
      setShowAuthPrompt(false);
      setCreditsModalOpen(true);
      showWarning('Insufficient Credits', `You need ${creditsNeeded} credits to generate an image.`);
      return;
    }

    if (!params.prompt.trim()) {
      const errorMsg = 'Please enter a prompt to generate an image';
      setError(errorMsg);
      showError('Missing Prompt', errorMsg);
      return;
    }

    setGenerating(true);
    setProgress(0);
    setResults([]);
    
    try {
      let generation = null;
      
      // Only create database record if API key is configured (real generation)
      if (hasApiKey) {
        const { data: generationResult, error: dbError } = await withErrorHandling(
          () => generationService.createGeneration(
            user.id,
            'image',
            params,
            appSettings.selectedAIService
          ),
          'create_generation_record'
        );

        if (dbError.error || !generationResult?.generation) {
          throw new Error(dbError.error?.message || 'Failed to create generation record');
        }
        
        generation = generationResult.generation;
        
        const { error: updateError } = await withErrorHandling(
          () => generationService.updateGeneration(generation.id, { status: 'processing' }),
          'update_generation_status'
        );
        
        if (updateError.error) {
          console.warn('Failed to update generation status:', updateError.error.message);
        }
      }

      // Progress simulation
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 85) {
            clearInterval(progressInterval);
            return 85;
          }
          return prev + Math.random() * 8;
        });
      }, 300);

      // Generate using AI service
      const { data: result, error: generationError } = await withErrorHandling(
        () => aiService.generateImage(params),
        'ai_image_generation'
      );
      
      clearInterval(progressInterval);
      setProgress(100);
      
      if (generationError.error) {
        throw generationError.error;
      }
      
      if (result?.status === 'completed' && result.url) {
        setResults([result.url]);
        showSuccess('Image Generated', 'Your image has been generated successfully!');
        
        // Update generation record with result (only if user is logged in and we have a real generation)
        if (user && generation) {
          const { error: updateError } = await withErrorHandling(
            () => generationService.updateGeneration(generation.id, {
              status: 'completed',
              result_url: result.url,
            }),
            'update_generation_completed'
          );
          
          if (updateError.error) {
            console.warn('Failed to update generation record:', updateError.error.message);
          }
        }
        
        // Refresh user profile to update credits (only if API key is configured)
        if (user && hasApiKey) {
          const { error: refreshError } = await withErrorHandling(
            () => refreshProfile(),
            'refresh_profile_after_generation'
          );
          
          if (refreshError.error) {
            console.warn('Failed to refresh profile:', refreshError.error.message);
          }
        }
      } else if (result?.status === 'failed') {
        // Update generation record with error (only if user is logged in and we have a real generation)
        if (user && generation) {
          const { error: updateError } = await withErrorHandling(
            () => generationService.updateGeneration(generation.id, {
              status: 'failed',
              error_message: result.error || 'Generation failed',
            }),
            'update_generation_failed'
          );
        
          // Refund credits
          const { error: refundError } = await withErrorHandling(
            () => generationService.refundCredits(generation.id),
            'refund_credits'
          );
          
          if (!refundError.error) {
            await refreshProfile();
          }
        }
        
        throw new Error(result.error || 'Generation failed');
      } else {
        // Update generation record with error (only if user is logged in and we have a real generation)
        if (user && generation) {
          const { error: updateError } = await withErrorHandling(
            () => generationService.updateGeneration(generation.id, {
              status: 'failed',
              error_message: 'Generation incomplete',
            }),
            'update_generation_incomplete'
          );
        
          // Refund credits
          const { error: refundError } = await withErrorHandling(
            () => generationService.refundCredits(generation.id),
            'refund_credits_incomplete'
          );
          
          if (!refundError.error) {
            await refreshProfile();
          }
        }
        
        throw new Error('Generation incomplete - please try again');
      }
    } catch (error) {
      const appError = errorHandler.handleGenerationError(error, 'image');
      
      // If guest mode and generation failed, refund the attempt
      if (!user) {
        const currentLimits = guestService.getGuestLimits();
        if (currentLimits.currentGenerations > 0) {
          const refundedLimits = {
            ...currentLimits,
            currentGenerations: currentLimits.currentGenerations - 1
          };
          localStorage.setItem('guestGenerationLimits', JSON.stringify(refundedLimits));
          setGuestLimits(refundedLimits);
        }
      }
      
      const errorMessage = appError.message;
      const suggestedAction = errorHandler.getSuggestedAction(error);
      
      setError(errorMessage);
      showError(
        'Generation Failed', 
        errorMessage,
        8000,
        suggestedAction ? {
          label: 'Learn More',
          onClick: () => {
            if (suggestedAction.includes('Settings')) {
              onViewChange('settings');
            } else if (suggestedAction.includes('migración')) {
              setSetupWizardOpen(true);
            }
          }
        } : undefined
      );
    } finally {
      setGenerating(false);
      setProgress(0);
    }
  };

  const handleDownload = (url: string, index: number) => {
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = `generated-image-${index + 1}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showSuccess('Download Started', 'Your image download has started.');
    } catch (error) {
      errorHandler.logError(error, 'image_download');
      showError('Download Failed', 'Failed to download image. Please try right-clicking and saving.');
    }
  };

  const handleCopyPrompt = () => {
    try {
      navigator.clipboard.writeText(params.prompt);
      showSuccess('Prompt Copied', 'Prompt has been copied to clipboard.');
    } catch (error) {
      errorHandler.logError(error, 'copy_prompt');
      showError('Copy Failed', 'Failed to copy prompt to clipboard.');
    }
  };

  const handleAspectRatioChange = (ratio: string) => {
    const selected = aspectRatios.find(ar => ar.value === ratio);
    if (selected && ratio !== 'custom') {
      setParams({
        ...params,
        aspectRatio: ratio,
        width: selected.width,
        height: selected.height
      });
    } else {
      setParams({ ...params, aspectRatio: ratio });
    }
  };

  return (
    <ErrorBoundary context="image_generator">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Parameters Panel */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Settings className="h-5 w-5 mr-2" />
            Generation Parameters
          </h2>

          <div className="space-y-4">
            {/* Prompt */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prompt *
              </label>
              <textarea
                value={params.prompt}
                onChange={(e) => setParams({ ...params, prompt: e.target.value })}
                placeholder="Describe what you want to generate..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                rows={3}
              />
            </div>

            {/* Negative Prompt */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Negative Prompt
              </label>
              <textarea
                value={params.negativePrompt}
                onChange={(e) => setParams({ ...params, negativePrompt: e.target.value })}
                placeholder="What to avoid in the image..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                rows={2}
              />
            </div>

            {/* Model Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Model
              </label>
              <select
                value={params.model}
                onChange={(e) => setParams({ ...params, model: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Aspect Ratio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Aspect Ratio
              </label>
              <select
                value={params.aspectRatio}
                onChange={(e) => handleAspectRatioChange(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {aspectRatios.map((ratio) => (
                  <option key={ratio.value} value={ratio.value}>
                    {ratio.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Dimensions (only show if custom aspect ratio) */}
            {params.aspectRatio === 'custom' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Width
                  </label>
                  <input
                    type="number"
                    value={params.width}
                    onChange={(e) => setParams({ ...params, width: parseInt(e.target.value) || 512 })}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="128"
                    max="2048"
                    step="64"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Height
                  </label>
                  <input
                    type="number"
                    value={params.height}
                    onChange={(e) => setParams({ ...params, height: parseInt(e.target.value) || 512 })}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    min="128"
                    max="2048"
                    step="64"
                  />
                </div>
              </div>
            )}

            {/* Style Preset */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Style Preset
              </label>
              <select
                value={params.stylePreset}
                onChange={(e) => setParams({ ...params, stylePreset: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {stylePresets.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset === 'none' ? 'None' : preset.split('-').map(word => 
                      word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* CLIP Guidance Preset */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                CLIP Guidance
              </label>
              <select
                value={params.clipGuidancePreset}
                onChange={(e) => setParams({ ...params, clipGuidancePreset: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {clipGuidancePresets.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Dimensions Display */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Width
                </label>
                <div className="text-sm text-gray-500 bg-gray-50 p-2 rounded">
                  {params.width}px
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Height
                </label>
                <div className="text-sm text-gray-500 bg-gray-50 p-2 rounded">
                  {params.height}px
                </div>
              </div>
            </div>

            {/* Steps and CFG Scale */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Steps: {params.steps}
                </label>
                <input
                  type="range"
                  value={params.steps}
                  onChange={(e) => setParams({ ...params, steps: parseInt(e.target.value) })}
                  className="w-full"
                  min="1"
                  max="150"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  CFG Scale: {params.cfgScale}
                </label>
                <input
                  type="range"
                  value={params.cfgScale}
                  onChange={(e) => setParams({ ...params, cfgScale: parseFloat(e.target.value) })}
                  className="w-full"
                  min="1"
                  max="20"
                  step="0.1"
                />
              </div>
            </div>

            {/* Init Image Strength (for img2img) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Image Strength: {params.initImageStrength}
              </label>
              <input
                type="range"
                value={params.initImageStrength}
                onChange={(e) => setParams({ ...params, initImageStrength: parseFloat(e.target.value) })}
                className="w-full"
                min="0.1"
                max="1"
                step="0.05"
              />
              <div className="text-xs text-gray-500 mt-1">
                Lower values preserve more of the original image
              </div>
            </div>

            {/* Sampler */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sampler
              </label>
              <select
                value={params.sampler}
                onChange={(e) => setParams({ ...params, sampler: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {samplers.map((sampler) => (
                  <option key={sampler} value={sampler}>
                    {sampler}
                  </option>
                ))}
              </select>
            </div>

            {/* Batch Size */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Batch Size
              </label>
              <input
                type="number"
                value={params.batchSize}
                onChange={(e) => setParams({ ...params, batchSize: parseInt(e.target.value) || 1 })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                min="1"
                max="8"
              />
            </div>

            {/* Seed */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seed (-1 for random)
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={params.seed}
                  onChange={(e) => setParams({ ...params, seed: parseInt(e.target.value) || -1 })}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <button
                  onClick={() => setParams({ ...params, seed: Math.floor(Math.random() * 1000000) })}
                  className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  title="Generate random seed"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={generating || !params.prompt.trim() || (!user && !guestService.canGenerate())}
            className={`w-full mt-6 py-3 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
              generating || !params.prompt.trim() || (!user && !guestService.canGenerate())
                  ? 'bg-gray-400 cursor-not-allowed text-white'
                  : !user
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {generating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Generating... {Math.round(progress)}%</span>
              </>
            ) : !user && guestService.canGenerate() ? (
              <>
                <Play className="h-5 w-5" />
                <span>Generate (Guest Mode)</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5" />
                <span>Generate</span>
              </>
            )}
          </button>

          {/* User Status Info */}
          {user && profile ? (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-blue-700 dark:text-blue-300">Credits available:</span>
                <span className="font-medium text-blue-900 dark:text-blue-100">{profile.credits}</span>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Cost: {creditsNeeded} credits per generation</p>
            </div>
          ) : !user ? (
            <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-green-700 dark:text-green-300">Guest generations remaining:</span>
                <span className="font-medium text-green-900 dark:text-green-100">{guestLimits.maxGenerations - guestLimits.currentGenerations}</span>
              </div>
              <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                Resets in: {guestService.getTimeUntilReset()} • Sign in for unlimited generations
              </p>
              {!guestService.canGenerate() && (
                <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
                  <p className="text-xs text-yellow-700 dark:text-yellow-300">
                    Daily limit reached! Sign in to continue generating or wait for reset.
                  </p>
                </div>
              )}
            </div>
          ) : null}

          {/* Progress Bar */}
          {generating && (
            <div className="mt-4">
              <div className="bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-red-800 font-medium">Generation Error</h4>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                  <button
                    onClick={() => setError(null)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium mt-2"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Results Panel */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <Image className="h-5 w-5 mr-2" />
              Generated Images
            </h2>
            {params.prompt && (
              <button
                onClick={handleCopyPrompt}
                className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
              >
                <Copy className="h-4 w-4" />
                <span>Copy Prompt</span>
              </button>
            )}
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((result, index) => (
                <div key={index} className="group relative">
                  <img
                    src={result}
                    alt={`Generated ${index + 1}`}
                    className="w-full h-64 object-cover rounded-lg"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                      <button 
                        onClick={() => handleDownload(result, index)}
                        className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                        title="Download image"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      {user && (
                        <button 
                          onClick={handleCopyPrompt}
                          className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                          title="Copy prompt"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Image className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">
                {!user ? 'No images generated in this session' : 'No images generated yet'}
              </p>
              <p className="text-sm text-gray-400">
                {!user 
                  ? `Enter a prompt and generate (${guestLimits.maxGenerations - guestLimits.currentGenerations} attempts remaining)`
                  : 'Enter a prompt and click generate to create your first image'
                }
              </p>
              {!user && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg max-w-md mx-auto">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    <strong>Guest Mode:</strong> Images are only downloadable and not saved to your account. 
                    Sign in to save your generations and get unlimited access.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Advanced Settings Panel */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mt-6">
          <h3 className="text-md font-medium text-gray-900 mb-4 flex items-center">
            <Sliders className="h-4 w-4 mr-2" />
            Advanced Settings
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Service
              </label>
              <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                {appSettings.selectedAIService}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API Status
              </label>
              <div className={`text-sm p-2 rounded ${
                (appSettings.selectedAIService === 'STABILITY_AI' && appSettings.stabilityApiKey) ||
                (appSettings.selectedAIService === 'REPLICATE' && appSettings.replicateApiKey) ||
                (appSettings.selectedAIService === 'HUGGINGFACE' && appSettings.huggingfaceApiKey)
                  ? 'text-green-600 bg-green-50' 
                  : 'text-red-600 bg-red-50'
              }`}>
                {(appSettings.selectedAIService === 'STABILITY_AI' && appSettings.stabilityApiKey) ||
                 (appSettings.selectedAIService === 'REPLICATE' && appSettings.replicateApiKey) ||
                 (appSettings.selectedAIService === 'HUGGINGFACE' && appSettings.huggingfaceApiKey)
                  ? 'API Key Configured' 
                  : 'API Key Required'
                }
              </div>
            </div>
          </div>
        </div>

        {/* Auth and Credits Modals */}
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => {
            setAuthModalOpen(false);
            setShowAuthPrompt(false);
          }}
        />
        {user && (
          <CreditsModal
            isOpen={creditsModalOpen}
            onClose={() => setCreditsModalOpen(false)}
          />
        )}
      </div>
    </div>
    </ErrorBoundary>
  );
}