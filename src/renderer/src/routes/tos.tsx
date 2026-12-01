import { StaticPage } from "@components/StaticPage";
import { createFileRoute } from "@tanstack/react-router";
import termsContent from "../content/tos.md?raw";

export const Route = createFileRoute("/tos")({
  component: () => <StaticPage content={termsContent} />
});
