import { Heart } from 'lucide-react';
import { formatDate } from '../utils/format';
import type { PhotoItem } from '../types';

interface PhotoCardProps {
  photo: PhotoItem;
  onOpen: (photo: PhotoItem) => void;
  onLike: (photo: PhotoItem) => void;
}

export function PhotoCard({ photo, onOpen, onLike }: PhotoCardProps) {
  return (
    <li className="photo">
      <button
        type="button"
        className="photo-frame"
        onClick={() => onOpen(photo)}
        aria-label={`Open ${photo.title}`}
      >
        <img src={photo.imageUrl} alt="" loading="lazy" />
      </button>

      <div className="photo-meta">
        <span className="photo-title" title={photo.title}>
          {photo.title}
        </span>
        <button
          type="button"
          className="like-btn"
          onClick={() => onLike(photo)}
          aria-label={`Like ${photo.title}, ${photo.likesCount} likes`}
        >
          <Heart size={14} aria-hidden="true" />
          {photo.likesCount}
        </button>
        <span className="photo-sub">{photo.uploaderName}</span>
        <time className="photo-date" dateTime={photo.createdAt}>
          {formatDate(photo.createdAt)}
        </time>
      </div>
    </li>
  );
}
