import { useEffect, useState, type FormEvent } from 'react';
import { Heart, MessageSquare, Send, Trash2, X } from 'lucide-react';
import type { CommentItem, PhotoItem } from '../types';

interface PhotoLightboxProps {
  photo: PhotoItem;
  canDelete: boolean;
  onClose: () => void;
  onLike: (photo: PhotoItem) => Promise<void>;
  onDelete: (photo: PhotoItem) => Promise<void>;
  onLoadComments: (photoId: string) => Promise<CommentItem[]>;
  onAddComment: (photoId: string, body: string) => Promise<CommentItem>;
}

export function PhotoLightbox({
  photo,
  canDelete,
  onClose,
  onLike,
  onDelete,
  onLoadComments,
  onAddComment,
}: PhotoLightboxProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let mounted = true;
    void onLoadComments(photo.id).then((items) => {
      if (mounted) setComments(items);
    });
    return () => {
      mounted = false;
    };
  }, [photo.id, onLoadComments]);

  async function handleAddComment(e: FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPosting(true);
    try {
      const created = await onAddComment(photo.id, commentText.trim());
      setComments((prev) => [...prev, created]);
      setCommentText('');
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={photo.title}>
      <div className="modal-card lightbox-card">
        <div>
          <img className="lightbox-image" src={photo.imageUrl} alt={photo.title} />
          <div style={{ marginTop: 12, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            S3 Object Key: <code>{photo.s3Key}</code> · {(photo.fileSize / 1024).toFixed(1)} KB
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
            <div>
              <h3>{photo.title}</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Uploaded by {photo.uploaderName} ({photo.uploaderEmail})
              </p>
            </div>
            <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          {photo.description && (
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{photo.description}</p>
          )}

          <div className="tag-row">
            <span className="badge">{photo.category}</span>
            {photo.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-ghost" onClick={() => void onLike(photo)}>
              <Heart size={15} /> Like ({photo.likesCount})
            </button>
            {canDelete && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={async () => {
                  await onDelete(photo);
                  onClose();
                }}
              >
                <Trash2 size={15} /> Delete
              </button>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 6 }}>
            <h4 style={{ fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <MessageSquare size={15} /> Comments via AppSync GraphQL ({comments.length})
            </h4>

            <div className="comment-list">
              {comments.length === 0 ? (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  No comments yet. Start the conversation!
                </p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="comment-box">
                    <div className="comment-meta">
                      <strong>{c.authorName}</strong> · {new Date(c.createdAt).toLocaleDateString()}
                    </div>
                    <div>{c.body}</div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => void handleAddComment(e)}
              style={{ display: 'flex', gap: 8, marginTop: 8 }}
            >
              <input
                type="text"
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  fontSize: '0.84rem',
                }}
              />
              <button type="submit" className="btn btn-primary" disabled={posting}>
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
