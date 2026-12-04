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
const pairedExitDelay = 2;

type Transition = { from: Pose; to: Pose };
type Frame = Transition & { mix: number };
type PoseCEpisode = { start: number; end: number };
type EventWindow = ReturnType<typeof windowAt>;
type ScheduledTransition = Transition & EventWindow & { episode?: PoseCEpisode };

function windowAt(eventIndex: number) {
  const { hand, start, end } = windows[eventIndex % windows.length];
  const cycleStart = Math.floor(eventIndex / windows.length) * duration;
  return { hand, start: cycleStart + start, end: cycleStart + end };
}

export function createPoseTimeline(hash: (a: number, b: number) => number,
  smooth: (start: number, end: number, time: number) => number) {
  const initial = { from: 'A', to: 'A', mix: 0 } as const;
  const events: ScheduledTransition[] = [];
  const poses: [Pose, Pose] = ['A', 'A'];
  const lastNormal: ['A' | 'B', 'A' | 'B'] = ['A', 'A'];
  let followNext = false;
  let pair: { episode: PoseCEpisode; finalEvent: number; finalStart: number; returnPose: 'A' | 'B' } | undefined;

  function plan(eventIndex: number) {
    const { hand, start, end } = windowAt(eventIndex);
    const from = poses[hand];
    const alternate = lastNormal[hand] === 'A' ? 'B' : 'A';
    const pairedExit = pair?.finalEvent === eventIndex ? pair : undefined;
    let to: Pose;

    if (from === 'C') {
      // The lead hand alternates from its last normal pose and the partner follows the same pose.
      to = pairedExit?.returnPose ?? alternate;
    } else if (followNext) {
      to = 'C';
      followNext = false;
    } else if (hash(eventIndex, poseSeed) < chance) {
      to = 'C';
      followNext = true;
      const firstExit = windowAt(eventIndex + 2);
      // Keep the first exit in its usual slot and give the partner the same transition length.
      pair = {
        episode: { start, end: firstExit.end + pairedExitDelay },
        finalEvent: eventIndex + 3,
        finalStart: firstExit.start + pairedExitDelay,
        returnPose: alternate,
      };
    } else {
      to = alternate;
    }

    if (to !== 'C') lastNormal[hand] = to;
    poses[hand] = to;
    events.push({
      hand, from, to,
      start: pairedExit?.finalStart ?? start,
      end: pairedExit?.episode.end ?? end,
      episode: from === 'C' || to === 'C' ? pair?.episode : undefined,
    });
  }

  function eventAt(seconds: number) {
    while (!events.length || events[events.length - 1].start <= seconds) plan(events.length);

    let first = 0;
    let last = events.length - 1;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (events[middle].start <= seconds) first = middle + 1;
      else last = middle;
    }
    return first - 1;
  }

  const framesAt = (seconds: number): HandPair<Frame> => {
    const eventIndex = eventAt(seconds);

    const frame = (hand: 0 | 1): Frame => {
      const latest = events[eventIndex];
      const event = latest?.hand === hand ? latest : events[eventIndex - 1];
      if (!event) return initial;
      const { from, to, start, end } = event;
      if (seconds < end) {
        return { from, to, mix: smooth(start, end, seconds) };
      }
      return { from: to, to, mix: 0 };
    };

    return [frame(0), frame(1)];
  };

  return Object.assign(framesAt, {
    episodeAt(seconds: number) {
      return events[eventAt(seconds)]?.episode;
    },
  });
}
