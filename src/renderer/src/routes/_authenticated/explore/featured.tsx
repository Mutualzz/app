import { ExploreSpaces } from "@components/Explore/ExploreSpaces";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/explore/featured")({
  component: RouteComponent
});

function RouteComponent() {
  return <ExploreSpaces key="featured" featured />;
}
