import { useCallback, useEffect, useMemo, useState } from 'react';
import Prototype from './Prototype.jsx';
import DemoPanel from './components/DemoPanel.jsx';
import TraceColumn from './components/TraceColumn.jsx';
import { createEventLog } from './events.js';
import { scenarioByKey } from './scenarios.js';

const PANEL_W = 360;
const TRACE_W = 340;
const GAP = 24;

// Is the person typing (chat box, PIN pad, any field)? Then keys are theirs.
const typing = (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return true;
  return Boolean(document.querySelector('.page:not([aria-hidden]) .pin')); // the PIN pad takes digits (not the outgoing snapshot of it)
};

// The page: the phone, plus the presenter's demo panel and logic trace.
export default function App() {
  const events = useMemo(() => createEventLog(), []);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tab, setTab] = useState('scenarios');
  const [scenarioKey, setScenarioKey] = useState('1');
  const [run, setRun] = useState(0); // remounts the phone for each scenario
  const [assistantOn, setAssistantOn] = useState(true);
  const [eligible, setEligible] = useState(true);
  const [offline, setOffline] = useState(false); // E3
  const [dataDown, setDataDown] = useState(false); // E5
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (import.meta.env.DEV) window.__clariumEvents = events; // for testing only
  }, [events]);

  const startScenario = useCallback(
    (key) => {
      const s = scenarioByKey(key);
      if (s.reset) {
        setAssistantOn(true);
        setEligible(true);
        setOffline(false);
        setDataDown(false);
      }
      events.clear();
      setMessages([]);
      setScenarioKey(s.reset ? '1' : s.key);
      setRun((n) => n + 1);
    },
    [events]
  );

  // Keys: D toggles the panel. 1–9 and 0 switch scenarios, only while the
  // panel is open, and never while typing.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
      if (e.key === 'd' || e.key === 'D') {
        setPanelOpen((open) => !open);
        return;
      }
      if (panelOpen && /^[0-9]$/.test(e.key)) startScenario(e.key);
      if (panelOpen && /^[fFgGhHiI]$/.test(e.key)) startScenario(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen, startScenario]);

  const onChat = useCallback((m) => setMessages(m), []);
  const scenario = scenarioByKey(scenarioKey);

  return (
    <main className={`stage${panelOpen ? ' has-panel' : ''}`}>
      {panelOpen && <TraceColumn messages={messages} />}
      <Prototype
        key={run}
        scenario={scenario}
        assistantOn={assistantOn}
        eligible={eligible}
        offline={offline}
        dataDown={dataDown}
        onAssistant={setAssistantOn}
        events={events}
        onChat={onChat}
        reserveWidth={panelOpen ? PANEL_W + TRACE_W + GAP * 2 : 0}
      />
      {panelOpen && (
        <DemoPanel
          tab={tab}
          onTab={setTab}
          scenarioKey={scenarioKey}
          onScenario={startScenario}
          assistantOn={assistantOn}
          onAssistant={setAssistantOn}
          eligible={eligible}
          onEligible={setEligible}
          offline={offline}
          onOffline={setOffline}
          dataDown={dataDown}
          onDataDown={setDataDown}
          events={events}
        />
      )}
    </main>
  );
}
