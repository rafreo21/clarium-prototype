import AppScreen from '../components/AppScreen.jsx';
import { SwitchTrack } from '../components/Motion.jsx';
import { HeadsUpSwitch } from '../components/AlertOffer.jsx';
import { TickList } from '../components/Icons.jsx';
import { decline, fix48, settings, ui } from '../copy.js';

// Screen 11: Settings > Assistant. Turn the AI on or off, choose App or SMS
// alerts, and see what the assistant can see.
export default function SettingsScreen({ assistantOn, alerts, headsUp, onHeadsUp, onAssistant, onAlerts, onBack, onTalk }) {
  return (
    <AppScreen
      title={ui.settings}
      titleId="settings-title"
      onBack={onBack}
      footer={
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <h2 className="settings-group">{fix48.groupAssistant}</h2>
      <div className="setting-row">
        <span id="assistant-label" className="setting-label">
          {settings.assistant}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={assistantOn}
          aria-labelledby="assistant-label"
          className="switch"
          onClick={() => onAssistant(!assistantOn)}
        >
          <SwitchTrack on={assistantOn} />
          <span className="switch-text">{assistantOn ? settings.on : settings.off}</span>
        </button>
      </div>

      <div className="can-see">
        <h3 className="can-see-title">{settings.canSeeTitle}</h3>
        <TickList items={settings.canSee.split(/(?<=\.)\s+/)} />
      </div>

      <h2 className="settings-group">{fix48.groupAlerts}</h2>
      <div className="setting-row" role="radiogroup" aria-labelledby="alerts-label">
        <span id="alerts-label" className="setting-label">
          {fix48.sendAlertsBy}
        </span>
        <div className="segmented">
          {[
            ['push', settings.app],
            ['sms', settings.sms],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={alerts === value}
              className="segment"
              onClick={() => onAlerts(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <HeadsUpSwitch on={headsUp} onToggle={onHeadsUp} />
    </AppScreen>
  );
}
