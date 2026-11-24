import { Link } from "@components/Link";
import { Paper } from "@components/Paper";
import { Stack, Typography } from "@mutualzz/ui-web";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const Route = createFileRoute("/credits")({
  component: Credits
});

interface BadgeIconCredit {
  badge: string;
  icon: string;
  author: string;
  url: string;
  modified?: boolean;
}

interface Credit {
  name: string;
  url: string;
  detail: string;
}

const GAME_ICONS_URL = "https://game-icons.net";
const CC_BY_3_URL = "https://creativecommons.org/licenses/by/3.0/";

const BADGE_ICONS: BadgeIconCredit[] = [
  {
    badge: "Founder",
    icon: "Pentacle",
    author: "Skoll",
    url: "https://game-icons.net/1x1/skoll/pentacle.html",
    modified: true
  },
  {
    badge: "Mutualzz Staff",
    icon: "Checked shield",
    author: "Lorc",
    url: "https://game-icons.net/1x1/lorc/checked-shield.html"
  },
  {
    badge: "Mutualzz Employee",
    icon: "Id card",
    author: "Delapouite",
    url: "https://game-icons.net/1x1/delapouite/id-card.html"
  },
  {
    badge: "Developer",
    icon: "Processor",
    author: "Lorc",
    url: "https://game-icons.net/1x1/lorc/processor.html",
    modified: true
  },
  {
    badge: "Community Helper",
    icon: "Shaking hands",
    author: "Delapouite",
    url: "https://game-icons.net/1x1/delapouite/shaking-hands.html",
    modified: true
  },
  {
    badge: "Artist",
    icon: "Musical notes",
    author: "Delapouite",
    url: "https://game-icons.net/1x1/delapouite/musical-notes.html"
  },
  {
    badge: "Creator",
    icon: "Video camera",
    author: "Delapouite",
    url: "https://game-icons.net/1x1/delapouite/video-camera.html"
  },
  {
    badge: "Bug Hunter",
    icon: "Bug net",
    author: "Delapouite",
    url: "https://game-icons.net/1x1/delapouite/bug-net.html"
  },
  {
    badge: "Tester",
    icon: "Fizzing flask",
    author: "Lorc",
    url: "https://game-icons.net/1x1/lorc/fizzing-flask.html",
    modified: true
  },
  {
    badge: "Early Supporter",
    icon: "Seedling",
    author: "Delapouite",
    url: "https://game-icons.net/1x1/delapouite/seedling.html",
    modified: true
  }
];

const ARTWORK_CREDITS: Credit[] = [
  {
    name: "Twemoji",
    url: "https://github.com/jdecked/twemoji",
    detail:
      "Emoji graphics by Twitter, Inc. and other contributors, maintained by jdecked. Licensed under CC BY 4.0."
  },
  {
    name: "Phosphor Icons",
    url: "https://phosphoricons.com",
    detail: "Interface icons. Licensed under the MIT License."
  }
];

const FONT_CREDITS: Credit[] = [
  {
    name: "Rubik",
    url: "https://fonts.google.com/specimen/Rubik",
    detail:
      "Designed by Hubert & Fischer. Licensed under the SIL Open Font License 1.1."
  },
  {
    name: "Inter",
    url: "https://rsms.me/inter/",
    detail:
      "Designed by Rasmus Andersson. Licensed under the SIL Open Font License 1.1."
  },
  {
    name: "Montserrat",
    url: "https://fonts.google.com/specimen/Montserrat",
    detail:
      "Designed by Julieta Ulanovsky and contributors. Licensed under the SIL Open Font License 1.1."
  },
  {
    name: "Google Fonts",
    url: "https://fonts.google.com",
    detail:
      "Fonts you pick for your profile or themes are served from Google Fonts, each under its own open license."
  }
];

const SERVICE_CREDITS: Credit[] = [
  {
    name: "KLIPY",
    url: "https://klipy.com",
    detail: "GIF search and GIFs."
  },
  {
    name: "iTunes Search API",
    url: "https://performance-partners.apple.com/search-api",
    detail:
      "Track search, artwork and song previews for profile music, provided courtesy of iTunes."
  },
  {
    name: "LRCLIB",
    url: "https://lrclib.net",
    detail: "Synced lyrics for music activity."
  }
];

