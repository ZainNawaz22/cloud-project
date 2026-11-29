import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Heart, Trash2, X } from 'lucide-react';
import { useDialog } from '../hooks/useDialog';
import { formatBytes, formatDate, initialsOf } from '../utils/format';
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
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useDialog(onClose, closeRef);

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

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(photo);
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="viewer" role="dialog" aria-modal="true" aria-labelledby="viewer-title">
        <div className="viewer-stage">
          <img src={photo.imageUrl} alt={photo.title} />
        </div>

        <div className="viewer-panel">
          <div className="viewer-head">
            <div>
              <h2 id="viewer-title">{photo.title}</h2>
              <p>
                {photo.uploaderName}, {formatDate(photo.createdAt)}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="viewer-scroll">
            {photo.description && <p className="viewer-desc">{photo.description}</p>}

            <div className="viewer-actions">
              {confirmingDelete ? (
                <>
                  <span className="confirm-text">Delete this photo for everyone?</span>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={deleting}
                    onClick={() => void handleDelete()}
                  >
                    {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    disabled={deleting}
                    onClick={() => setConfirmingDelete(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void onLike(photo)}
                  >
                    <Heart size={14} aria-hidden="true" /> Like
                    <span className="count">{photo.likesCount}</span>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      className="btn btn-danger-quiet btn-sm"
                      onClick={() => setConfirmingDelete(true)}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Delete
                    </button>
                  )}
                </>
              )}
            </div>

            <dl className="details">
              <dt>Category</dt>
              <dd>{photo.category}</dd>
              <dt>Size</dt>
              <dd>
                {formatBytes(photo.fileSize)}, {photo.mimeType}
              </dd>
              <dt>Uploaded by</dt>
              <dd>{photo.uploaderEmail}</dd>
              <dt>S3 key</dt>
              <dd>
                <code>{photo.s3Key}</code>
              </dd>
              {photo.tags.length > 0 && (
                <>
                  <dt>Tags</dt>
                  <dd className="tag-list">
                    {photo.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </dd>
                </>
              )}
            </dl>

            <section aria-labelledby="comments-title">
              <h3 id="comments-title" className="section-title">
                Comments <span className="count">{comments.length}</span>
              </h3>

              {comments.length === 0 ? (
                <p className="comments-empty">No comments yet.</p>
              ) : (
                <ul className="comments">
                  {comments.map((c) => (
                    <li key={c.id} className="comment">
                      <span className="avatar avatar-sm" aria-hidden="true">
                        {initialsOf(c.authorName)}
                      </span>
                      <div>
                        <div className="comment-head">
                          <strong>{c.authorName}</strong>
                          <time dateTime={c.createdAt}>{formatDate(c.createdAt)}</time>
                        </div>
                        <p className="comment-body">{c.body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <form className="comment-form" onSubmit={(e) => void handleAddComment(e)}>
            <label htmlFor="comment-input" className="visually-hidden">
              Add a comment
            </label>
            <input
              id="comment-input"
              type="text"
              className="input"
              placeholder="Add a comment"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={posting || !commentText.trim()}
            >
              Post
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
