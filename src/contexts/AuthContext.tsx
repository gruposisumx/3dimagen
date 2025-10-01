import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase, Database, testSupabaseConnection, dbHelpers, getConnectionError } from '../lib/supabase';
import { errorHandler, withErrorHandling } from '../services/errorService';

type Profile = Database['public']['Tables']['profiles']['Row'];

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  connectionError: string | null;
  signUp: (email: string, password: string, fullName: string) => Promise<{ data?: any; error?: AuthError | null }>;
  signIn: (email: string, password: string) => Promise<{ data?: any; error?: AuthError | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error?: any }>;
  refreshProfile: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: AuthError | null }>;
  updatePassword: (password: string) => Promise<{ error?: AuthError | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  
  const initializingRef = useRef(false);
  const mountedRef = useRef(true);
  const profileFetchedRef = useRef(false);
  const connectionTestedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    mountedRef.current = true;

    initializingRef.current = false;
    profileFetchedRef.current = false;
    connectionTestedRef.current = false;

    const initializeAuth = async () => {
      if (initializingRef.current) {
        return;
      }

      initializingRef.current = true;

      try {
        console.log('🔄 Initializing authentication...');

        if (!connectionTestedRef.current) {
          connectionTestedRef.current = true;
          const { data: isConnected, error: connectionTestError } = await withErrorHandling(
            () => testSupabaseConnection(),
            'supabase_connection_test'
          );

          if (!isConnected || connectionTestError) {
            const error = getConnectionError() || connectionTestError?.message || 'No se puede conectar a la base de datos. Necesitas ejecutar la migración de Supabase.';
            if (mounted) {
              setConnectionError(error);
              setLoading(false);
            }
            return;
          }

          if (mounted) {
            setConnectionError(null);
          }
          console.log('✅ Supabase connection verified');
        }

        const { data: sessionResult, error: sessionError } = await withErrorHandling(
          () => supabase.auth.getSession(),
          'auth_get_session'
        );

        if (sessionError || !sessionResult) {
          const appError = errorHandler.handleAuthError(sessionError || new Error('Failed to get session'), 'get_session');
          if (mounted) {
            console.warn('⚠️ No existing session found');
            setLoading(false);
          }
          return;
        }

        const session = sessionResult.data.session;
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);

          if (session?.user && !profileFetchedRef.current) {
            console.log('👤 User session found, fetching profile...');
            await fetchProfile(session.user.id);
          } else {
            console.log('👤 No user session found');
            if (mounted) {
              setLoading(false);
            }
          }
        }
      } catch (error: any) {
        const appError = errorHandler.handleAuthError(error, 'auth_initialization');
        console.warn('⚠️ Auth initialization warning:', appError.message);

        if (mounted) {
          setLoading(false);
        }
      } finally {
        initializingRef.current = false;
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('🔄 Auth state changed:', event, session?.user?.email || 'no user');

      if (!mounted) return;

      (async () => {
        if (event === 'SIGNED_IN') {
          console.log('✅ User signed in successfully');
          setSession(session);
          setUser(session?.user ?? null);

          if (session?.user) {
            profileFetchedRef.current = false;
            await fetchProfile(session.user.id);
          }
        } else if (event === 'SIGNED_OUT') {
          console.log('👋 User signed out');
          setSession(null);
          setUser(null);
          setProfile(null);
          profileFetchedRef.current = false;
          if (mountedRef.current) {
            setLoading(false);
          }
        } else if (event === 'TOKEN_REFRESHED') {
          console.log('🔄 Token refreshed');
          setSession(session);
          setUser(session?.user ?? null);
        } else if (event === 'USER_UPDATED') {
          console.log('👤 User updated');
          setSession(session);
          setUser(session?.user ?? null);

          if (session?.user) {
            profileFetchedRef.current = false;
            await fetchProfile(session.user.id);
          }
        } else {
          setSession(session);
          setUser(session?.user ?? null);

          if (session?.user) {
            if (!profileFetchedRef.current) {
              await fetchProfile(session.user.id);
            }
          } else {
            setProfile(null);
            profileFetchedRef.current = false;
            if (mountedRef.current) {
              setLoading(false);
            }
          }
        }
      })();
    });

    return () => {
      mounted = false;
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      if (profileFetchedRef.current) {
        return;
      }
      
      if (connectionError || !mountedRef.current) {
        console.warn('⚠️ Skipping profile fetch due to connection error or unmounted component');
        if (mountedRef.current) {
          setLoading(false);
        }
        return;
      }
      
      console.log('📊 Fetching profile for user:', userId);
      
      const { data, error } = await withErrorHandling(
        () => dbHelpers.getProfile(userId),
        'fetch_user_profile'
      );

      if (error.error) {
        const appError = errorHandler.handleDatabaseError(error.error, 'fetch_profile');
        
        if (error.error.code === 'PGRST116' || error.error.message?.includes('No rows found')) {
          console.log('📝 Profile not found, attempting to create...');
          try {
            await createProfile(userId);
          } catch (createError) {
            errorHandler.handleDatabaseError(createError, 'create_profile');
            if (mountedRef.current) {
              setConnectionError(appError.message);
            }
          }
          return;
        } else {
          if (mountedRef.current) {
            setConnectionError(appError.message);
          }
        }
      } else if (data.data && mountedRef.current) {
        console.log('✅ Profile fetched successfully');
        setProfile(data.data);
        profileFetchedRef.current = true;
      }
    } catch (error: any) {
      const appError = errorHandler.handleDatabaseError(error, 'fetch_profile_exception');
      if (mountedRef.current) {
        setConnectionError(appError.message);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const createProfile = async (userId: string) => {
    try {
      if (connectionError || !mountedRef.current) {
        console.warn('⚠️ Skipping profile creation due to connection error or unmounted component');
        if (mountedRef.current) {
          setLoading(false);
        }
        return;
      }
      
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      
      if (!user) {
        throw new Error('No user found for profile creation');
      }

      const profileData: Database['public']['Tables']['profiles']['Insert'] = {
        id: userId,
        email: user.email || `unknown-${userId}@example.com`,
        full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
        credits: 50,
        subscription_status: 'free',
      };

      console.log('📝 Creating profile with data:', { ...profileData, email: '***' });

      const { data, error } = await supabase
        .from('profiles')
        .upsert(profileData, { 
          onConflict: 'id',
          ignoreDuplicates: true
        })
        .select()
        .single();

      if (error && error.code !== '23505') {
        console.error('❌ Error creating profile:', error);
        if (mountedRef.current) {
          setConnectionError(`Error al crear perfil: ${error.message}`);
        }
        return;
      }

      const { data: existingProfile, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (fetchError) {
        console.error('❌ Error fetching existing profile:', fetchError);
        if (mountedRef.current) {
          setConnectionError(`Error al obtener perfil existente: ${fetchError.message}`);
        }
      } else if (mountedRef.current) {
        console.log('✅ Profile fetched successfully');
        setProfile(existingProfile);
        profileFetchedRef.current = true;
      }
    } catch (error: any) {
      console.error('❌ Exception in createProfile:', error);
      if (mountedRef.current) {
        setConnectionError(`Error al crear perfil: ${error.message}`);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      if (connectionError) {
        return { 
          error: { 
            message: connectionError,
            name: 'ConnectionError',
            status: 500
          } as AuthError 
        };
      }
      
      setLoading(true);
      console.log('📝 Attempting to sign up user:', email);
      
      const { data: signUpResult, error: signUpError } = await withErrorHandling(
        () => supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        }),
        'auth_signup'
      );

      if (signUpError) {
        const appError = errorHandler.handleAuthError(signUpError, 'signup');
        return { error: { ...signUpError, message: appError.message } as AuthError };
      }

      console.log('✅ Sign up successful');
      return { data: signUpResult?.data, error: null };
    } catch (error: any) {
      const appError = errorHandler.handleAuthError(error, 'signup_exception');
      return { error: { ...error, message: appError.message } as AuthError };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      if (connectionError) {
        return { 
          error: { 
            message: connectionError,
            name: 'ConnectionError',
            status: 500
          } as AuthError 
        };
      }
      
      setLoading(true);
      console.log('🔐 Attempting to sign in user:', email);
      
      const { data: signInResult, error: signInError } = await withErrorHandling(
        () => supabase.auth.signInWithPassword({ email, password }),
        'auth_signin'
      );

      if (signInError) {
        const appError = errorHandler.handleAuthError(signInError, 'signin');
        return { error: { ...signInError, message: appError.message } as AuthError };
      }

      console.log('✅ Sign in successful');
      return { data: signInResult?.data, error: null };
    } catch (error: any) {
      const appError = errorHandler.handleAuthError(error, 'signin_exception');
      return { error: { ...error, message: appError.message } as AuthError };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      if (connectionError) {
        console.warn('⚠️ Sign out attempted with connection error, clearing local state');
        setUser(null);
        setProfile(null);
        setSession(null);
        profileFetchedRef.current = false;
        setLoading(false);
        return;
      }
      
      setLoading(true);
      console.log('👋 Signing out user');
      
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('❌ Sign out error:', error);
      } else {
        console.log('✅ Sign out successful');
        setUser(null);
        setProfile(null);
        setSession(null);
        profileFetchedRef.current = false;
      }
    } catch (error: any) {
      console.error('❌ Sign out exception:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error('No user logged in') };
    
    if (connectionError) {
      return { error: new Error(connectionError) };
    }

    try {
      console.log('📝 Updating profile for user:', user.id);
      
      const { data, error } = await withErrorHandling(
        () => dbHelpers.updateProfile(user.id, updates),
        'update_user_profile'
      );

      if (error.error) {
        const appError = errorHandler.handleDatabaseError(error.error, 'update_profile');
        return { error: new Error(appError.message) };
      }

      if (data.data && mountedRef.current) {
        setProfile(data.data);
      }
      
      console.log('✅ Profile updated successfully');
      return { error: null };
    } catch (error: any) {
      const appError = errorHandler.handleDatabaseError(error, 'update_profile_exception');
      return { error: new Error(appError.message) };
    }
  };

  const refreshProfile = async () => {
    if (user && !connectionError && mountedRef.current) {
      console.log('🔄 Refreshing profile...');
      profileFetchedRef.current = false;
      await fetchProfile(user.id);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      if (connectionError) {
        return { 
          error: { 
            message: 'Base de datos no disponible. Verifica tu configuración de Supabase.',
            name: 'ConnectionError',
            status: 500
          } as AuthError 
        };
      }
      
      console.log('🔐 Sending password reset email to:', email);
      
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        console.error('❌ Reset password error:', error);
        return { error };
      }

      console.log('✅ Password reset email sent');
      return { error: null };
    } catch (error: any) {
      console.error('❌ Reset password exception:', error);
      return { error: error as AuthError };
    }
  };

  const updatePassword = async (password: string) => {
    try {
      if (connectionError) {
        return { 
          error: { 
            message: 'Base de datos no disponible. Verifica tu configuración de Supabase.',
            name: 'ConnectionError',
            status: 500
          } as AuthError 
        };
      }
      
      console.log('🔐 Updating user password');
      
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        console.error('❌ Update password error:', error);
        return { error };
      }

      console.log('✅ Password updated successfully');
      return { error: null };
    } catch (error: any) {
      console.error('❌ Update password exception:', error);
      return { error: error as AuthError };
    }
  };

  const value = {
    user,
    profile,
    session,
    loading,
    connectionError,
    signUp,
    signIn,
    signOut,
    updateProfile,
    refreshProfile,
    resetPassword,
    updatePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}