import { getSpotifyTrackId } from "@mutualzz/validators";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  onLink: (spotifyUrl: string) => void;
}

export const ProfileSpotifyLinkInput = ({ onLink }: Props) => {
  const { t } = useTranslation("settings");
  const [value, setValue] = useState("");
  const trimmed = value.trim();
  const invalid = trimmed.length > 0 && !getSpotifyTrackId(trimmed);

  return (
    <Stack direction="column" spacing={0.5}>
      <Input
        value={value}
        placeholder={t("profile.inspector.spotifyLink")}
        color={invalid ? "danger" : undefined}
        onChange={(event) => {
          const nextValue = event.target.value;
          setValue(nextValue);
          const trackId = getSpotifyTrackId(nextValue);
          if (trackId) onLink(`https://open.spotify.com/track/${trackId}`);
        }}
      />
      {invalid && (
        <Typography level="body-xs" color="danger">
          {t("profile.inspector.spotifyLinkInvalid")}
        </Typography>
      )}
    </Stack>
  );
};
