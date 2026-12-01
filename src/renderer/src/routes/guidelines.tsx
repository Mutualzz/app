import { StaticPage } from "@components/StaticPage";
import { createFileRoute } from "@tanstack/react-router";
import guidelinesContent from "../content/guidelines.md?raw";

export const Route = createFileRoute("/guidelines")({
  component: () => <StaticPage content={guidelinesContent} />
});
