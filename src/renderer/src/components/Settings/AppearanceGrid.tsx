import { useSettingsScrollParent } from "./SettingsScroll.context";
import { styled } from "@mutualzz/ui-core";
import { Box } from "@mutualzz/ui-web";
import {
  forwardRef,
  type HTMLAttributes,
  type PropsWithChildren,
  type ReactNode
} from "react";
import { VirtuosoGrid } from "react-virtuoso";

export const ImageBlob = styled("img")<{
  current: boolean;
}>(({ theme, current }) => ({
  width: "4rem",
  height: "4rem",
  cursor: "pointer",
  outline: `3px solid ${theme.colors.primary}`,
  boxShadow: current ? `0 0 0 3px ${theme.colors.primary}` : "none",
  borderRadius: "50%"
}));

const GRID_ITEM_SIZE = "4rem";

const GRID_PADDING = "0.75rem";

const Grid = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  (props, ref) => (
    <div
      {...props}
      ref={ref}
      css={{
        display: "grid",
        gridTemplateColumns: `repeat(auto-fill, minmax(${GRID_ITEM_SIZE}, 1fr))`,
        gap: "1rem 0.625rem"
      }}
    />
  )
);

Grid.displayName = "AppearanceGrid";

const gridComponents = { List: Grid };

export const AppearanceGrid = ({ children }: PropsWithChildren) => (
  <Box p={GRID_PADDING}>
    <Grid>{children}</Grid>
  </Box>
);

interface VirtualGridProps {
  itemKeys: string[];
  renderItem: (index: number) => ReactNode;
}

export const VirtualAppearanceGrid = ({
  itemKeys,
  renderItem
}: VirtualGridProps) => {
  const scrollParent = useSettingsScrollParent();

  return (
    <Box p={GRID_PADDING}>
      {scrollParent && (
        <VirtuosoGrid
          customScrollParent={scrollParent}
          totalCount={itemKeys.length}
          computeItemKey={(index) => itemKeys[index] ?? index}
          increaseViewportBy={300}
          components={gridComponents}
          itemContent={renderItem}
        />
      )}
    </Box>
  );
};
