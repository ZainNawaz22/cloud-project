import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Upload, X } from 'lucide-react';
import type { PhotoUploadPayload } from '../types';

const CATEGORIES = ['Landscape', 'Architecture', 'Nature', 'Portrait', 'Street', 'Minimal'];

interface UploadModalProps {
  onClose: () => void;
  onUpload: (payload: PhotoUploadPayload, onProgress: (pct: number) => void) => Promise<void>;
}

export function UploadModal({ onClose, onUpload }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setError(null);
    setFile(selected);
    if (!title) {
      setTitle(selected.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    }
    const url = URL.createObjectURL(selected);
    setPreviewUrl(url);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError('Select an image file first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onUpload(
        { file, title: title.trim(), description: description.trim(), category },
        setProgress
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Upload photo">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ImagePlus size={20} /> Upload to Amazon S3
          </h3>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          Upload pipeline: REST <code>POST /photos/analyze</code> validation &rarr; Amazon S3
          <code>photos/*</code> upload &rarr; AppSync GraphQL <code>Photo.create</code>.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="field">
            <label htmlFor="upload-file">Image file (JPEG, PNG, WebP, GIF · max 10 MB)</label>
            <input
              id="upload-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              required
            />
          </div>

          {previewUrl && (
            <div style={{ marginBottom: 14 }}>
              <img
                src={previewUrl}
                alt="Selected upload preview"
                style={{
                  width: '100%',
                  maxHeight: 200,
                  objectFit: 'cover',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="upload-title">Title</label>
            <input
              id="upload-title"
              type="text"
              required
              maxLength={80}
              placeholder="Sunset over Ravi Bridge"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="upload-category">Category</label>
            <select
              id="upload-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="upload-desc">Description</label>
            <textarea
              id="upload-desc"
              rows={3}
              maxLength={300}
              placeholder="Short caption or location notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {submitting && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Uploading to S3... {progress}%
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Upload size={16} /> {submitting ? 'Uploading...' : 'Validate & Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
