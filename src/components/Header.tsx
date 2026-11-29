import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronDown, LogOut } from 'lucide-react';
import { initialsOf } from '../utils/format';
import type { AppView, BackendMode, UserSession } from '../types';

interface HeaderProps {
  mode: BackendMode;
  session: UserSession | null;
  view: AppView;
  photoCount: number;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
  onSwitchDemoGroup?: (group: 'Users' | 'Admins') => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'gallery', label: 'Gallery' },
  { id: 'apis', label: 'API console' },
  { id: 'monitoring', label: 'Monitoring' },
];

function BrandMark() {
  return (
    <svg className="brand-mark" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="7"
        y="3"
        width="14"
        height="14"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect
        className="knockout"
        x="3"
        y="7"
        width="14"
        height="14"
        rx="3"
        fill="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export function Header({
  mode,
  session,
  view,
  photoCount,
  onNavigate,
  onSignOut,
  onSwitchDemoGroup,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <span className="brand">
          <BrandMark />
          CloudVault
        </span>

        {session && (
          <nav className="nav" aria-label="Main">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="nav-link"
                aria-current={view === item.id ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
                {item.id === 'gallery' && <span className="nav-count">{photoCount}</span>}
              </button>
            ))}
          </nav>
        )}

        <div className="topbar-end">
          <span
            className="env"
            data-mode={mode}
            title={
              mode === 'aws'
                ? 'Connected to the deployed Amplify backend'
                : 'Data is simulated in this browser. Nothing is sent to AWS.'
            }
          >
            <span className="env-dot" aria-hidden="true" />
            {mode === 'aws' ? 'Live on AWS' : 'Local demo'}
          </span>

          {session && (
            <AccountMenu
              mode={mode}
              session={session}
              onSignOut={onSignOut}
              onSwitchDemoGroup={onSwitchDemoGroup}
            />
          )}
        </div>
      </div>
    </header>
  );
}

interface AccountMenuProps {
  mode: BackendMode;
  session: UserSession;
  onSignOut: () => void;
  onSwitchDemoGroup?: (group: 'Users' | 'Admins') => void;
}

function AccountMenu({ mode, session, onSignOut, onSwitchDemoGroup }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const roleLabel = session.groups.length > 0 ? session.groups.join(', ') : 'No group';
  const nextGroup = session.isAdmin ? 'Users' : 'Admins';

  return (
    <div className="account" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="account-trigger"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="avatar" aria-hidden="true">
          {initialsOf(session.name)}
        </span>
        <span className="account-text">
          <span className="account-name">{session.name}</span>
          <span className="account-role" data-admin={session.isAdmin}>
            {roleLabel}
          </span>
        </span>
        <ChevronDown size={14} aria-hidden="true" />
        <span className="visually-hidden">Account menu</span>
      </button>

      {open && (
        <div className="menu" id="account-menu">
          <div className="menu-header">
            <strong>{session.name}</strong>
            <span>{session.email}</span>
            <div className="menu-groups">
              {session.groups.map((group) => (
                <span key={group} className={`tag ${group === 'Admins' ? 'tag-admin' : ''}`}>
                  {group}
                </span>
              ))}
              <span className="tag">{session.provider}</span>
            </div>
          </div>

          {mode === 'local' && onSwitchDemoGroup && (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                onSwitchDemoGroup(nextGroup);
                setOpen(false);
              }}
            >
              <ArrowLeftRight size={15} aria-hidden="true" />
              Switch to {nextGroup}
              <small>Demo</small>
            </button>
          )}

          <button
            type="button"
            className="menu-item"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
