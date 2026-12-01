import { Logo } from "@components/Logo";
import { Stack, Typography } from "@mutualzz/ui-web";

interface OnboardingHeadingProps {
  title: string;
  description?: string;
}

export const OnboardingHeading = ({
  title,
  description
}: OnboardingHeadingProps) => (
  <Stack direction="column" alignItems="center" spacing={2} width="100%">
    <Logo css={{ width: 48, height: 48, objectFit: "contain" }} />
    <Typography level="h4" textAlign="center">
      {title}
    </Typography>
    {description && (
      <Typography level="body-sm" textColor="muted" textAlign="center">
        {description}
      </Typography>
    )}
  </Stack>
);
