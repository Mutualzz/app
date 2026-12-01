import { StaticPage } from "@components/StaticPage";
import { createFileRoute } from "@tanstack/react-router";
import disclaimerContent from "../content/disclaimer.md?raw";

export const Route = createFileRoute("/disclaimer")({
  component: () => <StaticPage content={disclaimerContent} />
});
