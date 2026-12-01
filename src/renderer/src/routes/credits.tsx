import { StaticPage } from "@components/StaticPage";
import { createFileRoute } from "@tanstack/react-router";
import creditsContent from "../content/credits.md?raw";

export const Route = createFileRoute("/credits")({
  component: () => <StaticPage content={creditsContent} />
});
