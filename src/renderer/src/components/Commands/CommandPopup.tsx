import { useAppStore } from "@hooks/useStores";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Paper, Stack, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { type PropsWithChildren, useEffect, useRef } from "react";

interface RowProps extends PropsWithChildren {
  id: string;
  isSelected: boolean;
  onHover: () => void;
  onPick: () => void;
}

export const CommandPopup = observer(({ children }: PropsWithChildren) => {
  const app = useAppStore();
  const { theme } = useTheme();

  return (
    <Paper
      direction="row"
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 3 : 1}
      borderRadius={8}
      overflow="hidden"
      width="100%"
      zIndex={theme.zIndex.tooltip}
      css={{
        position: "absolute",
        left: 0,
        bottom: `calc(100% + ${theme.spacing(2)})`,
        maxHeight: "min(400px, 45vh)"
      }}
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
    >
      {children}
    </Paper>
  );
});

export const CommandPopupRow = ({
  id,
  isSelected,
  onHover,
  onPick,
  children
}: RowProps) => {
  const { theme } = useTheme();
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [isSelected]);

  return (
    <Stack
      ref={rowRef}
      id={id}
      role="option"
      aria-selected={isSelected}
      direction="row"
      alignItems="center"
      spacing={2}
      px={2}
      py={1.5}
      borderRadius={8}
      flexShrink={0}
      css={{
        cursor: "pointer",
        background: isSelected
          ? dynamicElevation(theme.colors.surface, 5)
          : undefined
      }}
      onMouseMove={() => {
        if (!isSelected) onHover();
      }}
      onMouseDown={(event) => {
        event.preventDefault();
        onPick();
      }}
    >
      {children}
    </Stack>
  );
};
