export interface ParsedVideo {
  kind: 'youtube' | 'vimeo' | 'direct' | 'none';
  src: string;
}

export function parseVideoEmbed(raw?: string): ParsedVideo {
  const url = (raw ?? '').trim();
  if (!url) return { kind: 'none', src: '' };

  if (url.startsWith('data:video/') || url.startsWith('blob:')) {
    return { kind: 'direct', src: url };
  }

  // YouTube formats: watch?v=, youtu.be/, embed/, shorts/
  const ytMatch =
    url.match(/(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/) ?? null;
  if (ytMatch && ytMatch[1]) {
    return {
      kind: 'youtube',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  // Vimeo formats: vimeo.com/123456, player.vimeo.com/video/123456
  const vimeoMatch = url.match(/(?:player\.vimeo\.com\/video\/|vimeo\.com\/)(\d{5,})/) ?? null;
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      kind: 'vimeo',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  return { kind: 'direct', src: url };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
