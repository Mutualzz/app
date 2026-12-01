import { StaticPage } from "@components/StaticPage";
import { createFileRoute } from "@tanstack/react-router";
import privacyContent from "../content/privacy.md?raw";

export const Route = createFileRoute("/privacy")({
  component: () => <StaticPage content={privacyContent} />
});
