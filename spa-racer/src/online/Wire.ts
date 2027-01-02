/** The same storage that keeps the careers passes live messages on. The key only lets one talk in a room; whoever knows its code is in it. */
const RELAY = 'wss://c--6f10b0a5-6ab3-49b8-a390-51dafd079cc8-prod.lovable.cloud/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_ow2GeOBQMM5qJmsXJaWn5A_23JL1ZPY';
/** Seconds between two signs of life, and before the first new try; every next one takes twice as long, up to the last. */
const BEAT = 20;
const AGAIN = [1, 8] as const;
/** Seconds in which a sign of life has to be answered. */
const ANSWER = 5;

export interface WireEvents {
  /** Connected, or connected again. */
  open(): void;
  message(event: string, payload: unknown): void;
  /** The connection broke: it is tried again by itself. */
  lost(): void;
}

export interface Wire {
  /** What is sent while there is no connection is gone: everything that matters is said again. */
  send(event: string, payload: object): void;
  close(): void;
}

export type Dial = (room: string, events: WireEvents) => Wire;

interface Frame {
  event?: unknown;
  ref?: unknown;
  payload?: { status?: unknown; event?: unknown; payload?: unknown };
}

/** A line to everybody in the same room, that comes back by itself after a tunnel or a phone call. */
export const dial: Dial = (room, events) => {
  const topic = `realtime:${room}`;
  let socket: WebSocket | null = null;
  let joined = false;
  let over = false;
  let wait: number = AGAIN[0];
  let beat: ReturnType<typeof setInterval> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let proof: ReturnType<typeof setTimeout> | undefined;
  const say = (event: string, payload: object, ref: string, on = topic): void => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ topic: on, event, payload, ref, join_ref: '1' }));
  };
  const drop = (): void => {
    const old = socket;
    if (over || !old) return;
    clearInterval(beat);
    clearTimeout(proof);
    socket = null;
    joined = false;
    old.close();
    events.lost();
    retry = setTimeout(connect, wait * 1000);
    wait = Math.min(AGAIN[1], wait * 2);
  };
  /** A phone that was away for a while has a line that looks open and is dead: no answer, no line. */
  const probe = (): void => {
    if (!joined) return;
    say('heartbeat', {}, 'beat', 'phoenix');
    clearTimeout(proof);
    proof = setTimeout(drop, ANSWER * 1000);
  };
  const look = (): void => {
    if (!document.hidden) probe();
  };
  const connect = (): void => {
    const own = (socket = new WebSocket(RELAY));
    own.onopen = () => {
      say('phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, '1');
      beat = setInterval(probe, BEAT * 1000);
    };
    own.onmessage = ({ data }) => {
      if (over || socket !== own) return;
      clearTimeout(proof);
      let frame: Frame;
      try {
        frame = JSON.parse(String(data)) as Frame;
      } catch {
        // Not for us.
        return;
      }
      if (frame.event === 'phx_reply' && frame.ref === '1') {
        if (frame.payload?.status !== 'ok') {
          drop();
          return;
        }
        joined = true;
        wait = AGAIN[0];
        events.open();
      } else if (frame.event === 'broadcast' && typeof frame.payload?.event === 'string') events.message(frame.payload.event, frame.payload.payload);
      else if (frame.event === 'phx_error' || frame.event === 'phx_close') drop();
    };
    own.onclose = () => {
      if (socket === own) drop();
    };
  };
  document.addEventListener('visibilitychange', look);
  connect();
  return {
    send: (event, payload) => {
      if (joined) say('broadcast', { type: 'broadcast', event, payload }, '2');
    },
    close: () => {
      over = true;
      clearInterval(beat);
      clearTimeout(retry);
      clearTimeout(proof);
      document.removeEventListener('visibilitychange', look);
      socket?.close();
    },
  };
};
