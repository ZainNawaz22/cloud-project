import { Bell, Gauge, Terminal } from 'lucide-react';
import { configureAmplifyRuntime } from '../config/amplifyConfig';
import type { CloudWatchLogEntry } from '../types';

interface CloudWatchPanelProps {
  logs: CloudWatchLogEntry[];
}

export function CloudWatchPanel({ logs }: CloudWatchPanelProps) {
  const runtime = configureAmplifyRuntime();

  return (
    <div className="two-col">
      <div className="panel-card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Gauge size={19} /> Amazon CloudWatch Monitoring Stack
        </h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          Provisioned automatically via AWS CDK in <code>amplify/backend.ts</code> to stay within
          the AWS Free Tier (1 dashboard + 3 metric alarms + structured JSON &amp; EMF logs).
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
          <div className="feature-item">
            <strong>Dashboard</strong>
            <span>
              <code>{runtime.dashboardName}</code> — tracks Lambda invocations, p95 duration, API
              Gateway 4XX/5XX/latency, and custom EMF counters.
            </span>
          </div>

          {runtime.alarmNames.map((alarm) => (
            <div
              key={alarm}
              className="feature-item"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Bell size={13} color="#5eead4" /> {alarm}
                </strong>
                <span>Threshold: &gt;= 1 error in 5 minutes · Missing data: NOT_BREACHING</span>
              </div>
              <span className="badge badge-aws">OK</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Terminal size={19} /> Structured CloudWatch Event Stream
        </h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12 }}>
          Live structured JSON logs emitted by Auth triggers, REST API Lambda, AppSync, and S3
          actions.
        </p>

        <div
          style={{
            background: '#070b14',
            border: '1px solid var(--border)',
            borderRadius: 10,
            maxHeight: 400,
            overflowY: 'auto',
          }}
        >
          {logs.map((entry) => (
            <div key={entry.id} className="log-row mono">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: '#60a5fa' }}>{entry.logGroup}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                  {new Date(entry.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div>
                <span
                  style={{
                    color:
                      entry.level === 'ERROR'
                        ? '#f87171'
                        : entry.level === 'WARN'
                          ? '#fbbf24'
                          : '#34d399',
                    marginRight: 8,
                  }}
                >
                  [{entry.level}]
                </span>
                <strong>{entry.event}</strong>
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.73rem' }}>
                {JSON.stringify(entry.details)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
