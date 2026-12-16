import { Button } from "@components/Button";
import {
  ForumEmojiPicker,
  type ForumEmojiValue
} from "@components/Forum/ForumEmojiPicker";
import { IconButton } from "@components/IconButton";
import { InputWithLabel } from "@components/InputWithLabel";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { ExpressionType, type HttpException } from "@mutualzz/types";
import { Slider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  SOUND_MAX_BYTES,
  SOUND_MAX_DURATION_MS,
  sanitizeStickerName,
  sanitizeStickerNameInput
} from "@mutualzz/validators";
import { PlayIcon, StopIcon } from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type Props =
  | { file: File; space?: Space; sound?: undefined }
  | { sound: Expression; file?: undefined; space?: undefined };

interface Errors {
  name?: string;
  volume?: string;
  emojiId?: string;
  emojiName?: string;
  general?: string;
}

const NAME_MAX_LENGTH = 32;
const WAVEFORM_BARS = 96;
const WAVEFORM_HEIGHT = 72;
const OVERVIEW_HEIGHT = 32;
const ZOOM_VIEW_MS = 15_000;
const POSITION_STEP_MS = 100;
const TRIM_STEP_MS = 10;
const TRIM_MIN_GAP_MS = 100;
const WAVEFORM_MAX_BYTES = 20 * 1024 * 1024;

const formatSeconds = (milliseconds: number) =>
  (milliseconds / 1000).toFixed(2);

const waveformPeaks = (
  buffer: AudioBuffer,
  fromMs: number,
  toMs: number,
  bars: number
) => {
  const channel = buffer.getChannelData(0);
  const firstSample = Math.floor((fromMs / 1000) * buffer.sampleRate);
  const lastSample = Math.min(
    channel.length,
    Math.ceil((toMs / 1000) * buffer.sampleRate)
  );
  const samplesPerBar = Math.max(
    1,
    Math.floor((lastSample - firstSample) / bars)
  );
  const peaks: number[] = [];
  for (let bar = 0; bar < bars; bar++) {
    let peak = 0;
    const barStart = firstSample + bar * samplesPerBar;
    const barEnd = Math.min(barStart + samplesPerBar, lastSample);
    for (let i = barStart; i < barEnd; i++)
      peak = Math.max(peak, Math.abs(channel[i]));
    peaks.push(peak);
  }
  const loudest = Math.max(...peaks, 0.0001);
  return peaks.map((peak) => peak / loudest);
};

interface WaveformCanvasProps {
  peaks: number[];
  highlightFrom: number;
  highlightTo: number;
  height: number;
}

const WaveformCanvas = ({
  peaks,
  highlightFrom,
  highlightTo,
  height
}: WaveformCanvasProps) => {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || peaks.length === 0) return;

    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    canvas.width = width * ratio;
    canvas.height = height * ratio;

    const context = canvas.getContext("2d");
    if (!context) return;
    context.scale(ratio, ratio);
    context.clearRect(0, 0, width, height);

    const barWidth = width / peaks.length;
    peaks.forEach((peak, index) => {
      const position = (index + 0.5) / peaks.length;
      const selected = position >= highlightFrom && position <= highlightTo;
      const barHeight = Math.max(2, peak * (height - 4));
      context.fillStyle = selected
        ? theme.colors.primary
        : theme.typography.colors.muted;
      context.globalAlpha = selected ? 1 : 0.35;
      context.fillRect(
        index * barWidth + 1,
        (height - barHeight) / 2,
        Math.max(1, barWidth - 2),
        barHeight
      );
    });
  }, [peaks, highlightFrom, highlightTo, height, theme]);

  return <canvas ref={canvasRef} aria-hidden css={{ width: "100%", height }} />;
};

