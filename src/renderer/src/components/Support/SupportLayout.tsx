import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { SupportHeader } from "./SupportHeader";

interface Props {
  title: string;
  maxWidth: number;
  onBack?: () => void;
  children: ReactNode;
}

export const SupportLayout = observer(
  ({ title, maxWidth, onBack, children }: Props) => {
    const app = useAppStore();

    return (
      <Stack
        direction="column"
        alignItems="center"
        width="100%"
        height="100%"
        minHeight={0}
        pt={1}
        px={4}
        pb={4}
      >
        <Stack
          direction="column"
          width="100%"
          flex={1}
          minHeight={0}
          css={{ maxWidth }}
        >
          <SupportHeader title={title} onBack={onBack} />
          <Paper
            surfaceRole="modal"
            direction="column"
            flex={1}
            minWidth={0}
            minHeight={0}
            borderRadius={12}
            elevation={app.settings?.preferEmbossed ? 5 : 1}
            overflow="hidden"
          >
            {children}
          </Paper>
        </Stack>
      </Stack>
    );
  }
);
