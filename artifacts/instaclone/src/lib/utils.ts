import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Helpers for object paths
export function getImageUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  
  // Reuse Vite env var for API base URL if present, or assume relative API paths
  const baseUrl = import.meta.env.VITE_API_URL || '';
  if (path.startsWith('/objects/')) {
    return `${baseUrl}/api/storage${path}`;
  }
  return path;
}
