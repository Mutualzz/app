import { Stack } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

interface Props {
  backgroundUrl: string | null;
  children: ReactNode;
}

export const SpaceInviteBackdrop = ({ backgroundUrl, children }: Props) => (
  <Stack
    position="relative"
    width="100%"
    height="100%"
    flex={1}
    justifyContent="center"
    alignItems="center"
    overflow="hidden"
  >
    {backgroundUrl && (
      <>
        <img
          src={backgroundUrl}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover"
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0, 0, 0, 0.45)"
          }}
        />
      </>
    )}
    <Stack
      position="relative"
      width="100%"
      justifyContent="center"
      alignItems="center"
    >
      {children}
    </Stack>
  </Stack>
);