function Credits() {
  return (
    // i18next-instrument-ignore
    <Stack
      width="100vw"
      minHeight="90vh"
      justifyContent="center"
      alignItems="center"
      direction="column"
      py={{ xs: 4, sm: 8 }}
    >
      <Paper
        width="100%"
        maxWidth="700px"
        borderRadius={16}
        boxShadow={2}
        px={{ xs: 5, sm: 8 }}
        py={{ xs: 7, sm: 12 }}
        overflow="auto"
        direction="column"
      >
        <Stack direction="column" spacing={0}>
          <Typography level="h3" mb={3}>
            Credits
          </Typography>
          <Typography level="body-lg" mb={5}>
            Last updated: November 23, 2026
          </Typography>
          <Typography mb={7}>
            Mutualzz is built with the help of artists, open source projects and
            services. Thank you to everyone listed here.
          </Typography>

          <Section
            title="Badge icons"
            mt={24}
            content={
              <Stack direction="column" spacing={2}>
                <Typography>
                  Badge icons are from{" "}
                  <ExternalLink href={GAME_ICONS_URL}>
                    game-icons.net
                  </ExternalLink>
                  , licensed under{" "}
                  <ExternalLink href={CC_BY_3_URL}>CC BY 3.0</ExternalLink>. We
                  recoloured and cropped all of them; icons marked “modified”
                  were also edited.
                </Typography>
                <Stack direction="column" pl={4} spacing={0.75}>
                  {BADGE_ICONS.map((credit) => (
                    <Typography key={credit.badge}>
                      • <b>{credit.badge}:</b>{" "}
                      <ExternalLink href={credit.url}>
                        {credit.icon}
                      </ExternalLink>{" "}
                      by {credit.author}
                      {credit.modified ? " (modified)" : ""}
                    </Typography>
                  ))}
                </Stack>
              </Stack>
            }
          />

          <CreditSection title="Emoji and icons" credits={ARTWORK_CREDITS} />
          <CreditSection title="Fonts" credits={FONT_CREDITS} />
          <CreditSection title="Services" credits={SERVICE_CREDITS} />

          <Section
            title="Open source software"
            content={
              <Typography>
                Mutualzz is built on open source software, including Electron,
                React, Expo, React Native, mediasoup and GPUI from Zed. Each
                project is used under its own license.
              </Typography>
            }
          />

          <Section
            title="Trademarks"
            content={
              <Stack direction="column" spacing={2}>
                <Typography>
                  Minecraft item textures and player skins © Mojang. Not an
                  official Minecraft product. Not approved by or associated with
                  Mojang or Microsoft.
                </Typography>
                <Typography>
                  Apple, Apple Music and iTunes are trademarks of Apple Inc.,
                  registered in the U.S. and other countries.
                </Typography>
                <Typography>
                  Game names and icons shown in activity status, and all other
                  product names, logos and brands, are property of their
                  respective owners. Their use does not imply endorsement.
                </Typography>
              </Stack>
            }
          />
        </Stack>
      </Paper>
    </Stack>
  );
}

function ExternalLink({
  href,
  children
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      textColor="accent"
      underline="hover"
    >
      {children}
    </Link>
  );
}

function CreditSection({
  title,
  credits
}: {
  title: string;
  credits: Credit[];
}) {
  return (
    <Section
      title={title}
      content={
        <Stack direction="column" pl={4} spacing={0.75}>
          {credits.map((credit) => (
            <Typography key={credit.name}>
              • <ExternalLink href={credit.url}>{credit.name}</ExternalLink>:{" "}
              {credit.detail}
            </Typography>
          ))}
        </Stack>
      }
    />
  );
}

function Section({
  title,
  content,
  mt,
  my = 6
}: {
  title: string;
  content: ReactNode;
  mt?: number;
  my?: number;
}) {
  return (
    <Stack spacing={6} width="100%" direction="column" my={my} mt={mt}>
      <Typography level="h6">{title}</Typography>
      {content}
    </Stack>
  );
}
