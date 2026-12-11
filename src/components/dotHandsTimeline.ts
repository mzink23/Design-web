export type Pose = 'A' | 'B' | 'C';
export type HandPair<T> = readonly [T, T];

export const duration = 20;

const windows = [
  { hand: 1, start: 2.4, end: 4 },
  { hand: 0, start: 6.2, end: 7.8 },
  { hand: 1, start: 10.4, end: 12 },
  { hand: 0, start: 14.6, end: 16.2 },
] as const;
export const poseBlendDuration = windows[0].end - windows[0].start;
const chance = .1;
const poseSeed = 23;
const pairedDelay = 2;

type Transition = { from: Pose; to: Pose };
export type PoseFrame = Transition & { mix: number };
type PoseCEpisode = { start: number; end: number };
type EventWindow = ReturnType<typeof windowAt>;
type ScheduledTransition = Transition & EventWindow & { episode?: PoseCEpisode };
type PairedWindow = { eventIndex: number; start: number; end: number };
type PoseCPair = {
  episode: PoseCEpisode;
  entry: PairedWindow;
  exit: PairedWindow;
  returnPose: 'A' | 'B';
};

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
  let pair: PoseCPair | undefined;

  function plan(eventIndex: number) {
    const { hand, start, end } = windowAt(eventIndex);
    const from = poses[hand];
    const alternate = lastNormal[hand] === 'A' ? 'B' : 'A';
    const pairedEntry = pair?.entry.eventIndex === eventIndex ? pair.entry : undefined;
    const pairedExit = pair?.exit.eventIndex === eventIndex ? pair : undefined;
    const pairedWindow = pairedEntry ?? pairedExit?.exit;
    let to: Pose;

    if (from === 'C') {
      // The lead hand alternates from its last normal pose and the partner follows the same pose.
      to = pairedExit?.returnPose ?? alternate;
    } else if (pairedEntry) {
      to = 'C';
    } else if (hash(eventIndex, poseSeed) < chance) {
      to = 'C';
      const firstExit = windowAt(eventIndex + 2);
      const secondExitEnd = firstExit.end + pairedDelay;
      // Leave the lead hand in its usual slots and move only the partner's transitions.
      pair = {
        episode: { start, end: secondExitEnd },
        entry: { eventIndex: eventIndex + 1, start: start + pairedDelay, end: end + pairedDelay },
        exit: { eventIndex: eventIndex + 3, start: firstExit.start + pairedDelay, end: secondExitEnd },
        returnPose: alternate,
      };
    } else {
      to = alternate;
    }

    if (to !== 'C') lastNormal[hand] = to;
    poses[hand] = to;
    events.push({
      hand, from, to,
      start: pairedWindow?.start ?? start,
      end: pairedWindow?.end ?? end,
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

  const framesAt = (seconds: number): HandPair<PoseFrame> => {
    const eventIndex = eventAt(seconds);

    const frame = (hand: 0 | 1): PoseFrame => {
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
    nextSharedNormalTime(seconds: number) {
      let time = seconds;
      for (;;) {
        const [left, right] = framesAt(time);
        if (left.to !== 'C' && left.from === left.to && right.from === left.to && right.to === left.to) return time;
        const index = eventAt(time);
        const current = events[index];
        time = current && current.end > time ? current.end : events[index + 1].end;
      }
    },
  });
}
