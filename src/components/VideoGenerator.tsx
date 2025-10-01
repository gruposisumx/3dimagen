import React, { useState } from 'react';
import { Video, Settings, Play, Download, RefreshCw, Copy, AlertCircle } from 'lucide-react';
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

export default function VideoGenerator() {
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
    width: 512,
    height: 512,
    steps: 20,
    cfgScale: 7,
    seed: -1,
    sampler: 'DPM++ 2M Karras',
    model: 'animatediff',
    batchSize: 1,
    frames: 16,
    fps: 8,
    duration: 2,
    motionStrength: 0.8,
  });

  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guestLimits, setGuestLimits] = useState(guestService.getGuestLimits());

  // Calculate credits needed
  const creditsNeeded = CREDIT_COSTS.video.REPLICATE || 20;

  const models = [
    { id: 'animatediff', name: 'AnimateDiff' },
    { id: 'stable-video', name: 'Stable Video Diffusion' },
    { id: 'zeroscope', name: 'Zeroscope' },
    { id: 'modelscope', name: 'ModelScope' },
  ];

  const handleGenerate = async () => {
    setError(null);
    
    if (!user) {
      // Guest mode - check limits
      if (!guestService.canGenerate()) {
        const errorMsg = `Guest limit reached! You can generate ${guestLimits.maxGenerations} videos per day. Next reset in: ${guestService.getTimeUntilReset()}. Sign in for unlimited generations.`;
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

    // Check if API key is configured for Replicate (only service that supports video)
    const currentSettings = settingsService.getSettings();
    const hasApiKey = !!currentSettings.replicateApiKey;

    // Check if user has enough credits (only if API key is configured)
    if (hasApiKey && (!profile || profile.credits < creditsNeeded)) {
      setShowAuthPrompt(false);
      setCreditsModalOpen(true);
      showWarning('Insufficient Credits', `You need ${creditsNeeded} credits to generate a video.`);
      return;
    }

    if (!params.prompt.trim()) {
      const errorMsg = 'Please enter a prompt to generate a video';
      setError(errorMsg);
      showError('Missing Prompt', errorMsg);
      return;
    }

    setGenerating(true);
    
    try {
      let generation = null;
      
      // Only create database record if API key is configured (real generation)
      if (hasApiKey) {
        const { data: generationResult, error: dbError } = await withErrorHandling(
          () => generationService.createGeneration(
            user.id,
            'video',
            params,
            'REPLICATE'
          ),
          'create_video_generation_record'
        );

        if (dbError.error || !generationResult?.generation) {
          throw new Error(dbError.error?.message || 'Failed to create generation record');
        }
        
        generation = generationResult.generation;
        
        const { error: updateError } = await withErrorHandling(
          () => generationService.updateGeneration(generation.id, { status: 'processing' }),
          'update_video_generation_status'
        );
        
        if (updateError.error) {
          console.warn('Failed to update generation status:', updateError.error.message);
        }
      }

      // Generate using AI service
      const { data: result, error: generationError } = await withErrorHandling(
        () => aiService.generateVideo(params),
        'ai_video_generation'
      );
      
      if (generationError.error) {
        throw generationError.error;
      }
      
      if (result?.status === 'completed') {
        setResults([result.url]);
        showSuccess('Video Generated', 'Your video has been generated successfully!');
        
        // Update generation record with result (only if user is logged in and we have a real generation)
        if (user && generation) {
          const { error: updateError } = await withErrorHandling(
            () => generationService.updateGeneration(generation.id, {
              status: 'completed',
              result_url: result.url,
            }),
            'update_video_generation_completed'
          );
          
          if (updateError.error) {
            console.warn('Failed to update generation record:', updateError.error.message);
          }
        }
        
        // Refresh user profile to update credits (only if API key is configured)
        if (user && hasApiKey) {
          const { error: refreshError } = await withErrorHandling(
            () => refreshProfile(),
            'refresh_profile_after_video_generation'
          );
          
          if (refreshError.error) {
            console.warn('Failed to refresh profile:', refreshError.error.message);
          }
        }
      } else {
        // Update generation record with error (only if user is logged in and we have a real generation)
        if (user && generation) {
          const { error: updateError } = await withErrorHandling(
            () => generationService.updateGeneration(generation.id, {
              status: 'failed',
              error_message: result?.error || 'Video generation failed',
            }),
            'update_video_generation_failed'
          );
        
          // Refund credits
          const { error: refundError } = await withErrorHandling(
            () => generationService.refundCredits(generation.id),
            'refund_video_credits'
          );
          
          if (!refundError.error) {
            await refreshProfile();
          }
        }
        
        throw new Error(result?.error || 'Video generation failed');
      }
    } catch (error) {
      const appError = errorHandler.handleGenerationError(error, 'video');
      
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
        'Video Generation Failed', 
        errorMessage,
        8000,
        suggestedAction ? {
          label: 'Get Help',
          onClick: () => {
            if (suggestedAction.includes('Settings')) {
              onViewChange('settings');
            }
          }
        } : undefined
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <ErrorBoundary context="video_generator">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Parameters Panel */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Settings className="h-5 w-5 mr-2" />
            Video Parameters
          </h2>

          <div className="space-y-4">
            {/* Prompt */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prompt
              </label>
              <textarea
                value={params.prompt}
                onChange={(e) => setParams({ ...params, prompt: e.target.value })}
                placeholder="Describe the video you want to generate..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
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
                placeholder="What to avoid in the video..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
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
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dimensions */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Width
                </label>
                <input
                  type="number"
                  value={params.width}
                  onChange={(e) => setParams({ ...params, width: parseInt(e.target.value) })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  min="128"
                  max="1024"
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
                  onChange={(e) => setParams({ ...params, height: parseInt(e.target.value) })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  min="128"
                  max="1024"
                  step="64"
                />
              </div>
            </div>

            {/* Video Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Frames
                </label>
                <input
                  type="number"
                  value={params.frames}
                  onChange={(e) => setParams({ ...params, frames: parseInt(e.target.value) })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  min="8"
                  max="32"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  FPS
                </label>
                <input
                  type="number"
                  value={params.fps}
                  onChange={(e) => setParams({ ...params, fps: parseInt(e.target.value) })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  min="4"
                  max="30"
                />
              </div>
            </div>

            {/* Motion Strength */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Motion Strength: {params.motionStrength}
              </label>
              <input
                type="range"
                value={params.motionStrength}
                onChange={(e) => setParams({ ...params, motionStrength: parseFloat(e.target.value) })}
                className="w-full"
                min="0"
                max="1"
                step="0.1"
              />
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
                  max="50"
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

            {/* Seed */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seed (-1 for random)
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={params.seed}
                  onChange={(e) => setParams({ ...params, seed: parseInt(e.target.value) })}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
                <button
                  onClick={() => setParams({ ...params, seed: Math.floor(Math.random() * 1000000) })}
                  className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={generating || !params.prompt || (!user && !guestService.canGenerate())}
            className={`w-full mt-6 py-3 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
              generating || !params.prompt || (!user && !guestService.canGenerate())
                  ? 'bg-gray-400 cursor-not-allowed text-white'
                  : !user
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
          >
            {generating ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span>Generating...</span>
              </>
            ) : !user && guestService.canGenerate() ? (
              <>
                <Play className="h-5 w-5" />
                <span>Generate (Guest Mode)</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5" />
                <span>Generate Video</span>
              </>
            )}
          </button>

          {/* User Status Info */}
          {user && profile ? (
            <div className="mt-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-purple-700 dark:text-purple-300">Credits available:</span>
                <span className="font-medium text-purple-900 dark:text-purple-100">{profile.credits}</span>
              </div>
              <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">Cost: {creditsNeeded} credits per video</p>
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
        </div>
      </div>

      {/* Results Panel */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Video className="h-5 w-5 mr-2" />
            Generated Videos
          </h2>

          {results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((result, index) => (
                <div key={index} className="group relative">
                  <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center">
                    <div className="text-center">
                      <Video className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                      <p className="text-gray-600">Video {index + 1}</p>
                      <p className="text-sm text-gray-400">{params.frames} frames • {params.fps} FPS</p>
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                      <button className="p-2 bg-white rounded-full hover:bg-gray-100">
                        <Play className="h-4 w-4" />
                      </button>
                      <button className="p-2 bg-white rounded-full hover:bg-gray-100">
                        <Download className="h-4 w-4" />
                      </button>
                      {user && (
                        <button className="p-2 bg-white rounded-full hover:bg-gray-100">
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
              <Video className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">
                {!user ? 'No videos generated in this session' : 'No videos generated yet'}
              </p>
              <p className="text-sm text-gray-400">
                {!user 
                  ? `Enter a prompt and generate (${guestLimits.maxGenerations - guestLimits.currentGenerations} attempts remaining)`
                  : 'Enter a prompt and click generate to create your first video'
                }
              </p>
              {!user && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg max-w-md mx-auto">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    <strong>Guest Mode:</strong> Videos are only downloadable and not saved to your account. 
                    Sign in to save your generations and get unlimited access.
                  </p>
                </div>
              )}
            </div>
          )}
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

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start space-x-2">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-red-800 font-medium">Video Generation Error</h4>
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
    </ErrorBoundary>
  );
}