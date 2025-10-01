import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Layers, Trash2, FolderOpen, HardDrive, Download, CheckCircle, AlertCircle, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { civitaiService } from '../services/civitaiService';
import { InstalledModel } from '../types';
import AuthModal from './Auth/AuthModal';

// Define props interface for type safety
interface ModelManagerProps {
  className?: string;
}

// Define component with typed props
const ModelManager: React.FC<ModelManagerProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [installedModels, setInstalledModels] = useState<InstalledModel[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  // Load installed models
  const loadInstalledModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const models = await civitaiService.getInstalledModels();
      setInstalledModels(models);
    } catch (error) {
      console.error('Error loading installed models:', error);
      setError('Failed to load models. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Check for authentication
  useEffect(() => {
    if (!user) {
      setAuthModalOpen(true);
    } else {
      loadInstalledModels();
    }
  }, [user, loadInstalledModels]);

  // Calculate total storage size
  const totalSize = useMemo(() => {
    return installedModels.reduce((acc, model) => {
      if (!model.size) return acc;
      const sizeStr = model.size.toString();
      const sizeInGB = parseFloat(sizeStr.replace(/[^0-9.]/g, ''));
      return acc + (sizeStr.includes('GB') ? sizeInGB : sizeInGB / 1024);
    }, 0);
  }, [installedModels]);

  // Group models by type
  const modelsByType = useMemo(() => {
    return installedModels.reduce((acc, model) => {
      if (!acc[model.type]) acc[model.type] = [];
      acc[model.type].push(model);
      return acc;
    }, {} as Record<string, InstalledModel[]>);
  }, [installedModels]);

  // Handle model selection
  const handleSelectModel = useCallback((modelId: string) => {
    setSelectedModels(prev =>
      prev.includes(modelId)
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId]
    );
  }, []);

  // Select/deselect all models
  const handleSelectAll = useCallback(() => {
    setSelectedModels(
      selectedModels.length === installedModels.length
        ? []
        : installedModels.map(m => m.id)
    );
  }, [selectedModels.length, installedModels]);

  // Delete selected models with confirmation
  const handleDeleteSelected = useCallback(async () => {
    if (selectedModels.length === 0) return;
    setIsDeleting(true);
    try {
      const updatedModels = installedModels.filter(model => !selectedModels.includes(model.id));
      await civitaiService.deleteModels(selectedModels);
      setInstalledModels(updatedModels);
      localStorage.setItem('installedModels', JSON.stringify(updatedModels));
      setSelectedModels([]);
      setShowConfirmDelete(false);
    } catch (error) {
      console.error('Error deleting models:', error);
      setError('Failed to delete models. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  }, [selectedModels, installedModels]);

  // Open model folder
  const handleOpenFolder = useCallback((path: string) => {
    console.log('Opening folder:', path);
    // Implement folder opening logic here
  }, []);

  // Check for model updates
  const checkForUpdates = useCallback(async () => {
    setLoading(true);
    try {
      const updates = await civitaiService.checkForUpdates();
      return updates;
    } catch (error) {
      console.error('Error checking for updates:', error);
      setError('Failed to check for updates. Please try again.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Get type-specific styling
  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'checkpoint':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'lora':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'controlnet':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'embedding':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
    }
  };

  return (
    <div className={`space-y-6 p-4 max-w-7xl mx-auto ${className}`}>
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center space-x-3">
          <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" aria-hidden="true" />
          <p className="text-red-700 dark:text-red-300">{error}</p>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      {/* Auth Required Message */}
      {!user && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <div className="flex items-center space-x-3">
            <AlertCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div>
              <h3 className="text-lg font-medium text-blue-900 dark:text-blue-100">
                Sign In Required
              </h3>
              <p className="text-blue-700 dark:text-blue-300 mt-1">
                Please sign in to manage your installed models and track your downloads.
              </p>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="mt-3 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50"
                disabled={loading}
                aria-label="Sign in to continue"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Storage Overview */}
      <div
        className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-6 ${
          !user ? 'opacity-50 pointer-events-none' : ''
        }`}
        role="region"
        aria-label="Storage Overview"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center">
            <HardDrive className="h-5 w-5 mr-2" aria-hidden="true" />
            Storage Overview
          </h2>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {user ? `${installedModels.length} models installed` : 'Sign in to view'}
            </span>
            <button
              onClick={loadInstalledModels}
              disabled={loading}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
              aria-label="Refresh models"
              title="Refresh models"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
ews
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {totalSize.toFixed(1)} GB
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Total Size</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {modelsByType.checkpoint?.length || 0}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Checkpoints</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {modelsByType.lora?.length || 0}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">LoRAs</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {modelsByType.controlnet?.length || 0}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">ControlNets</div>
          </div>
        </div>
        <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${Math.min((totalSize / 50) * 100, 100)}%` }}
            aria-label={`Storage usage: ${totalSize.toFixed(1)} GB of 50 GB`}
          />
        </div>
        <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400 mt-2">
          <span>{totalSize.toFixed(1)} GB used</span>
          <span>50 GB available</span>
        </div>
      </div>

      {/* Model List */}
      {user && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center">
              <Layers className="h-5 w-5 mr-2" aria-hidden="true" />
              Installed Models
            </h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleSelectAll}
                className="px-3 py-1 text-sm text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                aria-label={selectedModels.length === installedModels.length ? 'Deselect all' : 'Select all'}
              >
                {selectedModels.length === installedModels.length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                onClick={() => setShowConfirmDelete(true)}
                disabled={selectedModels.length === 0 || isDeleting}
                className="px-3 py-1 text-sm text-red-600 dark:text-red-400 border border-red-300 dark:border-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                aria-label="Delete selected models"
              >
                <Trash2 className="h-4 w-4 inline mr-1" aria-hidden="true" />
                Delete Selected
              </button>
            </div>
          </div>
          {showConfirmDelete && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-4 flex items-center space-x-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" aria-hidden="true" />
              <p className="text-yellow-700 dark:text-yellow-300">
                Are you sure you want to delete {selectedModels.length} model(s)?
              </p>
              <div className="flex space-x-2 ml-auto">
                <button
                  onClick={() => setShowConfirmDelete(false)}
                  className="px-3 py-1 text-sm text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                  aria-label="Cancel deletion"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteSelected}
                  disabled={isDeleting}
                  className="px-3 py-1 text-sm text-red-600 dark:text-red-400 border border-red-300 dark:border-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:animate-pulse"
                  aria-label="Confirm deletion"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          )}
          <div className="space-y-2">
            {Object.entries(modelsByType).map(([type, models]) => (
              <div key={type} className="mt-4">
                <h3 className="text-md font-medium text-gray-900 dark:text-gray-100 capitalize">{type}</h3>
                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                  {models.map(model => (
                    <li
                      key={model.id}
                      className="py-3 flex items-center space-x-3 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedModels.includes(model.id)}
                        onChange={() => handleSelectModel(model.id)}
                        className="h-4 w-4 text-blue-600 dark:text-blue-400 border-gray-300 rounded"
                        aria-label={`Select ${model.name}`}
                      />
                      <span className={`px-2 py-1 text-xs font-medium rounded ${getTypeColor(type)}`}>
                        {type}
                      </span>
                      <span className="flex-1 text-sm text-gray-900 dark:text-gray-100">{model.name}</span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{model.size}</span>
                      <button
                        onClick={() => handleOpenFolder(model.path)}
                        className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        aria-label={`Open folder for ${model.name}`}
                        title="Open folder"
                      >
                        <FolderOpen className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelManager;