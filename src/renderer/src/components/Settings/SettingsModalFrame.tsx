import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { useTheme } from "@mutualzz/ui-web";
import { useMediaQuery } from "@react-hookz/web";
import { observer } from "mobx-react-lite";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { SettingsProvider } from "./Settings.context";
import type {
  SettingsAddressAliases,
  SettingsCategory,
  SettingsLocation
} from "./Settings.types";
import { SettingsContent } from "./SettingsContent";
import { SettingsSidebar } from "./SettingsSidebar";

interface Props {
  label: string;
  categories: SettingsCategory[];
  initialAddress?: string;
  aliases?: SettingsAddressAliases;
  identity: ReactNode;
  footer?: ReactNode;
  renderPage: (location: SettingsLocation) => ReactNode;
}

const FRAME_WIDTH = 1100;
const FRAME_HEIGHT = 760;
const SHADOW_SPACE = 16;

export const SettingsModalFrame = observer(
  ({
    label,
    categories,
    initialAddress,
    aliases,
    identity,
    footer,
    renderPage
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const isNarrow = useMediaQuery(
      theme.breakpoints.down("md").replace("@media", "")
    );

    const sidebar = (
      <SettingsSidebar
        label={label}
        identity={identity}
        footer={footer}
        fullWidth={isNarrow}
      />
    );

    return (
      <SettingsProvider
        categories={categories}
        initialAddress={initialAddress}
        aliases={aliases}
      >
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          css={{
            boxSizing: "border-box",
            display: "flex",
            padding: SHADOW_SPACE,
            width: `min(${FRAME_WIDTH + SHADOW_SPACE * 2}px, 100vw)`,
            height: `min(${FRAME_HEIGHT + SHADOW_SPACE * 2}px, calc(100dvh - 4rem))`
          }}
        >
          <Paper
            surfaceRole="modal"
            direction="row"
            flex={1}
            minWidth={0}
            minHeight={0}
            borderRadius={12}
            elevation={app.settings?.preferEmbossed ? 5 : 1}
            overflow="hidden"
          >
            {!isNarrow && sidebar}
            <SettingsContent
              sidebar={isNarrow ? sidebar : undefined}
              renderPage={renderPage}
            />
          </Paper>
        </motion.div>
      </SettingsProvider>
    );
  }
);
