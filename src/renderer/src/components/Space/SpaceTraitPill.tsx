import type { APISpaceTrait } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { typingEmojiSource } from "@utils/typingEmojis";
import type { ReactNode } from "react";

interface Props {
  trait: APISpaceTrait;
  endDecorator?: ReactNode;
}

export const SpaceTraitPill = ({ trait, endDecorator }: Props) => {
  const { theme } = useTheme();
  const emojiSource = trait.emoji ? typingEmojiSource(trait.emoji) : null;

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1}
      borderRadius={9999}
      py={0.75}
      pl={2}
      pr={endDecorator ? 0.75 : 2}
      css={{
        backgroundColor: formatColor(theme.colors.neutral, {
          alpha: 10,
          format: "hexa"
        })
      }}
    >
      {emojiSource ? (
        <img
          src={emojiSource}
          alt={trait.emoji?.type === "expression" ? trait.emoji.name : ""}
          draggable={false}
          style={{ width: 16, height: 16, objectFit: "contain" }}
        />
      ) : (
        trait.emoji?.type === "unicode" && (
          <span style={{ fontSize: 14, lineHeight: 1 }}>
            {trait.emoji.value}
          </span>
        )
      )}
      <Typography level="body-sm" fontWeight={500}>
        {trait.text}
      </Typography>
      {endDecorator}
    </Stack>
  );
};
