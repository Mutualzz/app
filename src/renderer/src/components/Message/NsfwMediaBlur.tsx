import { Paper } from "@components/Paper";
import { Box, Stack, Typography } from "@mutualzz/ui-web";
import {
  type KeyboardEvent,
  type MouseEvent,
  type PropsWithChildren,
  useState
} from "react";
import { useTranslation } from "react-i18next";

type Props = PropsWithChildren<{
  active?: boolean;
  fill?: boolean;
  borderRadius?: number;
  label?: string;
  labelColor?: "danger" | "warning";
}>;

export const NsfwMediaBlur = ({
  active,
  fill,
  borderRadius = 8,
  label,
  labelColor = "danger",
  children
}: Props) => {
  const { t } = useTranslation("chat");
  const [revealed, setRevealed] = useState(false);

  if (!active || revealed) return children;

  const reveal = (event: MouseEvent | KeyboardEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setRevealed(true);
  };

  return (
    <Box
      inline={!fill}
      position="relative"
      role="button"
      tabIndex={0}
      aria-label={t("nsfwMedia.reveal")}
      onClick={reveal}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") reveal(event);
      }}
      css={{
        lineHeight: 0,
        overflow: "hidden",
        borderRadius,
        cursor: "pointer",
        ...(fill && { width: "100%", height: "100%" })
      }}
    >
      <Box
        inline={!fill}
        aria-hidden
        css={{
          filter: "blur(40px)",
          pointerEvents: "none",
          ...(fill && { width: "100%", height: "100%" })
        }}
      >
        {children}
      </Box>
      <Stack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        direction="column"
        alignItems="center"
        justifyContent="center"
        spacing={1}
      >
        <Paper
          variant="solid"
          color={labelColor}
          borderRadius={6}
          px={1.5}
          py={0.5}
        >
          <Typography level="label-sm" fontWeight="bold">
            {label ?? t("nsfwMedia.label")}
          </Typography>
        </Paper>
        <Paper variant="soft" borderRadius={6} px={1.5} py={0.5}>
          <Typography level="body-xs">{t("nsfwMedia.reveal")}</Typography>
        </Paper>
      </Stack>
    </Box>
  );
};
