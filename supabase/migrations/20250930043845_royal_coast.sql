/*
  # Complete AI Media Generator Database Schema - Enhanced Version

  1. New Tables
    - profiles (user profiles with credits and subscription info)
    - generations (image/video generation history)
    - payments (payment transactions and credit purchases)

  2. Security
    - Row Level Security enabled on all tables
    - User-specific access policies
    - Secure credit management functions

  3. Performance
    - Optimized indexes for queries
    - Efficient RLS policies
    - Automatic profile creation on signup

  4. Functions
    - handle_new_user() - Creates profile automatically on signup with error handling
    - deduct_credits() - Safely deducts credits from user with validation
    - add_credits() - Adds credits to user account with validation
    - get_user_credits() - Returns current credit balance safely
*/

-- Create custom types
DO $$ BEGIN
  CREATE TYPE subscription_status AS ENUM ('free', 'pro', 'premium');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE generation_type AS ENUM ('image', 'video');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE generation_status AS ENUM ('pending', 'processing', 'completed', 'failed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'succeeded', 'failed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text DEFAULT '',
  avatar_url text,
  credits integer DEFAULT 50 NOT NULL CHECK (credits >= 0),
  subscription_status subscription_status DEFAULT 'free' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create generations table
CREATE TABLE IF NOT EXISTS generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type generation_type NOT NULL,
  prompt text NOT NULL,
  negative_prompt text,
  parameters jsonb NOT NULL DEFAULT '{}',
  result_url text,
  status generation_status DEFAULT 'pending' NOT NULL,
  error_message text,
  credits_used integer NOT NULL DEFAULT 1 CHECK (credits_used > 0),
  ai_service text NOT NULL DEFAULT 'STABILITY_AI',
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  stripe_payment_intent_id text UNIQUE NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  currency text DEFAULT 'usd' NOT NULL,
  credits_purchased integer NOT NULL CHECK (credits_purchased > 0),
  status payment_status DEFAULT 'pending' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can read own generations" ON generations;
DROP POLICY IF EXISTS "Users can create own generations" ON generations;
DROP POLICY IF EXISTS "Users can update own generations" ON generations;
DROP POLICY IF EXISTS "Users can read own payments" ON payments;

-- Create RLS policies for profiles
CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- Create RLS policies for generations
CREATE POLICY "Users can read own generations"
  ON generations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own generations"
  ON generations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own generations"
  ON generations
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create RLS policies for payments
CREATE POLICY "Users can read own payments"
  ON payments
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_generations_user_id ON generations(user_id);
CREATE INDEX IF NOT EXISTS idx_generations_created_at ON generations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_generations_status ON generations(status);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_stripe_id ON payments(stripe_payment_intent_id);

-- Create function to handle updated_at timestamp
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

DROP TRIGGER IF EXISTS generations_updated_at ON generations;
CREATE TRIGGER generations_updated_at
  BEFORE UPDATE ON generations
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Enhanced function to handle profile creation on user signup with better error handling
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  BEGIN
    INSERT INTO profiles (id, email, full_name, credits)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      50
    );
    RETURN NEW;
  EXCEPTION
    WHEN unique_violation THEN
      -- Profile already exists, update it instead
      UPDATE profiles 
      SET 
        email = NEW.email,
        full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name),
        updated_at = now()
      WHERE id = NEW.id;
      RETURN NEW;
    WHEN OTHERS THEN
      -- Log error but don't fail the signup
      RAISE WARNING 'Failed to create/update profile for user %: % (SQLSTATE: %)', NEW.id, SQLERRM, SQLSTATE;
      RETURN NEW;
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Enhanced function to deduct credits safely with better validation
CREATE OR REPLACE FUNCTION deduct_credits(user_id uuid, credits_to_deduct integer)
RETURNS void AS $$
DECLARE
  current_credits integer;
BEGIN
  -- Validate input parameters
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'User ID cannot be null';
  END IF;
  
  IF credits_to_deduct IS NULL OR credits_to_deduct <= 0 THEN
    RAISE EXCEPTION 'Credits to deduct must be a positive number';
  END IF;
  
  -- Get current credits with row lock to prevent race conditions
  SELECT credits INTO current_credits
  FROM profiles
  WHERE id = user_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found for ID: %', user_id;
  END IF;
  
  IF current_credits < credits_to_deduct THEN
    RAISE EXCEPTION 'Insufficient credits. Available: %, Required: %', current_credits, credits_to_deduct;
  END IF;
  
  -- Deduct credits
  UPDATE profiles
  SET credits = credits - credits_to_deduct,
      updated_at = now()
  WHERE id = user_id;
  
  -- Verify the update was successful
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to update credits for user: %', user_id;
  END IF;
  
  RAISE NOTICE 'Successfully deducted % credits from user %. New balance: %', credits_to_deduct, user_id, (current_credits - credits_to_deduct);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enhanced function to add credits with validation
CREATE OR REPLACE FUNCTION add_credits(user_id uuid, credits_to_add integer)
RETURNS void AS $$
DECLARE
  new_balance integer;
BEGIN
  -- Validate input parameters
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'User ID cannot be null';
  END IF;
  
  IF credits_to_add IS NULL OR credits_to_add <= 0 THEN
    RAISE EXCEPTION 'Credits to add must be a positive number';
  END IF;
  
  -- Add credits and get new balance
  UPDATE profiles
  SET credits = credits + credits_to_add,
      updated_at = now()
  WHERE id = user_id
  RETURNING credits INTO new_balance;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found for ID: %', user_id;
  END IF;
  
  RAISE NOTICE 'Successfully added % credits to user %. New balance: %', credits_to_add, user_id, new_balance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enhanced function to get user credits safely
CREATE OR REPLACE FUNCTION get_user_credits(user_id uuid)
RETURNS integer AS $$
DECLARE
  user_credits integer;
BEGIN
  -- Validate input parameter
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'User ID cannot be null';
  END IF;
  
  SELECT credits INTO user_credits
  FROM profiles
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE WARNING 'User profile not found for ID: %, returning 0 credits', user_id;
    RETURN 0;
  END IF;
  
  RETURN COALESCE(user_credits, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user generation stats
CREATE OR REPLACE FUNCTION get_user_stats(user_id uuid)
RETURNS TABLE(
  total_generations bigint,
  image_generations bigint,
  video_generations bigint,
  total_credits_used bigint,
  last_generation_date timestamptz
) AS $$
BEGIN
  -- Validate input parameter
  IF user_id IS NULL THEN
    RAISE EXCEPTION 'User ID cannot be null';
  END IF;
  
  RETURN QUERY
  SELECT 
    COUNT(*) as total_generations,
    COUNT(*) FILTER (WHERE type = 'image') as image_generations,
    COUNT(*) FILTER (WHERE type = 'video') as video_generations,
    COALESCE(SUM(credits_used), 0) as total_credits_used,
    MAX(created_at) as last_generation_date
  FROM generations
  WHERE generations.user_id = get_user_stats.user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert some test data for development (optional)
-- This will only work if there are existing users in auth.users
DO $$
BEGIN
  -- Only insert if profiles table is empty
  IF NOT EXISTS (SELECT 1 FROM profiles LIMIT 1) THEN
    RAISE NOTICE 'Profiles table is empty - profiles will be created automatically when users sign up';
  ELSE
    RAISE NOTICE 'Profiles table already contains data';
  END IF;
END $$;