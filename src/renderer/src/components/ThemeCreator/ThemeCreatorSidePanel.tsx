import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { XIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export const ThemeCreatorSidePanel = observer(
  ({ title, onClose, children }: Props) => {
    const { t } = useTranslation("common");
    const app = useAppStore();

    return (
      <Paper
        width={280}
        minWidth={280}
        flexShrink={0}
        height="100%"
        direction="column"
        spacing={2.5}
        px={2}
        py={2}
        borderRadius={12}
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        css={{ overflowY: "auto" }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
        >
          <Typography level="title-md" fontWeight={700}>
            {title}
          </Typography>
          <IconButton
            size="sm"
            variant="plain"
            aria-label={t("close")}
            onClick={onClose}
          >
            <XIcon />
          </IconButton>
        </Stack>
        {children}
      </Paper>
    );
  }
);
