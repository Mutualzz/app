import { RNNoiseNode, rnnoise_loadAssets } from "simple-rnnoise-wasm";
import workletUrl from "simple-rnnoise-wasm/rnnoise.worklet.js?url";
import wasmUrl from "simple-rnnoise-wasm/rnnoise.wasm?url";
import { createDeepFilterNode, type DeepFilterHandle } from "./deepFilter";

const RNNOISE_SAMPLE_RATE = 48000;

export interface MicProcessHandle {
  processedTrack: MediaStreamTrack;
  micGainNode: GainNode;
  audioContext: AudioContext;
  dispose: () => void;
  usedRnnoise: boolean;
  usedDeepFilter: boolean;
}

export interface MicProcessOptions {
  useRnnoise: boolean;
  highQuality?: boolean;
  gain: number;
  onDeepFilterFallback?: (reason: string) => void;
}

let assetsPromise: Promise<ReturnType<typeof rnnoise_loadAssets>> | null =
  null;
let loggedRegisterFailure = false;

async function loadRnnoiseAssets() {
  if (!assetsPromise) {
    assetsPromise = (async () => {
      const wasmResponse = await fetch(wasmUrl);
      if (!wasmResponse.ok) {
        throw new Error(`Failed to fetch RNNoise WASM (${wasmResponse.status})`);
      }
      const wasmBytes = await wasmResponse.arrayBuffer();
      return rnnoise_loadAssets({
        scriptSrc: workletUrl,
        moduleSrc: wasmBytes
      });
    })().catch((err) => {
      assetsPromise = null;
      throw err;
    });
  }
  return assetsPromise;
}

export function warmRnnoiseAssets(): Promise<void> {
  try {
    return loadRnnoiseAssets().then(
      () => undefined,
      () => undefined,
    );
  } catch {
    return Promise.resolve();
  }
}

async function ensureRnnoiseRegistered(audioContext: AudioContext) {
  const assets = await loadRnnoiseAssets();
  await RNNoiseNode.register(audioContext, assets);
}

export function createMicAudioContext(): AudioContext {
  return new AudioContext({ sampleRate: RNNOISE_SAMPLE_RATE });
}

export async function createMicProcessedTrack(
  audioContext: AudioContext,
  rawTrack: MediaStreamTrack,
  options: MicProcessOptions
): Promise<MicProcessHandle> {
  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  const source = audioContext.createMediaStreamSource(
    new MediaStream([rawTrack])
  );
  const micGain = audioContext.createGain();
  micGain.gain.value = options.gain;
  const destination = audioContext.createMediaStreamDestination();

  let rnnoise: RNNoiseNode | null = null;
  let deepFilter: DeepFilterHandle | null = null;
  let usedRnnoise = false;

  if (options.useRnnoise && options.highQuality) {
    try {
      deepFilter = await createDeepFilterNode(audioContext, {
        onFallback: options.onDeepFilterFallback
      });
      source.connect(deepFilter.node);
      deepFilter.node.connect(micGain);
      usedRnnoise = true;
    } catch (error) {
      console.warn("[deepfilter] failed to initialize; using RNNoise", error);
      deepFilter = null;
    }
  }

  if (options.useRnnoise && !deepFilter) {
    try {
      await ensureRnnoiseRegistered(audioContext);
      rnnoise = new RNNoiseNode(audioContext);
      source.connect(rnnoise);
      rnnoise.connect(micGain);
      usedRnnoise = true;
    } catch (err) {
      if (!loggedRegisterFailure) {
        loggedRegisterFailure = true;
        console.warn("[rnnoise] failed to initialize; using browser NS", err);
      }
      rnnoise = null;
      usedRnnoise = false;
      source.connect(micGain);
    }
  } else if (!deepFilter) {
    source.connect(micGain);
  }

  micGain.connect(destination);

  const [processedTrack] = destination.stream.getAudioTracks();
  if (!processedTrack) {
    try {
      source.disconnect();
    } catch {
    // ignore
}
    try {
      rnnoise?.disconnect();
    } catch {
    // ignore
}
    deepFilter?.dispose();
    try {
      micGain.disconnect();
    } catch {
    // ignore
}
    throw new Error("Mic processing destination produced no audio track");
  }

  return {
    processedTrack,
    micGainNode: micGain,
    audioContext,
    usedRnnoise,
    usedDeepFilter: deepFilter !== null,
    dispose: () => {
      try {
        source.disconnect();
      } catch {
    // ignore
}
      try {
        rnnoise?.disconnect();
      } catch {
    // ignore
}
      deepFilter?.dispose();
      try {
        micGain.disconnect();
      } catch {
    // ignore
}
      try {
        processedTrack.stop();
      } catch {
    // ignore
}
    }
  };
}

export async function createRnnoiseFilteredTrack(
  audioContext: AudioContext,
  rawTrack: MediaStreamTrack
): Promise<{
  processedTrack: MediaStreamTrack;
  dispose: () => void;
  usedRnnoise: boolean;
}> {
  try {
    const handle = await createMicProcessedTrack(audioContext, rawTrack, {
      useRnnoise: true,
      gain: 1
    });
    return {
      processedTrack: handle.processedTrack,
      usedRnnoise: handle.usedRnnoise,
      dispose: handle.dispose
    };
  } catch (err) {
    if (!loggedRegisterFailure) {
      loggedRegisterFailure = true;
      console.warn("[rnnoise] failed to initialize; using browser NS", err);
    }
    return {
      processedTrack: rawTrack,
      usedRnnoise: false,
      dispose() {
        return;
      },
    };
  }
}
