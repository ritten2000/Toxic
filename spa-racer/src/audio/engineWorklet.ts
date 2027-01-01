/** Runs the recorded engines on the audio thread, where a slow frame cannot interrupt them. */
import { GrainPlayer } from './GrainPlayer.ts';

declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare const sampleRate: number;
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void;

/** Output 0 is the player, output 1 the nearest opponent. */
const NOTES = ['player', 'rival'] as const;

class EngineProcessor extends AudioWorkletProcessor {
  static readonly parameterDescriptors = NOTES.map((name) => ({ name, defaultValue: 0, minValue: 0, maxValue: 2000, automationRate: 'k-rate' }));
  private players: GrainPlayer[] = [];

  constructor() {
    super();
    this.port.onmessage = (event: MessageEvent<{ samples: Float32Array; rate: number }>): void => {
      this.players = NOTES.map((_, i) => new GrainPlayer(event.data.samples, event.data.rate, 17 + i * 71, sampleRate));
    };
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][], parameters: Record<string, Float32Array>): boolean {
    for (let i = 0; i < this.players.length; i++) {
      const out = outputs[i]?.[0];
      if (out) this.players[i]!.render(out, parameters[NOTES[i]!]?.[0] ?? 0);
    }
    return true;
  }
}

registerProcessor('engine', EngineProcessor);