export const SoundEditor = observer(({ file, space, sound }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { closeModal } = useModal();

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const [name, setName] = useState(() =>
    sanitizeStickerName(
      sound ? sound.name : file.name.replace(/\.[^.]+$/, "")
    ).slice(0, NAME_MAX_LENGTH)
  );
  const [volume, setVolume] = useState(() => sound?.volume ?? 1);
  const [emoji, setEmoji] = useState<ForumEmojiValue | null>(() =>
    sound && (sound.emojiId || sound.emojiName)
      ? { emojiId: sound.emojiId, emojiName: sound.emojiName }
      : null
  );
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [viewStart, setViewStart] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [trim, setTrim] = useState<[number, number]>([0, 0]);
  const [playing, setPlaying] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const tooLarge = !!file && file.size > SOUND_MAX_BYTES;
  const selectedMs = trim[1] - trim[0];

  useEffect(() => {
    if (!file || tooLarge) return;
    let canceled = false;
    const url = URL.createObjectURL(file);
    setFileUrl(url);

    const applyDuration = (totalMs: number) => {
      setDurationMs(totalMs);
      setTrim([0, Math.min(totalMs, SOUND_MAX_DURATION_MS)]);
    };
    const failed = () => {
      if (!canceled) setErrors({ general: t("expressions.soundUnreadable") });
    };

    let context: AudioContext | null = null;
    let metadataAudio: HTMLAudioElement | null = null;

    if (file.size <= WAVEFORM_MAX_BYTES) {
      context = new AudioContext();
      audioContextRef.current = context;
      const decodingContext = context;
      file
        .arrayBuffer()
        .then((data) => decodingContext.decodeAudioData(data))
        .then((decoded) => {
          if (canceled) return;
          setAudioBuffer(decoded);
          applyDuration(Math.round(decoded.duration * 1000));
        })
        .catch(failed);
    } else {
      metadataAudio = new Audio();
      metadataAudio.preload = "metadata";
      metadataAudio.onloadedmetadata = () => {
        if (canceled || !metadataAudio) return;
        const seconds = metadataAudio.duration;
        if (!Number.isFinite(seconds) || seconds <= 0) failed();
        else applyDuration(Math.round(seconds * 1000));
      };
      metadataAudio.onerror = failed;
      metadataAudio.src = url;
    }

    return () => {
      canceled = true;
      sourceRef.current?.stop();
      if (context) void context.close();
      if (metadataAudio) metadataAudio.src = "";
      URL.revokeObjectURL(url);
    };
  }, [file, tooLarge, t]);

  useEffect(() => () => previewAudioRef.current?.pause(), []);

  const isZoomed = durationMs > ZOOM_VIEW_MS;
  const viewMin = isZoomed ? viewStart : 0;
  const viewMax = isZoomed ? viewStart + ZOOM_VIEW_MS : durationMs;

  const overviewPeaks = useMemo(
    () =>
      audioBuffer && isZoomed
        ? waveformPeaks(audioBuffer, 0, durationMs, WAVEFORM_BARS)
        : [],
    [audioBuffer, isZoomed, durationMs]
  );
  const detailPeaks = useMemo(
    () =>
      audioBuffer
        ? waveformPeaks(audioBuffer, viewMin, viewMax, WAVEFORM_BARS)
        : [],
    [audioBuffer, viewMin, viewMax]
  );

  const stopPreview = useCallback(() => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    sourceRef.current?.stop();
    sourceRef.current = null;
    previewAudioRef.current?.pause();
    previewAudioRef.current = null;
    setPlaying(false);
  }, []);

  const togglePreview = () => {
    if (playing) {
      stopPreview();
      return;
    }

    if (sound) {
      const audio = new Audio(sound.soundUrl);
      audio.volume = volume;
      audio.onended = () => setPlaying(false);
      previewAudioRef.current = audio;
      setPlaying(true);
      void audio.play().catch(() => setPlaying(false));
      return;
    }

    const context = audioContextRef.current;
    if (!context || !audioBuffer) {
      if (!fileUrl) return;
      const audio = new Audio(fileUrl);
      audio.volume = volume;
      audio.currentTime = trim[0] / 1000;
      audio.onended = () => stopPreview();
      previewAudioRef.current = audio;
      setPlaying(true);
      void audio
        .play()
        .then(() => {
          previewTimerRef.current = window.setTimeout(stopPreview, selectedMs);
        })
        .catch(() => setPlaying(false));
      return;
    }

    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = audioBuffer;
    gain.gain.value = volume;
    source.connect(gain).connect(context.destination);
    source.onended = () => {
      if (sourceRef.current === source) {
        sourceRef.current = null;
        setPlaying(false);
      }
    };
    sourceRef.current = source;
    setPlaying(true);
    void context.resume();
    source.start(0, trim[0] / 1000, selectedMs / 1000);
  };

  const handleTrimChange = (value: number | number[]) => {
    if (!Array.isArray(value)) return;
    const movedStart = value[0] !== trim[0];
    let [trimStart, trimEnd] = value;

    if (movedStart) {
      trimStart = Math.min(trimStart, trimEnd - TRIM_MIN_GAP_MS);
      if (trimEnd - trimStart > SOUND_MAX_DURATION_MS)
        trimEnd = trimStart + SOUND_MAX_DURATION_MS;
    } else {
      trimEnd = Math.max(trimEnd, trimStart + TRIM_MIN_GAP_MS);
      if (trimEnd - trimStart > SOUND_MAX_DURATION_MS)
        trimStart = trimEnd - SOUND_MAX_DURATION_MS;
    }

    trimStart = Math.max(viewMin, trimStart);
    trimEnd = Math.min(viewMax, trimEnd);
    if (trimStart === trim[0] && trimEnd === trim[1]) return;

    stopPreview();
    setTrim([trimStart, trimEnd]);
  };

  const handlePositionChange = (value: number | number[]) => {
    if (Array.isArray(value)) return;
    const shift = value - viewStart;
    if (shift === 0) return;
    stopPreview();
    setViewStart(value);
    setTrim([trim[0] + shift, trim[1] + shift]);
  };

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["save-sound", sound?.id ?? space?.id, file?.name],
    mutationFn: (data: FormData | Record<string, string | number | null>) =>
      data instanceof FormData
        ? app.rest.putFormData("/expressions", data)
        : app.rest.patch(`/expressions/${sound!.id}`, data),
    onSuccess: () => {
      stopPreview();
      closeModal();
    },
    onError: (error: HttpException) => {
      const fieldErrors: Errors = {};
      for (const fieldError of error.errors ?? [])
        fieldErrors[fieldError.path as keyof Errors] = fieldError.message;
      if (Object.keys(fieldErrors).length === 0)
        fieldErrors.general = error.message;
      setErrors(fieldErrors);
    }
  });

  const handleSave = () => {
    const finalName = sanitizeStickerName(name);
    if (finalName === "") {
      setErrors({ name: t("expressions.nameEmpty") });
      return;
    }

    const emojiId = emoji?.emojiId ?? null;
    const emojiName = emojiId ? null : (emoji?.emojiName ?? null);

    if (sound) {
      save({ name: finalName, volume, emojiId, emojiName });
      return;
    }

    if (!file) return;
    const formData = new FormData();
    formData.append("expression", file);
    formData.append("name", finalName);
    formData.append("type", ExpressionType.Sound.toString());
    formData.append("volume", volume.toString());
    if (space) formData.append("spaceId", space.id);
    if (emojiId) formData.append("emojiId", emojiId);
    if (emojiName) formData.append("emojiName", emojiName);
    if (trim[0] > 0 || trim[1] < durationMs) {
      formData.append("trimStartMs", Math.round(trim[0]).toString());
      formData.append("trimEndMs", Math.round(trim[1]).toString());
    }

    save(formData);
  };

  const canPreview = sound ? true : durationMs > 0;
  const ready = sound ? true : durationMs > 0 && !tooLarge;

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={8}
      direction="column"
      px={5}
      py={4}
      spacing={3}
      width={{ xs: "90vw", md: 560 }}
    >
      <Typography level="h5" fontWeight="bold">
        {sound
          ? t("expressions.editSoundTitle")
          : t("expressions.uploadSoundTitle")}
      </Typography>

      {!sound && durationMs > 0 && (
        <Stack direction="column" spacing={1}>
          {isZoomed && (
            <Stack direction="column" spacing={0.5}>
              {overviewPeaks.length > 0 && (
                <WaveformCanvas
                  peaks={overviewPeaks}
                  highlightFrom={trim[0] / durationMs}
                  highlightTo={trim[1] / durationMs}
                  height={OVERVIEW_HEIGHT}
                />
              )}
              <Slider
                min={0}
                max={durationMs - ZOOM_VIEW_MS}
                step={POSITION_STEP_MS}
                value={viewStart}
                onChange={(_, value) => handlePositionChange(value)}
                valueLabelDisplay="auto"
                valueLabelFormat={(value) => `${formatSeconds(value)} s`}
                getAriaLabel={() => t("expressions.trimPosition")}
              />
              <Typography level="body-xs" textColor="muted">
                {t("expressions.trimPositionHint")}
              </Typography>
            </Stack>
          )}
          {detailPeaks.length > 0 && (
            <WaveformCanvas
              peaks={detailPeaks}
              highlightFrom={(trim[0] - viewMin) / (viewMax - viewMin)}
              highlightTo={(trim[1] - viewMin) / (viewMax - viewMin)}
              height={WAVEFORM_HEIGHT}
            />
          )}
          <Slider
            min={viewMin}
            max={viewMax}
            step={TRIM_STEP_MS}
            value={trim}
            disableSwap
            onChange={(_, value) => handleTrimChange(value)}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${formatSeconds(value)} s`}
            getAriaLabel={(index) =>
              index === 0
                ? t("expressions.trimStart")
                : t("expressions.trimEnd")
            }
          />
          <Typography level="body-xs" textColor="muted">
            {durationMs > SOUND_MAX_DURATION_MS
              ? t("expressions.trimHint", {
                  seconds: SOUND_MAX_DURATION_MS / 1000
                })
              : null}{" "}
            {t("expressions.trimSelection", {
              start: formatSeconds(trim[0]),
              end: formatSeconds(trim[1]),
              length: formatSeconds(selectedMs)
            })}
          </Typography>
        </Stack>
      )}

      <InputWithLabel
        name="name"
        type="text"
        label={t("expressions.soundName")}
        placeholder={t("expressions.soundNamePlaceholder")}
        value={name}
        apiError={errors.name}
        onChange={(event) =>
          setName(
            sanitizeStickerNameInput(event.target.value).slice(
              0,
              NAME_MAX_LENGTH
            )
          )
        }
      />

      <Stack direction="column" spacing={0.5}>
        <Typography fontWeight={500} level="body-md">
          {t("expressions.soundVolume")}
        </Typography>
        <Stack direction="row" alignItems="center" spacing={3}>
          <Tooltip
            content={
              playing
                ? t("expressions.stopPreview")
                : t("expressions.playPreview")
            }
          >
            <IconButton
              aria-label={
                playing
                  ? t("expressions.stopPreview")
                  : t("expressions.playPreview")
              }
              disabled={!canPreview}
              onClick={togglePreview}
            >
              {playing ? (
                <StopIcon weight="fill" />
              ) : (
                <PlayIcon weight="fill" />
              )}
            </IconButton>
          </Tooltip>
          <Slider
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(_, value) => {
              if (Array.isArray(value)) return;
              setVolume(value);
              if (previewAudioRef.current)
                previewAudioRef.current.volume = value;
            }}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${Math.round(value * 100)}%`}
            getAriaLabel={() => t("expressions.soundVolume")}
          />
        </Stack>
      </Stack>

      <Stack direction="column" spacing={0.5}>
        <Typography fontWeight={500} level="body-md">
          {t("expressions.soundEmoji")}
        </Typography>
        <Stack direction="row" alignItems="center" spacing={2}>
          <ForumEmojiPicker
            customEmojiFilter={() => true}
            value={emoji}
            label={t("expressions.soundEmoji")}
            onChange={setEmoji}
          />
          <Typography level="body-sm" textColor="muted">
            {t("expressions.soundEmojiHint")}
          </Typography>
        </Stack>
        {(errors.emojiId || errors.emojiName) && (
          <Typography level="body-sm" color="danger">
            {errors.emojiId ?? errors.emojiName}
          </Typography>
        )}
      </Stack>

      {!sound && (
        <Typography level="body-xs" textColor="muted">
          {t("expressions.soundFormats")}
        </Typography>
      )}

      {(tooLarge || errors.general) && (
        <Typography level="body-sm" color="danger">
          {tooLarge ? t("expressions.soundTooLarge") : errors.general}
        </Typography>
      )}

      <Stack direction="row" spacing={2} justifyContent="flex-end">
        <Button
          variant="plain"
          onClick={() => {
            stopPreview();
            closeModal();
          }}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="primary"
          disabled={isPending || !ready}
          onClick={handleSave}
        >
          {isPending
            ? t("expressions.saving")
            : sound
              ? t("expressions.save")
              : t("expressions.upload")}
        </Button>
      </Stack>
    </Paper>
  );
});
