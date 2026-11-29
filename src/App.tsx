import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { ApiExplorerPanel } from './components/ApiExplorerPanel';
import { AuthPanel } from './components/AuthPanel';
import { CloudWatchPanel } from './components/CloudWatchPanel';
import { Header } from './components/Header';
import { PageHeader } from './components/PageHeader';
import { PhotoCard } from './components/PhotoCard';
import { PhotoLightbox } from './components/PhotoLightbox';
import { UploadModal } from './components/UploadModal';
import { getBackendClient } from './services/backendClient';
import type {
  AppView,
  CloudWatchLogEntry,
  PhotoItem,
  PhotoUploadPayload,
  UserSession,
} from './types';

const CATEGORIES = ['All', 'Landscape', 'Architecture', 'Nature', 'Portrait', 'Street', 'Minimal'];

export function App() {
  const backend = useMemo(() => getBackendClient(), []);
  const [session, setSession] = useState<UserSession | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [logs, setLogs] = useState<CloudWatchLogEntry[]>([]);
  const [activeTab, setActiveTab] = useState<AppView>('gallery');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [activePhoto, setActivePhoto] = useState<PhotoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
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
        if (active) {
          setLoading(false);
          setReady(true);
        }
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
            ? 'Account created. Enter any 6-digit code, such as 123456, to confirm it.'
            : 'We sent a verification code to your email.'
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
      setAuthInfo('Email confirmed and account added to the Users group. You can sign in now.');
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
    setActiveTab('gallery');
    refreshLogs();
  }

  function handleNavigate(view: AppView) {
    if (view === 'monitoring') refreshLogs();
    setActiveTab(view);
  }

  function clearFilters() {
    setSelectedCategory('All');
    setSearchQuery('');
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

  const photoCountLabel = `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`;

  return (
    <div className="app-shell">
      <Header
        mode={backend.mode}
        session={session}
        view={activeTab}
        photoCount={photos.length}
        onNavigate={handleNavigate}
        onSignOut={() => void handleSignOut()}
        onSwitchDemoGroup={
          backend.switchDemoGroup ? (group) => void handleSwitchDemoGroup(group) : undefined
        }
      />

      {!ready ? (
        <main className="boot" aria-busy="true">
          Loading…
        </main>
      ) : !session ? (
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
        <main className="page">
          {activeTab === 'gallery' && (
            <>
              <PageHeader
                title="Gallery"
                description={`${photoCountLabel} in the shared library, stored in Amazon S3.`}
                actions={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowUpload(true)}
                  >
                    <Plus size={16} aria-hidden="true" /> Upload photo
                  </button>
                }
              />

              <div className="toolbar">
                <div className="segmented" role="group" aria-label="Filter by category">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={selectedCategory === cat}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <label className="search">
                  <span className="visually-hidden">Search photos</span>
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    className="input"
                    placeholder="Search titles, tags and descriptions"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </label>
              </div>

              {photos.length === 0 ? (
                <div className="empty">
                  <h2>No photos yet</h2>
                  <p>Upload a photo and it will appear here for everyone who signs in.</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowUpload(true)}
                  >
                    <Plus size={16} aria-hidden="true" /> Upload photo
                  </button>
                </div>
              ) : filteredPhotos.length === 0 ? (
                <div className="empty">
                  <h2>No photos match these filters</h2>
                  <p>Try another category or a different search term.</p>
                  <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              ) : (
                <ul className="gallery">
                  {filteredPhotos.map((photo) => (
                    <PhotoCard
                      key={photo.id}
                      photo={photo}
                      onOpen={setActivePhoto}
                      onLike={(p) => void handleLike(p)}
                    />
                  ))}
                </ul>
              )}
            </>
          )}

          {activeTab === 'apis' && (
            <>
              <PageHeader
                title="API console"
                description="Send requests to the REST API on Amazon API Gateway. Protected routes verify your Cognito ID token and check your group."
              />
              <ApiExplorerPanel
                session={session}
                onCallRest={async (method, path, body) => {
                  const res = await backend.callRestApi(method, path, body);
                  refreshLogs();
                  return res;
                }}
              />
            </>
          )}

          {activeTab === 'monitoring' && (
            <>
              <PageHeader
                title="Monitoring"
                description="The CloudWatch dashboard, alarms and structured log events from this session."
                actions={
                  <button type="button" className="btn btn-secondary" onClick={refreshLogs}>
                    <RefreshCw size={15} aria-hidden="true" /> Refresh
                  </button>
                }
              />
              <CloudWatchPanel logs={logs} />
            </>
          )}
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
