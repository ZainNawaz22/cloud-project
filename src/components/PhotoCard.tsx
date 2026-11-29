import { Heart, Trash2 } from 'lucide-react';
import type { PhotoItem } from '../types';

interface PhotoCardProps {
  photo: PhotoItem;
  canDelete: boolean;
  onOpen: (photo: PhotoItem) => void;
  onLike: (photo: PhotoItem) => void;
  onDelete: (photo: PhotoItem) => void;
}

export function PhotoCard({ photo, canDelete, onOpen, onLike, onDelete }: PhotoCardProps) {
  return (
    <article className="photo-card">
      <div
        className="photo-thumb-wrap"
        onClick={() => onOpen(photo)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            onOpen(photo);
          }
        }}
      >
        <img className="photo-thumb" src={photo.imageUrl} alt={photo.title} loading="lazy" />
        <span className="photo-category-tag">{photo.category}</span>
      </div>

      <div className="photo-body">
        <h3>{photo.title}</h3>
        {photo.description && <p className="photo-desc">{photo.description}</p>}

        {photo.tags.length > 0 && (
          <div className="tag-row">
            {photo.tags.slice(0, 4).map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="photo-footer">
          <span>By {photo.uploaderName}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '4px 9px', fontSize: '0.78rem' }}
              onClick={() => onLike(photo)}
            >
              <Heart size={13} /> {photo.likesCount}
            </button>
            {canDelete && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ padding: '4px 8px' }}
                onClick={() => onDelete(photo)}
                title="Delete from S3 & AppSync"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
