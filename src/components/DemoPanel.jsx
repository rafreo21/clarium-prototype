import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { SCENARIOS, DEMO_PIN } from '../scenarios.js';
import { panel } from '../copy.js';

const TABS = ['scenarios', 'errors', 'events', 'backup'];

// The presenter's panel (build spec section 7). Hidden by default; D toggles it.
export default function DemoPanel({
  tab,
  onTab,
  scenarioKey,
  onScenario,
  assistantOn,
  onAssistant,
  eligible,
  onEligible,
  offline,
  onOffline,
  dataDown,
  onDataDown,
  events,
}) {
  // Tabs sliding (16): the pill moves to the selected tab. First paint
  // snaps it into place without a transition.
  const tabsRef = useRef(null);
  const pillRef = useRef(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const active = tabsRef.current.querySelector('[aria-selected="true"]');
    if (!active) return;
    const write = () => {
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
      pill.style.width = `${active.offsetWidth}px`;
    };
    if (!placed.current) {
      placed.current = true;
      const prev = pill.style.transition;
      pill.style.transition = 'none';
      write();
      void pill.offsetWidth;
      pill.style.transition = prev;
    } else write();
  }, [tab]);
  return (
    <aside className="panel" aria-label={panel.title}>
      <header className="panel-header">
        <h2 className="panel-title">{panel.title}</h2>
        <p className="panel-hint">{panel.hint}</p>
      </header>

      <div className="panel-tabs t-tabs" role="tablist" aria-label={panel.title} ref={tabsRef}>
        <span className="t-tabs-pill" aria-hidden="true" ref={pillRef} />
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`tabpanel-${t}`}
            className="panel-tab t-tab"
            onClick={() => onTab(t)}
          >
            {panel.tabs[t]}
          </button>
        ))}
      </div>

      <div className="panel-body" role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'scenarios' && (
          <>
            <ol className="scenario-list">
              {SCENARIOS.filter((s) => !s.backup && !s.extra).map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    className="scenario"
                    aria-current={scenarioKey === s.key ? 'true' : undefined}
                    onClick={() => onScenario(s.key)}
                  >
                    <kbd>{s.key}</kbd>
                    <span>{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="panel-note">{panel.extraNote}</p>
            <ul className="extra-list">
              {SCENARIOS.filter((s) => s.extra).map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    className="scenario"
                    aria-current={scenarioKey === s.key ? 'true' : undefined}
                    onClick={() => onScenario(s.key)}
                  >
                    <kbd>{s.key}</kbd>
                    <span>{s.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Switch label={panel.assistant} on={assistantOn} onChange={onAssistant} id="sw-assistant" />
            <Switch label={panel.eligible} on={eligible} onChange={onEligible} id="sw-eligible" />
            <p className="panel-pin">{panel.pin(DEMO_PIN)}</p>
          </>
        )}

        {tab === 'errors' && (
          <>
            <ul className="error-list">
              {panel.errorRows.map(([code, name, key]) => (
                <li key={code}>
                  <button type="button" className="scenario" onClick={() => onScenario(key)}>
                    <kbd>{key}</kbd>
                    <span>
                      <strong>{code}</strong> {name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Switch label={panel.offline} on={offline} onChange={onOffline} id="sw-offline" />
            <Switch label={panel.dataDown} on={dataDown} onChange={onDataDown} id="sw-datadown" />
            <p className="panel-note">{panel.errorsNote}</p>
            <p className="panel-pin">{panel.pin(DEMO_PIN)}</p>
          </>
        )}

        {tab === 'events' && <EventsTab events={events} />}

        {tab === 'backup' && (
          <>
            <ol className="scenario-list">
              {SCENARIOS.filter((s) => s.backup).map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    className="scenario"
                    aria-current={scenarioKey === s.key ? 'true' : undefined}
                    onClick={() => onScenario(s.key)}
                  >
                    <kbd>{s.key}</kbd>
                    <span>{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="panel-note">{panel.backupNote}</p>
            <p className="panel-pin">{panel.pin(DEMO_PIN)}</p>
          </>
        )}
      </div>
    </aside>
  );
}

function Switch({ label, on, onChange, id }) {
  return (
    <div className="panel-switch">
      <span id={`${id}-label`}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-label`}
        className="switch"
        onClick={() => onChange(!on)}
      >
        <span className="switch-thumb" aria-hidden="true" />
        <span className="switch-text">{on ? panel.on : panel.off}</span>
      </button>
    </div>
  );
}

// Events tab: the live log from events.js, with seconds since the decline.
function EventsTab({ events }) {
  const entries = useSyncExternalStore(events.subscribe, events.entries);
  const sum = events.summary();
  return (
    <div className="events">
      <dl className="events-summary">
        <div>
          <dt>{panel.timeToFix}</dt>
          <dd data-testid="time-to-fix">{sum.timeToFix}</dd>
        </div>
        <div>
          <dt>{panel.fixed}</dt>
          <dd data-testid="fixed">{sum.fixed === 'yes' ? panel.yes : panel.no}</dd>
        </div>
      </dl>
      {entries.length === 0 ? (
        <p className="panel-note">{panel.noEvents}</p>
      ) : (
        <ol className="events-log" aria-live="polite">
          {entries.map((e, i) => (
            <li key={i}>
              <span className="ev-t">{e.t}s</span>
              <span className="ev-name">{e.name}</span>
              {e.detail && <span className="ev-detail">{e.detail}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
