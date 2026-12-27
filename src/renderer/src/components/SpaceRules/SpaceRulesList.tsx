import { Paper } from "@components/Paper";
import { Stack, Typography } from "@mutualzz/ui-web";

interface Props {
  rules: string[];
}

export const SpaceRulesList = ({ rules }: Props) => (
  <Stack direction="column" spacing={1}>
    {rules.map((rule, index) => (
      <Paper
        key={index}
        elevation={2}
        direction="row"
        alignItems="flex-start"
        spacing={1.5}
        px={2}
        py={1.5}
        borderRadius={8}
      >
        <Typography level="body-md" fontWeight="bold" css={{ flexShrink: 0 }}>
          {index + 1}.
        </Typography>
        <Typography
          level="body-md"
          whiteSpace="pre-wrap"
          css={{ wordBreak: "break-word" }}
        >
          {rule}
        </Typography>
      </Paper>
    ))}
  </Stack>
);
