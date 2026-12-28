import { ApplicationList } from "@components/Developers/ApplicationList";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/developers/")({
  component: ApplicationList
});
