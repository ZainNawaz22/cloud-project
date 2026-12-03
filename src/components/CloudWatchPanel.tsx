import { configureAmplifyRuntime } from '../config/amplifyConfig';
import { formatTime } from '../utils/format';
import type { CloudWatchLogEntry } from '../types';

interface CloudWatchPanelProps {
  logs: CloudWatchLogEntry[];
}

export function CloudWatchPanel({ logs }: CloudWatchPanelProps) {
  const runtime = configureAmplifyRuntime();
  const warnings = logs.filter((entry) => entry.level !== 'INFO').length;

  return (
    <div className="stack">
      <section className="panel" aria-labelledby="dashboard-title">
        <div className="panel-body dashboard-summary">
          <h2 id="dashboard-title">{runtime.dashboardName}</h2>
          <dl className="inline-stats">
            <div>
              <dt>Alarms</dt>
              <dd>{runtime.alarmNames.length}</dd>
            </div>
            <div>
              <dt>Events</dt>
              <dd>{logs.length}</dd>
            </div>
            <div>
              <dt>Warnings &amp; errors</dt>
              <dd>{warnings}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="panel" aria-labelledby="alarms-title">
        <div className="panel-head">
          <h2 id="alarms-title">Alarms</h2>
        </div>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Condition</th>
                <th scope="col">Missing data</th>
                <th scope="col">State</th>
              </tr>
            </thead>
            <tbody>
              {runtime.alarmNames.map((alarm) => (
                <tr key={alarm}>
                  <td className="mono">{alarm}</td>
                  <td>&ge; 1 error / 5 min</td>
                  <td>Not breaching</td>
                  <td>
                    <span className="tag tag-ok">OK</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" aria-labelledby="events-title">
        <div className="panel-head">
          <h2 id="events-title">Event log</h2>
        </div>
        {logs.length === 0 ? (
          <div className="panel-empty">No events yet</div>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Level</th>
                  <th scope="col">Event</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="log-time">
                      <time dateTime={entry.timestamp}>{formatTime(entry.timestamp)}</time>
                    </td>
                    <td>
                      <span className="level" data-level={entry.level}>
                        {entry.level}
                      </span>
                    </td>
                    <td>
                      <div className="log-event">{entry.event}</div>
                      <div className="log-source">{entry.logGroup}</div>
                      <div className="log-details">{JSON.stringify(entry.details)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
