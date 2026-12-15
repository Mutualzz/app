import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { AppleMusicAttribution } from "@components/Profile/shared/AppleMusicAttribution";
import {
  ProfileMusicSearch,
  TrackArtwork
} from "@components/Profile/editor/ProfileMusicSearch";
import type { ProfileDraftState } from "@components/Profile/editor/utils/profileEditor.utils";
import type { APIProfileMusicSearchTrack } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  draft: ProfileDraftState;
  onDraftChange: (patch: Partial<ProfileDraftState>) => void;
}

export const ProfileMusicPicker = observer(
  ({ draft, onDraftChange }: Props) => {
    const { t } = useTranslation("common");
    const { t: tSettings } = useTranslation("settings");

    const clearMusic = () => {
      onDraftChange({
        profileMusicUrl: null,
        profileMusicTrackId: null,
        profileMusicTrackSource: null,
        profileMusicTrackSelection: null
      });
    };

    const selectTrack = (track: APIProfileMusicSearchTrack) => {
      onDraftChange({
        profileMusicUrl: null,
        profileMusicTrackId: track.id,
        profileMusicTrackSource: track.source,
        profileMusicTrackSelection: track
      });
    };

    const selection = draft.profileMusicTrackSelection;

    return (
      <Stack direction="column" spacing={1} width="100%">
        {draft.profileMusicTrackId && selection ? (
          <Paper
            variant="soft"
            borderRadius={10}
            p={1.25}
            direction="column"
            spacing={1.25}
            width="100%"
          >
            <Stack
              direction="column"
              spacing={1}
              alignItems="center"
              width="100%"
            >
              <TrackArtwork image={selection.image} size={72} />
              <Stack
                direction="column"
                spacing={0.25}
                alignItems="center"
                width="100%"
                css={{ textAlign: "center" }}
              >
                <Typography level="body-sm" fontWeight={600}>
                  {selection.name}
                </Typography>
                {selection.artists && (
                  <Typography level="body-xs" css={{ opacity: 0.7 }}>
                    {selection.artists}
                  </Typography>
                )}
                <Typography level="body-xs" css={{ opacity: 0.5 }}>
                  {tSettings("profile.music.preview30s")}
                </Typography>
              </Stack>
              <AppleMusicAttribution trackUrl={selection.trackUrl} />
            </Stack>
            <Button size="sm" color="neutral" fullWidth onClick={clearMusic}>
              {t("remove")}
            </Button>
          </Paper>
        ) : (
          <ProfileMusicSearch onSelect={selectTrack} />
        )}
      </Stack>
    );
  }
);
