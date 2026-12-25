import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Play, Trash2, Upload, Video } from 'lucide-react';
import { formatFileSize, parseVideoEmbed, readFileAsDataUrl } from '../utils/mediaUtils';

export function VideoPlayerEmbed({
  url,
  title,
  className = '',
  emptyMessage = 'No video attached yet. Paste a YouTube, Vimeo, or MP4 link or upload a video file.',
  onVideoPlay,
}: {
  url?: string;
  title?: string;
  className?: string;
  emptyMessage?: string;
  onVideoPlay?: () => void;
}) {
  const parsed = parseVideoEmbed(url);
  if (parsed.kind === 'none') {
    return (
      <div
        className={`rounded-2xl bg-[#132238] border border-white/10 text-white/75 flex flex-col items-center justify-center gap-2.5 aspect-video p-6 text-center ${className}`}
      >
        <Play className="w-8 h-8 text-[#FFD400]" />
        <p className="text-xs font-medium max-w-sm leading-relaxed">{emptyMessage}</p>
      </div>
    );
  }

  if (parsed.kind === 'youtube' || parsed.kind === 'vimeo') {
    return (
      <div className={`rounded-2xl overflow-hidden bg-black aspect-video ${className}`}>
        <iframe
          src={parsed.src}
          title={title || 'Video player'}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className={`rounded-2xl overflow-hidden bg-black aspect-video ${className}`}>
      <video
        src={parsed.src}
        controls
        playsInline
        onPlay={onVideoPlay}
        className="w-full h-full object-contain bg-black"
      >
        Your browser does not support HTML video playback.
      </video>
    </div>
  );
}

export function MediaBanner({
  src,
  alt,
  fallbackClass = 'from-[#132238] to-[#00A651]',
  className = 'h-40',
  children,
}: {
  src?: string;
  alt: string;
  fallbackClass?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  if (src && src.trim()) {
    return (
      <div className={`relative overflow-hidden bg-[#132238] ${className}`}>
        <img src={src} alt={alt} className="w-full h-full object-cover" />
        {children && <div className="absolute inset-0 bg-gradient-to-t from-[#132238]/85 via-[#132238]/25 to-transparent p-4 flex flex-col justify-between">{children}</div>}
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${fallbackClass} ${className} p-5 flex flex-col justify-between text-white`}>
      {children}
    </div>
  );
}

export function ImageUploadField({
  label,
  value,
  fileName,
  onChange,
}: {
  label: string;
  value: string;
  fileName?: string;
  onChange: (url: string, fileName?: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      onChange(dataUrl, `${file.name} (${formatFileSize(file.size)})`);
    } catch {
      setError('Could not read the selected image.');
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold text-[#132238]">{label}</label>
      <div className="grid sm:grid-cols-12 gap-3 items-start">
        <div className="sm:col-span-4 rounded-2xl overflow-hidden border border-[#132238]/12 bg-[#F7F9F5] aspect-video flex items-center justify-center">
          {value ? (
            <img src={value} alt="Banner preview" className="w-full h-full object-cover" />
          ) : (
            <div className="text-center text-[#132238]/40 p-3">
              <ImageIcon className="w-6 h-6 mx-auto mb-1" />
              <span className="text-[11px]">No image</span>
            </div>
          )}
        </div>
        <div className="sm:col-span-8 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#132238] hover:bg-[#1e3352] text-white text-xs font-semibold transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              {value ? 'Replace Image' : 'Upload Image'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('', '')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
          {fileName && (
            <p className="text-[11px] text-[#00A651] font-medium truncate">File: {fileName}</p>
          )}
          <div className="relative">
            <Link2 className="w-3.5 h-3.5 text-[#132238]/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={value.startsWith('data:') ? '' : value}
              onChange={(e) => onChange(e.target.value, '')}
              placeholder="Or paste image URL (https://...)"
              className="w-full rounded-xl border border-[#132238]/15 pl-9 pr-3 py-2 text-xs text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/35"
            />
          </div>
          {error && <p className="text-[11px] text-red-600 font-medium">{error}</p>}
        </div>
      </div>
    </div>
  );
}

export function VideoUploadField({
  label,
  value,
  fileName,
  onChange,
  compact = false,
}: {
  label: string;
  value: string;
  fileName?: string;
  onChange: (url: string, fileName?: string) => void;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, WebM, MOV).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Video exceeds 4 MB browser storage limit. Paste a YouTube, Vimeo, or hosted MP4 link instead.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      onChange(dataUrl, `${file.name} (${formatFileSize(file.size)})`);
    } catch {
      setError('Could not read the selected video.');
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold text-[#132238]">{label}</label>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#132238] hover:bg-[#1e3352] text-white text-xs font-semibold transition-colors"
          >
            <Video className="w-3.5 h-3.5" />
            {value ? 'Replace Video File' : 'Upload Video File'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('', '')}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          )}
          <span className="text-[11px] text-[#101613]/50">YouTube, Vimeo, MP4 link, or local video (up to 4 MB)</span>
        </div>
        {fileName && (
          <p className="text-[11px] text-[#00A651] font-medium truncate">File: {fileName}</p>
        )}
        <div className="relative">
          <Link2 className="w-3.5 h-3.5 text-[#132238]/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            value={value.startsWith('data:') ? '' : value}
            onChange={(e) => onChange(e.target.value, '')}
            placeholder="Paste YouTube, Vimeo, or direct MP4 URL"
            className="w-full rounded-xl border border-[#132238]/15 pl-9 pr-3 py-2 text-xs text-[#132238] focus:outline-none focus:ring-2 focus:ring-[#00A651]/35"
          />
        </div>
        {error && <p className="text-[11px] text-red-600 font-medium">{error}</p>}
        {value && !compact && (
          <VideoPlayerEmbed url={value} title={label} className="max-w-md" />
        )}
      </div>
    </div>
  );
}
