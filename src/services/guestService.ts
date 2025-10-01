interface GuestLimits {
  maxGenerations: number;
  currentGenerations: number;
  lastReset: string;
}

class GuestService {
  private readonly STORAGE_KEY = 'guestGenerationLimits';
  private readonly MAX_GENERATIONS = 3;
  private readonly RESET_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours

  getGuestLimits(): GuestLimits {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const limits: GuestLimits = JSON.parse(stored);
        
        // Check if we need to reset the counter (24 hours passed)
        const lastReset = new Date(limits.lastReset);
        const now = new Date();
        const timeDiff = now.getTime() - lastReset.getTime();
        
        if (timeDiff >= this.RESET_INTERVAL) {
          // Reset the counter
          const resetLimits: GuestLimits = {
            maxGenerations: this.MAX_GENERATIONS,
            currentGenerations: 0,
            lastReset: now.toISOString()
          };
          this.saveGuestLimits(resetLimits);
          return resetLimits;
        }
        
        return limits;
      }
    } catch (error) {
      console.error('Error loading guest limits:', error);
    }
    
    // Return default limits
    const defaultLimits: GuestLimits = {
      maxGenerations: this.MAX_GENERATIONS,
      currentGenerations: 0,
      lastReset: new Date().toISOString()
    };
    this.saveGuestLimits(defaultLimits);
    return defaultLimits;
  }

  canGenerate(): boolean {
    const limits = this.getGuestLimits();
    return limits.currentGenerations < limits.maxGenerations;
  }

  getRemainingGenerations(): number {
    const limits = this.getGuestLimits();
    return Math.max(0, limits.maxGenerations - limits.currentGenerations);
  }

  useGeneration(): boolean {
    const limits = this.getGuestLimits();
    
    if (limits.currentGenerations >= limits.maxGenerations) {
      return false;
    }
    
    const newLimits: GuestLimits = {
      ...limits,
      currentGenerations: limits.currentGenerations + 1
    };
    
    this.saveGuestLimits(newLimits);
    return true;
  }

  getTimeUntilReset(): string {
    const limits = this.getGuestLimits();
    const lastReset = new Date(limits.lastReset);
    const nextReset = new Date(lastReset.getTime() + this.RESET_INTERVAL);
    const now = new Date();
    const timeLeft = nextReset.getTime() - now.getTime();
    
    if (timeLeft <= 0) {
      return 'Available now';
    }
    
    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  private saveGuestLimits(limits: GuestLimits): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(limits));
    } catch (error) {
      console.error('Error saving guest limits:', error);
    }
  }

  resetLimits(): void {
    const resetLimits: GuestLimits = {
      maxGenerations: this.MAX_GENERATIONS,
      currentGenerations: 0,
      lastReset: new Date().toISOString()
    };
    this.saveGuestLimits(resetLimits);
  }
}

export const guestService = new GuestService();