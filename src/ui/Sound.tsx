import { setSettings, useStore } from '../lib/store';
import { Icon } from './icons';
/** One switch for every video, in the feed and in Reels. */
export function Sound() {
  const sound = useStore((s) => s.settings.sound);
  return <button className="sound" aria-label={sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={sound} onClick={() => setSettings({ sound: !sound })}><Icon name={sound ? 'sound' : 'mute'} size={22} />{!sound && <b>Sound</b>}</button>;
}
