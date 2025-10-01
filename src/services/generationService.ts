import { supabase, Database, dbHelpers } from '../lib/supabase';
import { GenerationParams, VideoGenerationParams } from '../types';
import { CREDIT_COSTS } from '../lib/stripe';
import { errorHandler, withErrorHandling } from './errorService';

type Generation = Database['public']['Tables']['generations']['Row'];
type GenerationInsert = Database['public']['Tables']['generations']['Insert'];

class GenerationService {
  async createGeneration(
    userId: string,
    type: 'image' | 'video',
    params: GenerationParams | VideoGenerationParams,
    aiService: string
  ): Promise<{ generation: Generation | null; error: any }> {
    try {
      console.log('📝 Creating generation record:', { userId, type, aiService });
      
      // Calculate credits needed
      const creditsNeeded = this.calculateCredits(type, aiService);
      
      // Check if user has enough credits using RPC function
      const { data: creditsResult, error: creditsError } = await withErrorHandling(
        () => supabase.rpc('get_user_credits', { user_id: userId }),
        'get_user_credits'
      );

      if (creditsError.error) {
        const appError = errorHandler.handleDatabaseError(creditsError.error, 'fetch_credits');
        return { generation: null, error: new Error(appError.message) };
      }

      const currentCredits = creditsResult?.data || 0;
      
      if (currentCredits < creditsNeeded) {
        const error = new Error(`Insufficient credits. You have ${currentCredits} credits but need ${creditsNeeded}. Please purchase more credits to continue.`);
        errorHandler.logError(error, 'insufficient_credits');
        return { generation: null, error };
      }

      // Create generation record
      const generationData: GenerationInsert = {
        user_id: userId,
        type,
        prompt: params.prompt,
        negative_prompt: params.negativePrompt || null,
        parameters: params,
        credits_used: creditsNeeded,
        ai_service: aiService,
        status: 'pending',
      };

      const { data: generation, error } = await withErrorHandling(
        () => dbHelpers.createGeneration(generationData),
        'create_generation_record'
      );

      if (error.error) {
        const appError = errorHandler.handleDatabaseError(error.error, 'create_generation');
        return { generation: null, error: new Error(appError.message) };
      }

      // Deduct credits
      try {
        const { error: deductError } = await withErrorHandling(
          () => supabase.rpc('deduct_credits', {
            user_id: userId,
            credits_to_deduct: creditsNeeded,
          }),
          'deduct_credits'
        );
        
        if (deductError.error) {
          throw deductError.error;
        }
        
        console.log('✅ Credits deducted successfully:', creditsNeeded);
      } catch (creditError) {
        const appError = errorHandler.handleDatabaseError(creditError, 'deduct_credits');
        // If credit deduction fails, we should clean up the generation record
        if (generation.data) {
          await supabase
            .from('generations')
            .delete()
            .eq('id', generation.data.id);
        }
        return { generation: null, error: new Error(appError.message) };
      }

      console.log('✅ Generation created successfully:', generation.data?.id);
      return { generation: generation.data, error: null };
    } catch (error) {
      const appError = errorHandler.handleDatabaseError(error, 'create_generation_exception');
      return { generation: null, error: new Error(appError.message) };
    }
  }

  async updateGeneration(
    generationId: string,
    updates: {
      status?: 'pending' | 'processing' | 'completed' | 'failed';
      result_url?: string;
      error_message?: string;
    }
  ): Promise<{ error: any }> {
    try {
      console.log('📝 Updating generation:', generationId, updates);
      
      const { data, error } = await withErrorHandling(
        () => dbHelpers.updateGeneration(generationId, updates),
        'update_generation'
      );

      if (error.error) {
        const appError = errorHandler.handleDatabaseError(error.error, 'update_generation');
        return { error: new Error(appError.message) };
      }

      console.log('✅ Generation updated successfully');
      return { error: null };
    } catch (error) {
      const appError = errorHandler.handleDatabaseError(error, 'update_generation_exception');
      return { error: new Error(appError.message) };
    }
  }

