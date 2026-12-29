import { useOpenExternalLink } from "@components/Link";
import {
  type APIOverflowItem,
  type APIOverflowMenu,
  OverflowItemStyle
} from "@mutualzz/types";
import {
  Button,
  Divider,
  Popover,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { ArrowSquareOutIcon, DotsThreeIcon } from "@phosphor-icons/react";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { ComponentEmoji } from "./ComponentEmoji";

const MENU_WIDTH = 240;

interface Props {
  menu: APIOverflowMenu;
  isBusy: boolean;
  pendingId: string | null;
  onClick: (customId: string) => void;
}

export const MessageOverflowMenu = ({
  menu,
  isBusy,
  pendingId,
  onClick
}: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const openLink = useOpenExternalLink();
  const [isOpen, setIsOpen] = useState(false);
  const isPending = menu.groups.some(({ items }) =>
    items.some((item) => "customId" in item && item.customId === pendingId)
  );

  const pickItem = (item: APIOverflowItem) => {
    setIsOpen(false);
    if (item.style === OverflowItemStyle.Link) openLink(new URL(item.url));
    else onClick(item.customId);
  };

  const renderItem = (item: APIOverflowItem, index: number) => (
    <Button
      key={index}
      fullWidth
      size="sm"
      variant="plain"
      color={item.style === OverflowItemStyle.Danger ? "danger" : "neutral"}
      textColor={
        item.style === OverflowItemStyle.Danger
          ? undefined
          : theme.typography.colors.primary
      }
      horizontalAlign="left"
      disabled={item.disabled}
      startDecorator={item.emoji && <ComponentEmoji emoji={item.emoji} />}
      endDecorator={
        item.style === OverflowItemStyle.Link ? (
          <ArrowSquareOutIcon />
        ) : undefined
      }
      onClick={() => pickItem(item)}
    >
      <Stack direction="column" flex={1} minWidth={0} alignItems="flex-start">
        <span>{item.label}</span>
        {item.description && (
          <Typography level="body-xs" textColor="muted" textAlign="left">
            {item.description}
          </Typography>
        )}
      </Stack>
    </Button>
  );

  return (
    <Popover
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      align="start"
      p={1.5}
      width={MENU_WIDTH}
      surfaceRole="popout"
      elevation={8}
      css={{ borderRadius: 8 }}
      trigger={
        <Button
          size="sm"
          color="neutral"
          aria-label={t("components.moreActions")}
          loading={isPending}
          disabled={isBusy}
        >
          <DotsThreeIcon weight="bold" size={18} />
        </Button>
      }
    >
      <Stack direction="column" flex={1} minWidth={0} spacing={1}>
        {menu.groups.map((group, index) => (
          <Fragment key={index}>
            {index > 0 && <Divider css={{ opacity: 0.5 }} />}
            <Stack direction="column">
              {group.label && (
                <Typography level="body-xs" textColor="muted" px={2} py={1}>
                  {group.label}
                </Typography>
              )}
              {group.items.map(renderItem)}
            </Stack>
          </Fragment>
        ))}
      </Stack>
    </Popover>
  );
};
