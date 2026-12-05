import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { createMicProcessedTrack } from "@utils/rnnoiseFilter";
import { voiceVolumeToGain } from "@utils/voiceSettings.utils";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

const LEVEL_DECAY = 0.9;

type SinkAudioContext = AudioContext & {
  setSinkId: (deviceId: string) => Promise<void>;
};

async function openMicrophone(
  baseConstraints: MediaTrackConstraints,
  deviceId: string | null
): Promise<MediaStream> {
  const attempts: MediaTrackConstraints[] = deviceId
    ? [
        { ...baseConstraints, deviceId: { exact: deviceId } },
        { ...baseConstraints, deviceId: { ideal: deviceId } },
        baseConstraints
      ]
    : [baseConstraints];

  let lastError: unknown = null;
  for (const audio of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio,
        video: false
      });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function applyOutputDevice(
  audioContext: AudioContext,
  deviceId: string | null
) {
  if (!deviceId || !("setSinkId" in audioContext)) return;
  await (audioContext as SinkAudioContext)
    .setSinkId(deviceId)
    .catch(() => undefined);
}

export const VoiceMicTest = observer(() => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const app = useAppStore();
  const settings = app.settings;
  const voice = app.voice;
  const [testing, setTesting] = useState(false);
  const [level, setLevel] = useState(0);
  const cleanupRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number | null>(null);
  const testingRef = useRef(false);
  const runIdRef = useRef(0);
  const monitorGainRef = useRef<GainNode | null>(null);
  const monitorAudioContextRef = useRef<AudioContext | null>(null);
  const smoothedLevelRef = useRef(0);

  const stop = () => {
    runIdRef.current++;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    cleanupRef.current?.();
    cleanupRef.current = null;
    monitorGainRef.current = null;
    monitorAudioContextRef.current = null;
    testingRef.current = false;
    smoothedLevelRef.current = 0;
    setLevel(0);
    setTesting(false);
    voice.endMicTestIsolation();
  };

  useEffect(() => () => stop(), []);

  useEffect(() => {
    if (!testingRef.current) return;
    void start();
  }, [
    voice.currentInputDeviceId,
    settings?.noiseSuppression,
    settings?.noiseSuppressionQuality
  ]);

  useEffect(() => {
    const audioContext = monitorAudioContextRef.current;
    if (!audioContext) return;
    void applyOutputDevice(audioContext, voice.currentOutputDeviceId);
  }, [voice.currentOutputDeviceId]);

  useEffect(() => {
    if (!monitorGainRef.current || !settings) return;
    monitorGainRef.current.gain.value = voiceVolumeToGain(
      settings.microphoneVolume
    );
  }, [settings?.microphoneVolume]);

  const start = async () => {
    if (!settings) return;
    stop();
    const runId = runIdRef.current;
    const isStale = () => runIdRef.current !== runId;
    testingRef.current = true;
    setTesting(true);
    voice.beginMicTestIsolation();
    try {
      const wantNs = settings.noiseSuppression;
      const wantDeepFilter = wantNs && voice.wantsHighQualityNoiseSuppression;
      const constraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: !wantNs,
        autoGainControl: true,
        channelCount: 1
      };
      const stream = await openMicrophone(
        constraints,
        voice.currentInputDeviceId
      );
      if (isStale()) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const [rawTrack] = stream.getAudioTracks();
      if (!rawTrack) {
        stream.getTracks().forEach((track) => track.stop());
        testingRef.current = false;
        setTesting(false);
        voice.endMicTestIsolation();
        return;
      }

      const audioContext = new AudioContext({ sampleRate: 48000 });
      const handle = await createMicProcessedTrack(audioContext, rawTrack, {
        useRnnoise: wantNs,
        highQuality: wantDeepFilter,
        gain: voiceVolumeToGain(settings.microphoneVolume),
        onDeepFilterFallback: (reason) => voice.handleDeepFilterFallback(reason)
      });

      if (isStale()) {
        handle.dispose();
        stream.getTracks().forEach((track) => track.stop());
        void audioContext.close().catch(() => {
          return;
        });
        return;
      }

      if (wantDeepFilter && !handle.usedDeepFilter) {
        voice.handleDeepFilterFallback("failed to start");
      }

      if (wantNs && !handle.usedRnnoise) {
        try {
          await rawTrack.applyConstraints({
            noiseSuppression: true,
            autoGainControl: true
          });
        } catch {
          // ignore
        }
      }

      monitorGainRef.current = handle.micGainNode;
      const meterStream = new MediaStream([handle.processedTrack]);
      const source = audioContext.createMediaStreamSource(meterStream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      source.connect(audioContext.destination);
      const data = new Uint8Array(analyser.fftSize);

      const appliedOutputDeviceId = voice.currentOutputDeviceId;
      await applyOutputDevice(audioContext, appliedOutputDeviceId);

      if (isStale()) {
        source.disconnect();
        handle.dispose();
        stream.getTracks().forEach((track) => track.stop());
        void audioContext.close().catch(() => {
          return;
        });
        return;
      }

      monitorAudioContextRef.current = audioContext;
      if (voice.currentOutputDeviceId !== appliedOutputDeviceId) {
        void applyOutputDevice(audioContext, voice.currentOutputDeviceId);
      }

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const sample = (data[i] - 128) / 128;
          sum += sample * sample;
        }
        const rms = Math.sqrt(sum / data.length);
        const targetLevel = Math.min(1, rms * 4);
        const previousLevel = smoothedLevelRef.current;
        smoothedLevelRef.current =
          targetLevel > previousLevel
            ? targetLevel
            : previousLevel * LEVEL_DECAY + targetLevel * (1 - LEVEL_DECAY);
        setLevel(smoothedLevelRef.current);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      cleanupRef.current = () => {
        try {
          source.disconnect();
        } catch {
          // ignore
        }
        handle.dispose();
        stream.getTracks().forEach((track) => track.stop());
        void audioContext.close().catch(() => {
          return;
        });
      };
    } catch {
      if (isStale()) return;
      testingRef.current = false;
      setTesting(false);
      voice.endMicTestIsolation();
    }
  };

  if (!settings) return null;

  return (
    <Stack direction="column" spacing={2} width="100%">
      <Typography level="body-sm" textColor="muted">
        {t("voice.micTest")}
      </Typography>
      <Stack direction="row" spacing={2} alignItems="center" width="100%">
        <Button
          variant="soft"
          color="neutral"
          onClick={() => {
            if (testing) stop();
            else void start();
          }}
          css={{ alignSelf: "center", minWidth: "5.5rem", flexShrink: 0 }}
        >
          {testing ? t("voice.micTestStop") : t("voice.micTestStart")}
        </Button>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            height: 10,
            borderRadius: 999,
            backgroundColor: `${theme.typography.colors.muted}33`,
            overflow: "hidden"
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 999,
              background: `linear-gradient(90deg, ${theme.colors.success} 0%, ${theme.colors.success} 65%, ${theme.colors.warning} 100%)`,
              clipPath: `inset(0 ${(1 - (testing ? level : 0)) * 100}% 0 0 round 999px)`
            }}
          />
        </div>
      </Stack>
      <Typography level="body-xs" textColor="muted">
        {testing ? t("voice.micTestListeningHint") : t("voice.micTestHint")}
      </Typography>
    </Stack>
  );
});