  async getUserGenerations(
    userId: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ generations: Generation[]; error: any }> {
    try {
      console.log('📊 Fetching user generations:', { userId, limit, offset });
      
      const { data: generations, error } = await dbHelpers.getUserGenerations(userId, limit, offset);

      if (error) {
        console.error('❌ Error fetching generations:', error);
        return { generations: [], error };
      }

      console.log('✅ Generations fetched successfully:', generations.length);
      return { generations, error: null };
    } catch (error) {
      console.error('❌ Exception in getUserGenerations:', error);
      return { generations: [], error };
    }
  }

  async getGeneration(generationId: string): Promise<{ generation: Generation | null; error: any }> {
    try {
      console.log('📊 Fetching generation:', generationId);
      
      const { data: generation, error } = await supabase
        .from('generations')
        .select('*')
        .eq('id', generationId)
        .single();

      if (error) {
        console.error('❌ Error fetching generation:', error);
        return { generation: null, error };
      }

      console.log('✅ Generation fetched successfully');
      return { generation, error: null };
    } catch (error) {
      console.error('❌ Exception in getGeneration:', error);
      return { generation: null, error };
    }
  }

  async deleteGeneration(generationId: string, userId: string): Promise<{ error: any }> {
    try {
      console.log('🗑️ Deleting generation:', generationId);
      
      const { error } = await supabase
        .from('generations')
        .delete()
        .eq('id', generationId)
        .eq('user_id', userId);

      if (error) {
        console.error('❌ Error deleting generation:', error);
        return { error };
      }

      console.log('✅ Generation deleted successfully');
      return { error: null };
    } catch (error) {
      console.error('❌ Exception in deleteGeneration:', error);
      return { error };
    }
  }

  private calculateCredits(type: 'image' | 'video', aiService: string): number {
    if (type === 'image') {
      return CREDIT_COSTS.image[aiService as keyof typeof CREDIT_COSTS.image] || 1;
    } else if (type === 'video') {
      return CREDIT_COSTS.video[aiService as keyof typeof CREDIT_COSTS.video] || 20;
    }
    return 1;
  }

  async refundCredits(generationId: string): Promise<{ error: any }> {
    try {
      console.log('💰 Refunding credits for generation:', generationId);
      
      const { data: generation, error: fetchError } = await supabase
        .from('generations')
        .select('user_id, credits_used')
        .eq('id', generationId)
        .single();

      if (fetchError) {
        console.error('❌ Error fetching generation for refund:', fetchError);
        return { error: fetchError };
      }

      // Refund credits
      await supabase.rpc('add_credits', {
        user_id: generation.user_id,
        credits_to_add: generation.credits_used,
      });

      console.log('✅ Credits refunded successfully:', generation.credits_used);
      return { error: null };
    } catch (error) {
      console.error('❌ Exception in refundCredits:', error);
      return { error };
    }
  }

  async getUserStats(userId: string): Promise<{ 
    totalGenerations: number; 
    totalCreditsUsed: number; 
    imageGenerations: number; 
    videoGenerations: number; 
    error: any 
  }> {
    try {
      console.log('📊 Fetching user stats:', userId);
      
      const { data: stats, error } = await supabase
        .from('generations')
        .select('type, credits_used')
        .eq('user_id', userId);

      if (error) {
        console.error('❌ Error fetching user stats:', error);
        return { 
          totalGenerations: 0, 
          totalCreditsUsed: 0, 
          imageGenerations: 0, 
          videoGenerations: 0, 
          error 
        };
      }

      const totalGenerations = stats.length;
      const totalCreditsUsed = stats.reduce((sum, gen) => sum + gen.credits_used, 0);
      const imageGenerations = stats.filter(gen => gen.type === 'image').length;
      const videoGenerations = stats.filter(gen => gen.type === 'video').length;

      console.log('✅ User stats fetched successfully:', {
        totalGenerations,
        totalCreditsUsed,
        imageGenerations,
        videoGenerations
      });

      return {
        totalGenerations,
        totalCreditsUsed,
        imageGenerations,
        videoGenerations,
        error: null
      };
    } catch (error) {
      console.error('❌ Exception in getUserStats:', error);
      return { 
        totalGenerations: 0, 
        totalCreditsUsed: 0, 
        imageGenerations: 0, 
        videoGenerations: 0, 
        error 
      };
    }
  }
}

export const generationService = new GenerationService();