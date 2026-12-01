import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Stack, useTheme } from "@mutualzz/ui-web";
import { useMediaQuery } from "@react-hookz/web";
import type { ReactNode } from "react";

interface Props {
  list: ReactNode;
  detail: ReactNode;
  showDetail: boolean;
}

const LIST_WIDTH = 320;

export const ticketDividerLine = `1px solid ${mixTransparent(typographyColorVar("primary"), 12)}`;

export const useIsTicketViewNarrow = () => {
  const { theme } = useTheme();

  return (
    useMediaQuery(theme.breakpoints.down("md").replace("@media", "")) ?? false
  );
};

export const TicketSplitView = ({ list, detail, showDetail }: Props) => {
  const narrow = useIsTicketViewNarrow();

  return (
    <Stack direction="row" flex={1} minWidth={0} minHeight={0}>
      {(!narrow || !showDetail) && (
        <Stack
          direction="column"
          flexShrink={0}
          width={narrow ? "100%" : LIST_WIDTH}
          minHeight={0}
          css={{ borderRight: narrow ? "none" : ticketDividerLine }}
        >
          {list}
        </Stack>
      )}
      {(!narrow || showDetail) && (
        <Stack direction="column" flex={1} minWidth={0} minHeight={0}>
          {detail}
        </Stack>
      )}
    </Stack>
  );
};
