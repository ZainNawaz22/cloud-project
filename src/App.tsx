import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Gauge, Image as ImageIcon, Plus } from 'lucide-react';
import { ApiExplorerPanel } from './components/ApiExplorerPanel';
import { AuthPanel } from './components/AuthPanel';
import { CloudWatchPanel } from './components/CloudWatchPanel';
import { Header } from './components/Header';
import { PhotoCard } from './components/PhotoCard';
import { PhotoLightbox } from './components/PhotoLightbox';
import { UploadModal } from './components/UploadModal';
import { getBackendClient } from './services/backendClient';
import type { CloudWatchLogEntry, PhotoItem, PhotoUploadPayload, UserSession } from './types';

type ActiveTab = 'gallery' | 'apis' | 'monitoring';

const CATEGORIES = ['All', 'Landscape', 'Architecture', 'Nature', 'Portrait', 'Street', 'Minimal'];

export function App() {
  const backend = useMemo(() => getBackendClient(), []);
  const [session, setSession] = useState<UserSession | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [logs, setLogs] = useState<CloudWatchLogEntry[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('gallery');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [activePhoto, setActivePhoto] = useState<PhotoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  const refreshLogs = useCallback(() => {
    setLogs(backend.getCloudWatchLogs());
  }, [backend]);

  const loadGallery = useCallback(async () => {
    const items = await backend.listPhotos();
    setPhotos(items);
    refreshLogs();
  }, [backend, refreshLogs]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const current = await backend.getCurrentSession();
        if (!active) return;
        setSession(current);
        if (current) {
          await loadGallery();
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [backend, loadGallery]);

  async function handleGoogleSignIn() {
    setAuthError(null);
    setAuthInfo(null);
    setLoading(true);
    try {
      const nextSession = await backend.signInWithGoogle();
      if (nextSession) {
        setSession(nextSession);
        await loadGallery();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSignIn(email: string, password: string) {
    setAuthError(null);
    setAuthInfo(null);
    setLoading(true);
    try {
      const nextSession = await backend.signInWithEmail(email, password);
      setSession(nextSession);
      await loadGallery();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSignUp(
    email: string,
    password: string,
    name: string
  ): Promise<boolean> {
    setAuthError(null);
    setAuthInfo(null);
    setLoading(true);
    try {
      const res = await backend.signUpWithEmail(email, password, name);
      if (res.nextStep === 'CONFIRM_SIGN_UP') {
        setAuthInfo(
          backend.mode === 'local'
            ? 'Demo account created. Enter any 6-digit code (e.g. 123456) to simulate Post Confirmation Lambda.'
            : 'Verification code sent to your email. Confirm to trigger the Post Confirmation Lambda.'
        );
        return true;
      }
      return false;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-up failed.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmSignUp(email: string, code: string) {
    setAuthError(null);
    setLoading(true);
    try {
      await backend.confirmEmailSignUp(email, code);
      setAuthInfo('Account confirmed and assigned to Cognito group "Users". You can sign in now.');
      refreshLogs();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Confirmation failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await backend.signOutUser();
    setSession(null);
    setPhotos([]);
    setActivePhoto(null);
    refreshLogs();
  }

  async function handleSwitchDemoGroup(group: 'Users' | 'Admins') {
    if (!backend.switchDemoGroup) return;
    const updated = await backend.switchDemoGroup(group);
    setSession(updated);
    refreshLogs();
  }

  async function handleUpload(payload: PhotoUploadPayload, onProgress: (pct: number) => void) {
    const created = await backend.uploadPhoto(payload, onProgress);
    setPhotos((prev) => [created, ...prev]);
    refreshLogs();
  }

  async function handleLike(photo: PhotoItem) {
    const updated = await backend.likePhoto(photo);
    setPhotos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (activePhoto?.id === updated.id) {
      setActivePhoto(updated);
    }
    refreshLogs();
  }

  async function handleDelete(photo: PhotoItem) {
    await backend.deletePhoto(photo);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    refreshLogs();
  }

  const filteredPhotos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return photos.filter((p) => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesQuery =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.tags.some((t) => t.toLowerCase().includes(query));
      return matchesCategory && matchesQuery;
    });
  }, [photos, selectedCategory, searchQuery]);

  const canDeletePhoto = (photo: PhotoItem): boolean => {
    if (!session) return false;
    return session.isAdmin || photo.uploaderEmail === session.email;
  };

  return (
    <div className="app-shell">
      <Header
        mode={backend.mode}
        session={session}
        onSignOut={() => void handleSignOut()}
        onSwitchDemoGroup={
          backend.switchDemoGroup ? (group) => void handleSwitchDemoGroup(group) : undefined
        }
      />

      {!session ? (
        <AuthPanel
          mode={backend.mode}
          loading={loading}
          error={authError}
          info={authInfo}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onConfirmSignUp={handleConfirmSignUp}
        />
      ) : (
        <main>
          <div className="tabs">
            <div className="tab-group" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'gallery'}
                className={`tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
                onClick={() => setActiveTab('gallery')}
              >
                <ImageIcon size={16} /> S3 Photo Gallery ({photos.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'apis'}
                className={`tab-btn ${activeTab === 'apis' ? 'active' : ''}`}
                onClick={() => setActiveTab('apis')}
              >
                <Activity size={16} /> REST &amp; GraphQL APIs
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'monitoring'}
                className={`tab-btn ${activeTab === 'monitoring' ? 'active' : ''}`}
                onClick={() => {
                  refreshLogs();
                  setActiveTab('monitoring');
                }}
              >
                <Gauge size={16} /> CloudWatch Monitoring
              </button>
            </div>

            <button type="button" className="btn btn-primary" onClick={() => setShowUpload(true)}>
              <Plus size={16} /> Upload Photo
            </button>
          </div>

          {activeTab === 'gallery' && (
            <>
              <div className="filter-bar">
                <div className="category-pills">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`pill ${selectedCategory === cat ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search title, tags, description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {filteredPhotos.length === 0 ? (
                <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>
                    No photos match your current filter.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowUpload(true)}
                  >
                    <Plus size={16} /> Upload your first photo
                  </button>
                </div>
              ) : (
                <div className="gallery-grid">
                  {filteredPhotos.map((photo) => (
                    <PhotoCard
                      key={photo.id}
                      photo={photo}
                      canDelete={canDeletePhoto(photo)}
                      onOpen={setActivePhoto}
                      onLike={(p) => void handleLike(p)}
                      onDelete={(p) => void handleDelete(p)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'apis' && (
            <ApiExplorerPanel
              session={session}
              onCallRest={async (method, path, body) => {
                const res = await backend.callRestApi(method, path, body);
                refreshLogs();
                return res;
              }}
            />
          )}

          {activeTab === 'monitoring' && <CloudWatchPanel logs={logs} />}
        </main>
      )}

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} onUpload={handleUpload} />}

      {activePhoto && (
        <PhotoLightbox
          photo={activePhoto}
          canDelete={canDeletePhoto(activePhoto)}
          onClose={() => setActivePhoto(null)}
          onLike={handleLike}
          onDelete={handleDelete}
          onLoadComments={(id) => backend.listComments(id)}
          onAddComment={async (id, body) => {
            const c = await backend.addComment(id, body);
            refreshLogs();
            return c;
          }}
        />
      )}
    </div>
  );
}
export default App;
