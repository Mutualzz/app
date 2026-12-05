import workletUrl from "@assets/deepfilter/deepFilter.worklet.js?url";
import wasmUrl from "@assets/deepfilter/df_bg.wasm?url";
import modelUrl from "@assets/deepfilter/deepfilternet3-model.bin?url";

const READY_TIMEOUT_MS = 15000;
const NO_ATTENUATION_LIMIT = 100;
const GZIP_MAGIC = [0x1f, 0x8b];

interface DeepFilterAssets {
  wasmModule: WebAssembly.Module;
  modelBytes: ArrayBuffer;
}

export interface DeepFilterHandle {
  node: AudioWorkletNode;
  setAttenuationLimit: (decibels: number) => void;
  dispose: () => void;
}

let assetsPromise: Promise<DeepFilterAssets> | null = null;
const registeredContexts = new WeakMap<BaseAudioContext, Promise<void>>();

async function fetchBytes(url: string, label: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch DeepFilterNet ${label} (${response.status})`
    );
  }
  return response.arrayBuffer();
}

function assertGzip(bytes: ArrayBuffer) {
  const header = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  if (header[0] !== GZIP_MAGIC[0] || header[1] !== GZIP_MAGIC[1]) {
    throw new Error(
      "DeepFilterNet model is not a gzip archive (was it decompressed in transit?)"
    );
  }
}

function loadDeepFilterAssets(): Promise<DeepFilterAssets> {
  if (!assetsPromise) {
    assetsPromise = Promise.all([
      fetchBytes(wasmUrl, "WASM").then((bytes) => WebAssembly.compile(bytes)),
      fetchBytes(modelUrl, "model").then((bytes) => {
        assertGzip(bytes);
        return bytes;
      })
    ])
      .then(([wasmModule, modelBytes]) => ({ wasmModule, modelBytes }))
      .catch((error) => {
        assetsPromise = null;
        throw error;
      });
  }
  return assetsPromise;
}

export function warmDeepFilterAssets(): Promise<void> {
  return loadDeepFilterAssets().then(
    () => undefined,
    () => undefined
  );
}

function registerWorklet(audioContext: BaseAudioContext): Promise<void> {
  let registration = registeredContexts.get(audioContext);
  if (!registration) {
    registration = audioContext.audioWorklet
      .addModule(workletUrl)
      .catch((error) => {
        registeredContexts.delete(audioContext);
        throw error;
      });
    registeredContexts.set(audioContext, registration);
  }
  return registration;
}

function waitForReady(node: AudioWorkletNode): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("DeepFilterNet did not start in time"));
    }, READY_TIMEOUT_MS);

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "ready") {
        cleanup();
        resolve();
      } else if (event.data?.type === "error") {
        cleanup();
        reject(new Error(event.data.message));
      }
    };

    const handleProcessorError = () => {
      cleanup();
      reject(new Error("DeepFilterNet processor crashed"));
    };

    const cleanup = () => {
      clearTimeout(timeout);
      node.port.removeEventListener("message", handleMessage);
      node.removeEventListener("processorerror", handleProcessorError);
    };

    node.port.addEventListener("message", handleMessage);
    node.addEventListener("processorerror", handleProcessorError);
    node.port.start();
  });
}

export async function createDeepFilterNode(
  audioContext: AudioContext,
  options: {
    attenuationLimit?: number;
    onFallback?: (reason: string) => void;
  } = {}
): Promise<DeepFilterHandle> {
  const attenuationLimit = options.attenuationLimit ?? NO_ATTENUATION_LIMIT;
  const [{ wasmModule, modelBytes }] = await Promise.all([
    loadDeepFilterAssets(),
    registerWorklet(audioContext)
  ]);

  const node = new AudioWorkletNode(audioContext, "deepfilter", {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: "explicit",
    processorOptions: { wasmModule, modelBytes, attenuationLimit }
  });

  const dispose = () => {
    node.port.postMessage({ type: "dispose" });
    node.disconnect();
    node.port.close();
  };

  try {
    await waitForReady(node);
  } catch (error) {
    dispose();
    throw error;
  }

  node.port.addEventListener("message", (event: MessageEvent) => {
    if (event.data?.type === "overload") {
      options.onFallback?.(
        `too slow (${event.data.averageMs.toFixed(1)} ms per frame)`
      );
    } else if (event.data?.type === "error") {
      options.onFallback?.(event.data.message);
    }
  });

  return {
    node,
    setAttenuationLimit: (decibels) =>
      node.port.postMessage({ type: "attenuationLimit", value: decibels }),
    dispose
  };
}
