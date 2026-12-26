/** The words on the check-ins. {min} becomes the minutes spent. Ids never change, so the app can learn which ones make you stop. */
export interface Message { id: string; big: string; small?: string }
export const SOFT: Message[] = [
  { id: 's1', big: 'Had enough for today?', small: 'The rest will still be here tomorrow.' },
  { id: 's2', big: 'Should you hop off for a bit?', small: 'Even five minutes counts.' },
  { id: 's3', big: 'Still learning, or just scrolling?', small: 'You’ll know which one it is.' },
  { id: 's4', big: 'Could you explain the last post to a friend?', small: 'If not, it might be time for a break.' },
  { id: 's5', big: 'What did you open your phone for?', small: 'Was it this?' },
  { id: 's6', big: 'This is a good place to stop.', small: 'There’s no end to reach down there.' },
  { id: 's7', big: 'Is there something you’ve been putting off?', small: 'It probably takes less time than you think.' },
  { id: 's8', big: 'Want to go and make something?', small: 'Post something instead of scrolling past it.' },
  { id: 's9', big: 'When did you last stand up?', small: 'Have a stretch. Get some water.' },
  { id: 's10', big: 'Who haven’t you talked to today?', small: 'Tell them something you just learned.' },
  { id: 's11', big: 'What would you do with the next ten minutes?', small: 'If this app wasn’t here.' },
  { id: 's12', big: 'Pick one thing you’ll remember.', small: 'Got it? That might be enough for now.' },
];
export const HARD: Message[] = [
  { id: 'h1', big: 'Had enough for today?', small: 'That’s {min} minutes.' },
  { id: 'h2', big: 'Think it’s time to get off?', small: 'You’ve been here {min} minutes.' },
  { id: 'h3', big: 'Look up for a second.', small: '{min} minutes just went by.' },
  { id: 'h4', big: 'That went fast, didn’t it?', small: '{min} minutes so far.' },
  { id: 'h5', big: 'Time for a real break?', small: 'You’ve been scrolling for {min} minutes.' },
  { id: 'h6', big: 'Put it down for a bit?', small: '{min} minutes is a good amount.' },
  { id: 'h7', big: 'What’s next for you today?', small: 'You’ve had {min} minutes of this.' },
  { id: 'h8', big: 'Still here?', small: '{min} minutes in.' },
];
export const DEEP: Message[] = [
  { id: 'd1', big: 'Is this really who you want to be?' },
  { id: 'd2', big: 'Is this what you want to be doing with your life right now?' },
  { id: 'd3', big: 'Did you choose this, or did your thumb?' },
  { id: 'd4', big: 'If every day went like today, where would you end up?' },
  { id: 'd5', big: 'What would the person you want to become do next?' },
  { id: 'd6', big: 'Will you remember any of this tonight?' },
  { id: 'd7', big: 'What are you avoiding?' },
  { id: 'd8', big: 'Ten years from now, what will you wish you’d done today?' },
  { id: 'd9', big: 'Who else could you be giving this time to?' },
  { id: 'd10', big: 'You went 250 days without this. What did those days feel like?' },
  { id: 'd11', big: 'Are you here on purpose?' },
  { id: 'd12', big: 'What did you say you’d do today?' },
];
/** A message that hasn't been shown lately. */
export function pickMessage(list: Message[], recent: string[], rng = Math.random): Message {
  const skip = new Set(recent.slice(-Math.floor(list.length * 0.6))), left = list.filter((m) => !skip.has(m.id));
  return left[Math.floor(rng() * left.length)] ?? list[0];
}
export const messageById = (id?: string) => [...SOFT, ...HARD, ...DEEP].find((m) => m.id === id);
