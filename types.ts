
export interface Person {
  id: string;
  name: string;
  description: string;
  imageData: string; // Base64
  createdAt: number;
}

export interface RecognitionResult {
  matchFound: boolean;
  personId?: string;
  confidence: number;
  notes?: string;
}

export type AppMode = 'home' | 'scanner' | 'database' | 'add';
