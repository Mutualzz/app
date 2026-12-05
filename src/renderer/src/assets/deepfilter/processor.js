const DEEPFILTER_SAMPLE_RATE = 48000;
const QUEUE_CAPACITY = 4096;
const MEASURE_WINDOW_FRAMES = 100;
const OVERLOAD_AVERAGE_MS = 5;
const OVERLOAD_SLOW_WINDOWS = 2;
const OVERLOAD_RECENT_WINDOWS = 5;
const freeStates = [];
const now =
  typeof performance !== "undefined" && typeof performance.now === "function"
    ? () => performance.now()
    : () => Date.now();

class DeepFilterProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.state = null;
    this.disposed = false;
    this.inputFill = 0;
    this.queue = new Float32Array(QUEUE_CAPACITY);
    this.queueRead = 0;
    this.queueWrite = 0;
    this.queueLength = 0;
    this.windowFrames = 0;
    this.windowTime = 0;
    this.windowsMeasured = 0;
    this.recentSlowWindows = new Uint8Array(OVERLOAD_RECENT_WINDOWS);
    this.slowWindows = 0;
    this.overloadReported = false;
    this.port.onmessage = (event) => this.handleMessage(event.data);

    try {
      if (sampleRate !== DEEPFILTER_SAMPLE_RATE) {
        throw new Error(
          `DeepFilterNet needs ${DEEPFILTER_SAMPLE_RATE} Hz, got ${sampleRate} Hz`
        );
      }
      const { wasmModule, modelBytes, attenuationLimit } =
        options.processorOptions;
      wasm_bindgen.initSync(wasmModule);
      this.state =
        freeStates.pop() ??
        wasm_bindgen.df_create(new Uint8Array(modelBytes), attenuationLimit);
      wasm_bindgen.df_set_atten_lim(this.state, attenuationLimit);
      this.frameLength = wasm_bindgen.df_get_frame_length(this.state);
      this.inputFrame = new Float32Array(this.frameLength);
      this.pushToQueue(new Float32Array(this.frameLength));
      this.port.postMessage({ type: "ready", frameLength: this.frameLength });
    } catch (error) {
      this.state = null;
      this.port.postMessage({ type: "error", message: String(error) });
    }
  }

  handleMessage(message) {
    if (message?.type === "dispose") {
      if (this.state !== null) freeStates.push(this.state);
      this.state = null;
      this.disposed = true;
    } else if (message?.type === "attenuationLimit" && this.state !== null) {
      wasm_bindgen.df_set_atten_lim(this.state, message.value);
    }
  }

  pushToQueue(samples) {
    for (let i = 0; i < samples.length; i++) {
      this.queue[this.queueWrite] = samples[i];
      this.queueWrite = (this.queueWrite + 1) % QUEUE_CAPACITY;
    }
    this.queueLength += samples.length;
  }

  pullFromQueue(outputChannel) {
    const available = Math.min(outputChannel.length, this.queueLength);
    for (let i = 0; i < available; i++) {
      outputChannel[i] = this.queue[this.queueRead];
      this.queueRead = (this.queueRead + 1) % QUEUE_CAPACITY;
    }
    outputChannel.fill(0, available);
    this.queueLength -= available;
  }

  feedInput(inputChannel, quantumLength) {
    for (let i = 0; i < quantumLength; i++) {
      this.inputFrame[this.inputFill] = inputChannel ? inputChannel[i] : 0;
      this.inputFill++;
      if (this.inputFill === this.frameLength) {
        const startedAt = now();
        const cleaned = wasm_bindgen.df_process_frame(
          this.state,
          this.inputFrame
        );
        this.measureFrame(now() - startedAt);
        this.pushToQueue(cleaned);
        this.inputFill = 0;
      }
    }
  }

  measureFrame(elapsedMs) {
    this.windowTime += elapsedMs;
    this.windowFrames++;
    if (this.windowFrames < MEASURE_WINDOW_FRAMES) return;

    const averageMs = this.windowTime / this.windowFrames;
    this.windowTime = 0;
    this.windowFrames = 0;
    this.windowsMeasured++;
    if (this.windowsMeasured === 1) return;

    const slot = this.windowsMeasured % OVERLOAD_RECENT_WINDOWS;
    const isSlow = averageMs > OVERLOAD_AVERAGE_MS ? 1 : 0;
    this.slowWindows += isSlow - this.recentSlowWindows[slot];
    this.recentSlowWindows[slot] = isSlow;
    if (this.slowWindows >= OVERLOAD_SLOW_WINDOWS && !this.overloadReported) {
      this.overloadReported = true;
      this.port.postMessage({ type: "overload", averageMs });
    }
  }

  process(inputs, outputs) {
    if (this.disposed) return false;

    const inputChannel = inputs[0]?.[0];
    const outputChannel = outputs[0]?.[0];
    if (!outputChannel) return true;

    if (this.state === null) {
      if (inputChannel) outputChannel.set(inputChannel);
      else outputChannel.fill(0);
      return true;
    }

    try {
      this.feedInput(inputChannel, outputChannel.length);
      this.pullFromQueue(outputChannel);
    } catch (error) {
      this.state = null;
      this.port.postMessage({ type: "error", message: String(error) });
      if (inputChannel) outputChannel.set(inputChannel);
    }
    return true;
  }
}

registerProcessor("deepfilter", DeepFilterProcessor);
