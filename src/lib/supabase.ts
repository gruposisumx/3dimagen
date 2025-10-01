import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

// Only show warning if both are still placeholder values
if (supabaseUrl.includes('placeholder') || supabaseAnonKey.includes('placeholder')) {
  console.warn('⚠️ Using placeholder Supabase configuration. Please update your .env file with real Supabase credentials for full functionality.');
  console.warn('📝 To set up Supabase:');
  console.warn('   1. Go to https://supabase.com and create a new project');
  console.warn('   2. Copy your project URL and anon key from Settings > API');
  console.warn('   3. Update VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file');
  console.warn('   4. Run the database migration from supabase/migrations/');
  console.warn('   5. Restart your development server after updating the .env file');
  console.warn('');
  console.warn('🚫 Authentication and database features will not work until you provide real Supabase credentials.');
}

// Create Supabase client with proper configuration and error handling
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'implicit',
    storage: {
      getItem: (key: string) => {
        try {
          return localStorage.getItem(key);
        } catch {
          return null;
        }
      },
      setItem: (key: string, value: string) => {
        try {
          localStorage.setItem(key, value);
        } catch {
          // Silently fail if localStorage is not available
        }
      },
      removeItem: (key: string) => {
        try {
          localStorage.removeItem(key);
        } catch {
          // Silently fail if localStorage is not available
        }
      },
    },
  },
  global: {
    headers: {
      'X-Client-Info': 'ai-media-generator',
    },
  },
  db: {
    schema: 'public',
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Enhanced connection test with better error handling and caching
let connectionTestCache: { result: boolean; timestamp: number; error?: string } | null = null;
const CACHE_DURATION = 30000; // 30 seconds cache

export const testSupabaseConnection = async (): Promise<boolean> => {
  try {
    // Use cached result if available and recent
    if (connectionTestCache && Date.now() - connectionTestCache.timestamp < CACHE_DURATION) {
      return connectionTestCache.result;
    }

    // Check if we have valid credentials
    if (supabaseUrl.includes('placeholder') || supabaseAnonKey.includes('placeholder')) {
      console.warn('⚠️ Supabase not configured - using placeholder credentials');
      connectionTestCache = { result: false, timestamp: Date.now(), error: 'Placeholder credentials' };
      return false;
    }

    // Test basic connection with timeout and better error handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      // First, try a simple health check
      const { data, error } = await supabase
        .from('profiles')
        .select('count')
        .limit(1)
        .maybeSingle();

      clearTimeout(timeoutId);

      if (error) {
        console.error('❌ Supabase connection error:', error.message);
        
        // Handle specific error cases
        if (error.message.includes('relation "profiles" does not exist') || 
            error.message.includes('relation "auth.config" does not exist')) {
          const errorMsg = 'Las tablas de la base de datos no existen. Necesitas ejecutar la migración de Supabase.';
          console.error('🔧 SOLUCIÓN REQUERIDA:');
          console.error('   1. Ve a: https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql');
          console.error('   2. Copia y pega el contenido completo de: supabase/migrations/20250709123113_polished_glade.sql');
          console.error('   3. Haz clic en "Run" para ejecutar la migración');
          console.error('   4. Reinicia la aplicación después de ejecutar la migración');
          connectionTestCache = { result: false, timestamp: Date.now(), error: errorMsg };
          return false;
        } else if (error.message.includes('Invalid API key') || error.message.includes('JWT')) {
          console.error('❌ Invalid Supabase API key. Please check your VITE_SUPABASE_ANON_KEY');
          connectionTestCache = { result: false, timestamp: Date.now(), error: 'API key inválida' };
          return false;
        } else if (error.message.includes('Project not found')) {
          console.error('❌ Supabase project not found. Please check your VITE_SUPABASE_URL');
          connectionTestCache = { result: false, timestamp: Date.now(), error: 'Proyecto no encontrado' };
          return false;
        } else {
          console.error('❌ Supabase connection error:', error.message);
          connectionTestCache = { result: false, timestamp: Date.now(), error: error.message };
          return false;
        }
      }

      console.log('✅ Supabase connection successful');
      connectionTestCache = { result: true, timestamp: Date.now() };
      return true;
    } catch (abortError: any) {
      clearTimeout(timeoutId);
      if (abortError.name === 'AbortError') {
        console.error('❌ Supabase connection timeout');
        connectionTestCache = { result: false, timestamp: Date.now(), error: 'Timeout de conexión' };
      } else {
        throw abortError;
      }
      return false;
    }
  } catch (error: any) {
    console.error('❌ Supabase connection test failed:', error.message);
    
    let errorMessage = 'Error de conexión a la base de datos';
    
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      errorMessage = 'No se puede conectar a Supabase. Verifica tu configuración y conexión a internet.';
      console.error('🔧 POSIBLES SOLUCIONES:');
      console.error('   1. Verifica que ejecutaste la migración de base de datos');
      console.error('   2. Verifica tu conexión a internet');
      console.error('   3. Verifica que las credenciales de Supabase sean correctas');
      console.error('   4. Ve a: https://supabase.com/dashboard/project/isiefmvprvfhzmijvmlu/sql');
      console.error('   5. Ejecuta el archivo: supabase/migrations/20250930035216_still_credit.sql');
    }
    
    connectionTestCache = { result: false, timestamp: Date.now(), error: errorMessage };
    return false;
  }
};

// Get cached connection error for display
export const getConnectionError = (): string | null => {
  return connectionTestCache?.error || null;
};

