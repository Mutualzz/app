import { AppleMusicAttribution } from "@components/Profile/shared/AppleMusicAttribution";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import {
  ProfileMusicSearch,
  TrackArtwork
} from "@components/Profile/editor/ProfileMusicSearch";
import type {
  APIProfileBlock,
  APIProfileMusicSearchTrack,
  ProfileMusicBlock
} from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  block: ProfileMusicBlock;
  updateBlock: (patch: Partial<APIProfileBlock>) => void;
}

export const ProfileBlockMusicPicker = observer(
  ({ block, updateBlock }: Props) => {
    const { t } = useTranslation("common");
    const { t: tSettings } = useTranslation("settings");

    const selectTrack = (track: APIProfileMusicSearchTrack) => {
      updateBlock({
        track,
        title: null,
        artists: null,
        image: null,
        previewUrl: null,
        trackUrl: null,
        spotifyUrl: null
      });
    };

    if (!block.track) return <ProfileMusicSearch onSelect={selectTrack} />;

    return (
      <Paper
        variant="soft"
        borderRadius={10}
        p={1.25}
        direction="column"
        spacing={1.25}
        width="100%"
      >
        <Stack direction="column" spacing={1} alignItems="center" width="100%">
          <TrackArtwork image={block.track.image} size={72} />
          <Stack
            direction="column"
            spacing={0.25}
            alignItems="center"
            width="100%"
            css={{ textAlign: "center" }}
          >
            <Typography level="body-sm" fontWeight={600}>
              {block.track.name}
            </Typography>
            {block.track.artists && (
              <Typography level="body-xs" css={{ opacity: 0.7 }}>
                {block.track.artists}
              </Typography>
            )}
            <Typography level="body-xs" css={{ opacity: 0.5 }}>
              {tSettings("profile.music.preview30s")}
            </Typography>
          </Stack>
          <AppleMusicAttribution trackUrl={block.track.trackUrl} />
        </Stack>
        <Button
          size="sm"
          color="neutral"
          fullWidth
          onClick={() => updateBlock({ track: null })}
        >
          {t("remove")}
        </Button>
      </Paper>
    );
  }
);
