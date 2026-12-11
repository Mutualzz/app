import { StatusPage } from "@components/Status/StatusPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/status")({
  component: StatusPage
});
