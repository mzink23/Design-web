export type Pose = 'A' | 'B' | 'C';
export type HandPair<T> = readonly [T, T];

export const duration = 20;

const windows = [
  { hand: 1, start: 2.4, end: 4 },
  { hand: 0, start: 6.2, end: 7.8 },
  { hand: 1, start: 10.4, end: 12 },
  { hand: 0, start: 14.6, end: 16.2 },
] as const;
const chance = .25;
const poseSeed = 23;

type Transition = { from: Pose; to: Pose };
type Frame = Transition & { mix: number };
type PoseCEpisode = { start: number; end: number };

export function createPoseTimeline(hash: (a: number, b: number) => number,
  smooth: (start: number, end: number, time: number) => number) {
  const initial = { from: 'A', to: 'A', mix: 0 } as const;
  const events: (Transition & { episode?: PoseCEpisode })[] = [];
  const poses: [Pose, Pose] = ['A', 'A'];
  const lastNormal: ['A' | 'B', 'A' | 'B'] = ['A', 'A'];
  let followNext = false;
  let episode: PoseCEpisode | undefined;

  function plan(eventIndex: number) {
    const { hand } = windows[eventIndex % windows.length];
    const from = poses[hand];
    const alternate = lastNormal[hand] === 'A' ? 'B' : 'A';
    let to: Pose;

    if (from === 'C') {
      // C replaces a gesture slot. Resume by alternating from the last A or B.
      to = alternate;
    } else if (followNext) {
      to = 'C';
      followNext = false;
    } else if (hash(eventIndex, poseSeed) < chance) {
      to = 'C';
      followNext = true;
      const finalEvent = eventIndex + 3;
      episode = {
        start: Math.floor(eventIndex / windows.length) * duration + windows[eventIndex % windows.length].start,
        end: Math.floor(finalEvent / windows.length) * duration + windows[finalEvent % windows.length].end,
      };
    } else {
      to = alternate;
    }

    if (to !== 'C') lastNormal[hand] = to;
    poses[hand] = to;
    events.push({ from, to, episode: from === 'C' || to === 'C' ? episode : undefined });
  }

  function eventAt(seconds: number) {
    const cycle = Math.floor(seconds / duration);
    const cycleStart = cycle * duration;
    const firstEvent = cycle * windows.length;
    let latest = -1;
    for (let index = 0; index < windows.length; index++) {
      if (seconds >= cycleStart + windows[index].start) latest = index;
    }
    const eventIndex = firstEvent + latest;
    while (events.length <= eventIndex) plan(events.length);
    return { eventIndex, firstEvent, cycleStart };
  }

  const framesAt = (seconds: number): HandPair<Frame> => {
    const { eventIndex, firstEvent, cycleStart } = eventAt(seconds);

    const frame = (hand: 0 | 1): Frame => {
      if (eventIndex < 0) return initial;
      const last = windows[eventIndex % windows.length].hand === hand ? eventIndex : eventIndex - 1;
      if (last < 0) return initial;
      const { from, to } = events[last];
      const { start, end } = windows[last % windows.length];
      if (last >= firstEvent && seconds < cycleStart + end) {
        return { from, to, mix: smooth(cycleStart + start, cycleStart + end, seconds) };
      }
      return { from: to, to, mix: 0 };
    };

    return [frame(0), frame(1)];
  };

  return Object.assign(framesAt, {
    episodeAt(seconds: number) {
      return events[eventAt(seconds).eventIndex]?.episode;
    },
  });
}
