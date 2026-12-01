import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

interface Props {
  title: string;
  icon?: ReactNode;
  titleDecorator?: ReactNode;
  backLabel?: string;
  onBack?: () => void;
  trailing?: ReactNode;
}

export const StaffPanelHeader = ({
  title,
  icon,
  titleDecorator,
  backLabel,
  onBack,
  trailing
}: Props) => {
  const app = useAppStore();
  const embossed = app.settings?.preferEmbossed;

  return (
    <Paper
      borderTopRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
      px={{ xs: "0.5rem", sm: 3 }}
      py={{ xs: "0.5rem", sm: 4 }}
      borderLeftWidth="0px !important"
      elevation={embossed ? 3 : 0}
      alignItems="center"
      justifyContent="space-between"
      spacing={1.25}
      borderTop="0 !important"
      borderLeft="0 !important"
      direction="row"
    >
      <Stack direction="row" alignItems="center" spacing={1.25} minWidth={0}>
        {onBack && (
          <Button
            variant="soft"
            size="sm"
            startDecorator={<ArrowLeftIcon size={16} />}
            onClick={onBack}
            css={{ flexShrink: 0 }}
          >
            {backLabel}
          </Button>
        )}
        {icon}
        <Typography
          level={{ xs: "h6", sm: "h5" }}
          fontFamily="monospace"
          css={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
          }}
        >
          {title}
        </Typography>
        {titleDecorator}
      </Stack>
      {trailing}
    </Paper>
  );
};
