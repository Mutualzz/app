import { StaticPage } from "@components/StaticPage";
import { createFileRoute } from "@tanstack/react-router";
import aboutContent from "../content/about.md?raw";

export const Route = createFileRoute("/about")({
  component: () => <StaticPage content={aboutContent} />
});
