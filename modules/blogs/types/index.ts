export interface BlogPost {
  id: string;      // Unique slug for routing
  title: string;
  date: string;
  tags: string[];    // Array of strings for the bottom chips
  excerpt: string; // Preview text
  content: string; // Full body content (Raw Markdown string)
  image?: string; // Local or uploaded image path
  pdfUrl?: string; // Optional uploaded source PDF path
  contributors?: string[]; // Array of contributor names
}
