import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  Download,
  Star,
  Eye,
  Filter,
  Tag,
  Shield,
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { ErrorBoundary } from './ErrorBoundary';
import { CivitAIModel } from '../types';
import { civitaiService } from '../services/civitaiService';
import { settingsService } from '../services/settingsService';
import { errorHandler, withErrorHandling } from '../services/errorService';
import AuthModal from './Auth/AuthModal';

export default function ModelBrowser() {
  const { user } = useAuth();
  const { showError, showSuccess, showWarning, showInfo } = useToastContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [sortBy, setSortBy] = useState('Most Downloaded');
  const [contentFilter, setContentFilter] = useState('safe');
  const [models, setModels] = useState<CivitAIModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [downloadingModels, setDownloadingModels] = useState<Set<string>>(
    new Set()
  );
  const [downloadProgress, setDownloadProgress] = useState<
    Record<string, number>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Refs for infinite scroll
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Debounced search
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Initialize CivitAI service with API key from settings
  useEffect(() => {
    const settings = settingsService.getSettings();
    civitaiService.setApiKey(settings.civitaiApiKey);
  }, []);

  useEffect(() => {
    // Update CivitAI service when settings change
    const unsubscribe = settingsService.subscribe((newSettings) => {
      civitaiService.setApiKey(newSettings.civitaiApiKey);
    });

    return unsubscribe;
  }, []);

  // Reset and load models when filters change
  useEffect(() => {
    if (!isInitialLoad) {
      resetAndLoadModels();
    }
  }, [debouncedSearchTerm, selectedType, sortBy, contentFilter]);

  // Setup intersection observer for infinite scroll
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasMore && !loading && !loadingMore) {
          console.log('🔎 Intersection detected, loading more models...');
          loadMoreModels();
        }
      },
      {
        threshold: 0.1,
        rootMargin: '200px',
      }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef && !loading && models.length > 0) {
      observerRef.current.observe(currentRef);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, loading, loadingMore, models.length]);

  const resetAndLoadModels = useCallback(async () => {
    setModels([]);
    setCurrentPage(1);
    setHasMore(true);
    setError(null);
    await loadModels(1, true);
  }, [debouncedSearchTerm, selectedType, sortBy, contentFilter]);

  const loadModels = async (page: number = 1, isReset: boolean = false) => {
    if (isReset) {
      setLoading(true);
      setIsInitialLoad(true);
    } else {
      setLoadingMore(true);
    }

    setError(null);

    try {
      console.log(
        `🔄 Loading models - Page: ${page}, Search: "${debouncedSearchTerm}", Type: ${selectedType}, Sort: ${sortBy}, Reset: ${isReset}`
      );

      const { data: result, error: searchError } = await withErrorHandling(
        () => civitaiService.searchModels(
          debouncedSearchTerm,
          selectedType,
          sortBy,
          contentFilter,
          page,
          20
        ),
        'civitai_search_models'
      );

      if (searchError.error) {
        throw searchError.error;
      }

      const newModels = result?.models || [];
      const hasMoreResults = result?.hasMore || false;
      const nextPageNum = result?.nextPage || page + 1;

      console.log(
        `✅ Loaded ${newModels.length} models, hasMore: ${hasMoreResults}, nextPage: ${nextPageNum}`
      );

      if (isReset) {
        setModels(newModels);
      } else {
        setModels((prev) => {
          const existingIds = new Set(prev.map(m => m.id));
          const uniqueNewModels = newModels.filter(m => !existingIds.has(m.id));
          console.log(`🆕 Adding ${uniqueNewModels.length} new unique models (filtered ${newModels.length - uniqueNewModels.length} duplicates)`);
          return [...prev, ...uniqueNewModels];
        });
      }

      setHasMore(hasMoreResults);
      setCurrentPage(nextPageNum);

      if ((result?.models.length || 0) === 0 && page === 1) {
        console.log('No models found for current search criteria');
        // Don't set error for empty results, just show empty state
      }
    } catch (error) {
      const appError = errorHandler.handleAPIError(error, 'civitai');
      const errorMessage = 'Error al cargar modelos de CivitAI. Mostrando datos de demostración.';
      setError(errorMessage);
      showWarning('Model Loading Error', appError.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setIsInitialLoad(false);
    }
  };

  const loadMoreModels = useCallback(async () => {
    if (!hasMore || loading || loadingMore) {
      console.log('🚫 Skipping load more:', { hasMore, loading, loadingMore });
      return;
    }

    console.log('📥 Loading more models, current page:', currentPage);
    await loadModels(currentPage, false);
  }, [currentPage, hasMore, loading, loadingMore, debouncedSearchTerm, selectedType, sortBy, contentFilter]);

  const handleDownload = async (model: CivitAIModel) => {
    if (model.isInstalled || downloadingModels.has(model.id)) return;

    // Check if user is authenticated for downloads
    if (!user) {
      setAuthModalOpen(true);
      showInfo('Sign In Required', 'Please sign in to download models.');
      return;
    }

    setDownloadingModels((prev) => new Set(prev).add(model.id));
    setDownloadProgress((prev) => ({ ...prev, [model.id]: 0 }));

    try {
      const { data: success, error } = await withErrorHandling(
        () => civitaiService.downloadModel(model, (progress) => {
          setDownloadProgress((prev) => ({ ...prev, [model.id]: progress }));
        }),
        'download_model'
      );

      if (error.error) {
        throw error.error;
      }

      if (success) {
        // Update model status
        setModels((prev) =>
          prev.map((m) => (m.id === model.id ? { ...m, isInstalled: true } : m))
        );

        // Show success message
        showSuccess('Download Complete', `Model "${model.name}" downloaded successfully!`);
      } else {
        showError('Download Failed', 'Failed to download model. Please try again.');
      }
    } catch (error) {
      const appError = errorHandler.handleAPIError(error, 'model_download');
      showError('Download Error', appError.message);
    } finally {
      setDownloadingModels((prev) => {
        const newSet = new Set(prev);
        newSet.delete(model.id);
        return newSet;
      });
      setDownloadProgress((prev) => {
        const newProgress = { ...prev };
        delete newProgress[model.id];
        return newProgress;
      });
    }
  };

  const getContentFilterIcon = (filter: string) => {
    switch (filter) {
      case 'safe':
        return <Shield className="h-4 w-4 text-green-600" />;
      case 'moderate':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case 'all':
        return <Eye className="h-4 w-4 text-red-600" />;
      default:
        return <Shield className="h-4 w-4 text-green-600" />;
    }
  };

  const getContentFilterLabel = (filter: string) => {
    switch (filter) {
      case 'safe':
        return 'Solo contenido seguro';
      case 'moderate':
        return 'Contenido moderado';
      case 'all':
        return 'Todo el contenido';
      default:
        return 'Solo contenido seguro';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'checkpoint':
        return 'bg-blue-100 text-blue-800';
      case 'lora':
        return 'bg-purple-100 text-purple-800';
      case 'controlnet':
        return 'bg-green-100 text-green-800';
      case 'embedding':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <ErrorBoundary context="model_browser">
      <div className="space-y-6">
      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex flex-col space-y-4">
          {/* Search Bar */}
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar modelos por nombre, creador o etiquetas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-3 border rounded-lg transition-colors flex items-center space-x-2 ${
                showFilters
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              <Filter className="h-4 w-4" />
              <span>Filtros</span>
            </button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              {/* Type Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo de Modelo
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Todos los tipos</option>
                  <option value="checkpoint">Checkpoints</option>
                  <option value="lora">LoRA</option>
                  <option value="controlnet">ControlNet</option>
                  <option value="embedding">Embeddings</option>
                </select>
              </div>

              {/* Sort Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ordenar por
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="Most Downloaded">Más Descargados</option>
                  <option value="Highest Rated">Mejor Valorados</option>
                  <option value="Most Liked">Más Gustados</option>
                  <option value="Newest">Más Recientes</option>
                  <option value="Most Discussed">Más Comentados</option>
                </select>
              </div>

              {/* Content Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Filtro de Contenido
                </label>
                <select
                  value={contentFilter}
                  onChange={(e) => setContentFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="safe">Solo contenido seguro</option>
                  <option value="moderate">Contenido moderado</option>
                  <option value="all">Todo el contenido</option>
                </select>
              </div>

              {/* Refresh Button */}
              <div className="flex items-end">
                <button
                  onClick={resetAndLoadModels}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center justify-center space-x-2"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  />
                  <span>Actualizar</span>
                </button>
              </div>
            </div>
          )}

          {/* Active Filters Display */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-600">Filtros activos:</span>

            <div className="flex items-center space-x-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
              {getContentFilterIcon(contentFilter)}
              <span>{getContentFilterLabel(contentFilter)}</span>
            </div>

            {selectedType !== 'all' && (
              <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs">
                Tipo: {selectedType.toUpperCase()}
              </span>
            )}

            {debouncedSearchTerm && (
              <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                Búsqueda: "{debouncedSearchTerm}"
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-blue-600" />
            <div className="flex-1">
              <p className="text-blue-800 font-medium">
                Información sobre los modelos
              </p>
              <p className="text-blue-700 text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && isInitialLoad && (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Cargando modelos desde CivitAI...</p>
          <p className="text-sm text-gray-400">
            Conectando con la API y obteniendo los últimos modelos
          </p>
        </div>
      )}

      {/* Models Grid */}
      {!loading && models.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {models.map((model) => (
              <div
                key={model.id}
                className="bg-white rounded-lg shadow-sm border overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="relative">
                  <img
                    src={model.imageUrl}
                    alt={model.name}
                    className="w-full h-48 object-cover"
                    loading="lazy"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src =
                        'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&dpr=2';
                    }}
                  />
                  <div className="absolute top-2 right-2">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded ${getTypeColor(
                        model.type
                      )}`}
                    >
                      {model.type.toUpperCase()}
                    </span>
                  </div>
                  {model.isInstalled && (
                    <div className="absolute top-2 left-2">
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded flex items-center space-x-1">
                        <CheckCircle className="h-3 w-3" />
                        <span>Instalado</span>
                      </span>
                    </div>
                  )}
                  {downloadingModels.has(model.id) && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                      <div className="text-center text-white">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                        <p className="text-sm">Descargando...</p>
                        <p className="text-xs">
                          {Math.round(downloadProgress[model.id] || 0)}%
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">
                    {model.name}
                  </h3>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {model.description}
                  </p>

                  <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                    <span>por {model.creator}</span>
                    <span>{model.size}</span>
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1">
                        <Star className="h-4 w-4 text-yellow-500 fill-current" />
                        <span className="text-sm">
                          {model.rating.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Download className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">
                          {model.downloadCount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <span className="text-sm text-gray-500">
                      v{model.version}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    {model.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded flex items-center space-x-1"
                      >
                        <Tag className="h-3 w-3" />
                        <span>{tag}</span>
                      </span>
                    ))}
                    {model.tags.length > 3 && (
                      <span className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
                        +{model.tags.length - 3} más
                      </span>
                    )}
                  </div>

                  <button
                    className={`w-full py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
                      model.isInstalled
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : downloadingModels.has(model.id)
                        ? 'bg-gray-100 text-gray-600 cursor-not-allowed'
                        : !user
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                    disabled={
                      model.isInstalled || downloadingModels.has(model.id)
                    }
                    onClick={() => handleDownload(model)}
                  >
                    {model.isInstalled ? (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        <span>Instalado</span>
                      </>
                    ) : downloadingModels.has(model.id) ? (
                      <>
                        <Clock className="h-4 w-4 animate-spin" />
                        <span>
                          Descargando...{' '}
                          {Math.round(downloadProgress[model.id] || 0)}%
                        </span>
                      </>
                    ) : !user ? (
                      <>
                        <Download className="h-4 w-4" />
                        <span>Sign In to Download</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>Descargar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Load More Trigger */}
          {hasMore && (
            <div ref={loadMoreRef} className="flex justify-center py-8">
              {loadingMore ? (
                <div className="flex items-center space-x-2 text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Cargando más modelos...</span>
                </div>
              ) : (
                <div className="h-20 flex items-center justify-center text-gray-400">
                  <span className="text-sm">Desplázate para cargar más...</span>
                </div>
              )}
            </div>
          )}

          {!hasMore && models.length > 0 && (
            <div className="flex justify-center py-8">
              <div className="text-center text-gray-500">
                <p>Has llegado al final de los resultados</p>
                <p className="text-sm">
                  Se mostraron {models.length} modelos en total
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Empty State */}
      {!loading && models.length === 0 && !error && (
        <div className="text-center py-12">
          <Search className="h-16 w-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 text-lg mb-2">
            No se encontraron modelos
          </p>
          <p className="text-sm text-gray-400 mb-4">
            {debouncedSearchTerm
              ? 'Intenta ajustar tu búsqueda o filtros'
              : 'Intenta cambiar los filtros o buscar algo específico'}
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedType('all');
              setContentFilter('safe');
              setSortBy('Most Downloaded');
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Results Summary */}
      {!loading && models.length > 0 && (
        <div className="text-center text-sm text-gray-500">
          Mostrando {models.length} modelo{models.length !== 1 ? 's' : ''}
          {debouncedSearchTerm && ` para "${debouncedSearchTerm}"`}
          {hasMore && ' (carga más al hacer scroll)'}
          {!user && (
            <span className="block mt-1 text-blue-600">
              Sign in to download models and track your installations
            </span>
          )}
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
    </ErrorBoundary>
  );
}
