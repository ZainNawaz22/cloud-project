import { Cloud, LogOut, Shield, User as UserIcon } from 'lucide-react';
import type { BackendMode, UserSession } from '../types';

interface HeaderProps {
  mode: BackendMode;
  session: UserSession | null;
  onSignOut: () => void;
  onSwitchDemoGroup?: (group: 'Users' | 'Admins') => void;
}

export function Header({ mode, session, onSignOut, onSwitchDemoGroup }: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          <Cloud size={22} />
        </div>
        <div>
          <h1>CloudVault</h1>
          <p>Serverless Photo Gallery · AWS Amplify Gen 2</p>
        </div>
      </div>

      <div className="header-actions">
        <span className={`badge ${mode === 'aws' ? 'badge-aws' : 'badge-local'}`}>
          {mode === 'aws' ? 'AWS Live Backend' : 'Local Demo Mode'}
        </span>

        {session && (
          <>
            <span className="badge" title={session.email}>
              <UserIcon size={13} />
              {session.name}
            </span>

            {session.groups.map((group) => (
              <span
                key={group}
                className={`badge ${group === 'Admins' ? 'badge-admin' : 'badge-user'}`}
              >
                <Shield size={12} />
                {group}
              </span>
            ))}

            {mode === 'local' && onSwitchDemoGroup && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onSwitchDemoGroup(session.isAdmin ? 'Users' : 'Admins')}
                title="Switch Cognito group in Local Demo Mode to test RBAC permissions"
              >
                Switch to {session.isAdmin ? 'Users' : 'Admins'}
              </button>
            )}

            <button type="button" className="btn btn-ghost" onClick={onSignOut}>
              <LogOut size={15} />
              Sign out
            </button>
          </>
        )}
      </div>
    </header>
  );
}
