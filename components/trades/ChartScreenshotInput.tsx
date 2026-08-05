'use client';

import { useRef, useState } from 'react';
import { ImagePlus, X, Link2 } from 'lucide-react';
import { Input, Button, Banner } from '@/components/ui';

const MAX_DATA_URL_LENGTH = 45000; // stay safely under a Google Sheets cell's ~50k char limit
const MAX_DIMENSION = 900;

function resizeAndCompress(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      img.onerror = () => reject(new Error('That file doesn\'t look like a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Image processing is not supported in this browser.'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let quality = 0.75;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > MAX_DATA_URL_LENGTH && quality > 0.2) {
          quality -= 0.15;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > MAX_DATA_URL_LENGTH) {
          return reject(new Error('This image is too large even after compression. Try a smaller screenshot, or paste an image URL instead.'));
        }
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ChartScreenshotInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [mode, setMode] = useState<'upload' | 'url'>('url');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await resizeAndCompress(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process that image. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (value) {
    return (
      <div className="relative inline-block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="Trade chart screenshot" className="max-h-48 rounded-lg border border-ink-600 object-cover" />
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute -right-2 -top-2 rounded-full bg-ink-900 p-1 text-ink-300 hover:text-loss"
          aria-label="Remove screenshot"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex gap-2">
        <button type="button" onClick={() => setMode('upload')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${mode === 'upload' ? 'bg-ink-700 text-ink-100' : 'text-ink-400'}`}>
          <ImagePlus className="h-3.5 w-3.5" /> Upload
        </button>
        <button type="button" onClick={() => setMode('url')} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${mode === 'url' ? 'bg-ink-700 text-ink-100' : 'text-ink-400'}`}>
          <Link2 className="h-3.5 w-3.5" /> Paste URL
        </button>
      </div>

      {error && <div className="mb-2"><Banner tone="loss">{error}</Banner></div>}

      {mode === 'upload' ? (
        <div>
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()} loading={busy}>
            <ImagePlus className="h-4 w-4" /> Choose image
          </Button>
          <p className="mt-1.5 text-xs text-ink-500">Resized and compressed automatically before saving.</p>
        </div>
      ) : (
        <Input placeholder="https://…" onBlur={(e) => e.target.value && onChange(e.target.value)} />
      )}
    </div>
  );
}
