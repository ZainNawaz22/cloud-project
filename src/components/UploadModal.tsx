import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { ChevronDown, CircleAlert, ImagePlus, X } from 'lucide-react';
import { useDialog } from '../hooks/useDialog';
import { formatBytes } from '../utils/format';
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
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const requestClose = () => {
    if (!submitting) onClose();
  };

  useDialog(requestClose, closeRef);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function selectFile(selected: File) {
    setError(null);
    setFile(selected);
    if (!title) {
      setTitle(selected.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    }
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (selected) selectFile(selected);
  }

  const dropHandlers = {
    onDragOver: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      setDragging(false);
      const dropped = e.dataTransfer.files?.[0];
      if (dropped) selectFile(dropped);
    },
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError('Choose an image to upload.');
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
    <div
      className="scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="upload-title">
        <div className="dialog-header">
          <h2 id="upload-title">Upload photo</h2>
          <button
            ref={closeRef}
            type="button"
            className="icon-btn"
            onClick={requestClose}
            aria-label="Close"
            disabled={submitting}
          >
            <X size={18} />
          </button>
        </div>

        <form className="dialog-form" onSubmit={(e) => void handleSubmit(e)}>
          <div className="dialog-body">
            <div className="field">
              <span className="field-label" id="upload-file-label">
                Image
              </span>
              <input
                id="upload-file"
                type="file"
                className="file-input visually-hidden"
                accept="image/jpeg,image/png,image/webp,image/gif"
                aria-labelledby="upload-file-label"
                onChange={handleFileChange}
              />
              {file && previewUrl ? (
                <div className="file-preview" data-dragging={dragging} {...dropHandlers}>
                  <img src={previewUrl} alt="" />
                  <div className="file-preview-text">
                    <div className="file-preview-name">{file.name}</div>
                    <div className="file-preview-size">
                      {formatBytes(file.size)}, {file.type || 'unknown type'}
                    </div>
                  </div>
                  <label htmlFor="upload-file" className="btn btn-quiet btn-sm">
                    Replace
                  </label>
                </div>
              ) : (
                <label
                  htmlFor="upload-file"
                  className="dropzone"
                  data-dragging={dragging}
                  {...dropHandlers}
                >
                  <ImagePlus size={24} aria-hidden="true" />
                  <span>
                    <strong>Choose an image</strong> or drag it here
                  </span>
                  <span className="field-hint">JPEG, PNG, WebP or GIF, up to 10 MB</span>
                </label>
              )}
            </div>

            <div className="field">
              <label htmlFor="upload-title-input">Title</label>
              <input
                id="upload-title-input"
                type="text"
                className="input"
                required
                maxLength={80}
                placeholder="Sunset over Ravi Bridge"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="upload-category">Category</label>
              <div className="select-wrap">
                <select
                  id="upload-category"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
            </div>

            <div className="field">
              <label htmlFor="upload-desc">
                Description <span className="field-optional">(optional)</span>
              </label>
              <textarea
                id="upload-desc"
                className="input"
                rows={3}
                maxLength={300}
                placeholder="Where it was taken, or anything worth knowing"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {submitting && (
              <div className="upload-progress" role="status">
                <div className="upload-progress-label">
                  <span>Uploading to S3</span>
                  <span>{progress}%</span>
                </div>
                <div className="progress">
                  <div style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {error && (
              <div className="notice notice-error" role="alert">
                <CircleAlert size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="dialog-footer">
            <p className="field-hint">
              Checked by <code>POST /photos/analyze</code>, stored in S3, then indexed through
              AppSync.
            </p>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={requestClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
