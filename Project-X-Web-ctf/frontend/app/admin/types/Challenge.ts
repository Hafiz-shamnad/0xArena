export interface Challenge {
  id: number;
  name: string;
  category: string;
  difficulty: string;
  points: number;
  released: boolean;
  description: string;
  filePath?: string | null;
  imageName?: string | null;
  createdAt?: string;
}