// Database types with proper typing
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          credits: number;
          subscription_status: 'free' | 'pro' | 'premium';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          credits?: number;
          subscription_status?: 'free' | 'pro' | 'premium';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          credits?: number;
          subscription_status?: 'free' | 'pro' | 'premium';
          created_at?: string;
          updated_at?: string;
        };
      };
      generations: {
        Row: {
          id: string;
          user_id: string;
          type: 'image' | 'video';
          prompt: string;
          negative_prompt: string | null;
          parameters: any;
          result_url: string | null;
          status: 'pending' | 'processing' | 'completed' | 'failed';
          error_message: string | null;
          credits_used: number;
          ai_service: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'image' | 'video';
          prompt: string;
          negative_prompt?: string | null;
          parameters: any;
          result_url?: string | null;
          status?: 'pending' | 'processing' | 'completed' | 'failed';
          error_message?: string | null;
          credits_used: number;
          ai_service: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'image' | 'video';
          prompt?: string;
          negative_prompt?: string | null;
          parameters?: any;
          result_url?: string | null;
          status?: 'pending' | 'processing' | 'completed' | 'failed';
          error_message?: string | null;
          credits_used?: number;
          ai_service?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          stripe_payment_intent_id: string;
          amount: number;
          currency: string;
          credits_purchased: number;
          status: 'pending' | 'succeeded' | 'failed';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          stripe_payment_intent_id: string;
          amount: number;
          currency: string;
          credits_purchased: number;
          status?: 'pending' | 'succeeded' | 'failed';
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          stripe_payment_intent_id?: string;
          amount?: number;
          currency?: string;
          credits_purchased?: number;
          status?: 'pending' | 'succeeded' | 'failed';
          created_at?: string;
        };
      };
    };
    Functions: {
      deduct_credits: {
        Args: {
          user_id: string;
          credits_to_deduct: number;
        };
        Returns: void;
      };
      add_credits: {
        Args: {
          user_id: string;
          credits_to_add: number;
        };
        Returns: void;
      };
    };
  };
}

// Helper functions for common operations
export const authHelpers = {
  // Check if user is authenticated
  isAuthenticated: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      return !!user;
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  },

  // Get current user
  getCurrentUser: () => {
    return supabase.auth.getUser();
  },

  // Get current session
  getCurrentSession: () => {
    return supabase.auth.getSession();
  },

  // Sign out
  signOut: () => {
    return supabase.auth.signOut();
  },
};

// Database helpers with proper error handling and retry logic
export const dbHelpers = {
  // Get user profile with retry logic
  getProfile: async (userId: string, retries = 1) => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (error) {
          if (attempt === retries) {
            errorHandler.handleDatabaseError(error, 'fetch_profile_retries_exhausted');
            return { data: null, error };
          }
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
          continue;
        }

        return { data, error: null };
      } catch (error) {
        if (attempt === retries) {
          errorHandler.handleDatabaseError(error, 'fetch_profile_exception_retries');
          return { data: null, error };
        }
        await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
    return { data: null, error: new Error('Max retries exceeded') };
  },

  // Update user profile
  updateProfile: async (userId: string, updates: Database['public']['Tables']['profiles']['Update']) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        errorHandler.handleDatabaseError(error, 'update_profile');
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      errorHandler.handleDatabaseError(error, 'update_profile_exception');
      return { data: null, error };
    }
  },

  // Get user generations
  getUserGenerations: async (userId: string, limit = 20, offset = 0) => {
    try {
      const { data, error } = await supabase
        .from('generations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        errorHandler.handleDatabaseError(error, 'fetch_generations');
        return { data: [], error };
      }

      return { data: data || [], error: null };
    } catch (error) {
      errorHandler.handleDatabaseError(error, 'fetch_generations_exception');
      return { data: [], error };
    }
  },

  // Create generation
  createGeneration: async (generation: Database['public']['Tables']['generations']['Insert']) => {
    try {
      const { data, error } = await supabase
        .from('generations')
        .insert(generation)
        .select()
        .single();

      if (error) {
        errorHandler.handleDatabaseError(error, 'create_generation');
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      errorHandler.handleDatabaseError(error, 'create_generation_exception');
      return { data: null, error };
    }
  },

  // Update generation
  updateGeneration: async (generationId: string, updates: Database['public']['Tables']['generations']['Update']) => {
    try {
      const { data, error } = await supabase
        .from('generations')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', generationId)
        .select()
        .single();

      if (error) {
        errorHandler.handleDatabaseError(error, 'update_generation');
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      errorHandler.handleDatabaseError(error, 'update_generation_exception');
      return { data: null, error };
    }
  },
};

// Initialize connection test on module load with debouncing
let initPromise: Promise<void> | null = null;

const initializeSupabase = async () => {
  if (initPromise) return initPromise;
  
  initPromise = (async () => {
    try {
      const isConnected = await testSupabaseConnection();
      if (isConnected) {
        console.log('🚀 Supabase initialized successfully');
      } else {
        const error = getConnectionError();
        console.warn('⚠️ Supabase initialization failed:', error || 'Unknown error');
        console.warn('📋 Para solucionar este problema:');
        console.warn('   1. Ve a: https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql');
        console.warn('   2. Ejecuta la migración: supabase/migrations/20250709123113_polished_glade.sql');
        console.warn('   3. Reinicia la aplicación');
      }
    } catch (error) {
      console.warn('⚠️ Supabase initialization error:', error);
    }
  })();
  
  return initPromise;
};

// Initialize on module load with delay to prevent blocking
setTimeout(() => {
  initializeSupabase();
}, 100);