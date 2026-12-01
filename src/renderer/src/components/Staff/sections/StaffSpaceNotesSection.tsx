import { StaffNotes } from "@components/Staff/StaffNotes";
import { useAppStore } from "@hooks/useStores";

interface Props {
  spaceId: string;
}

export const StaffSpaceNotesSection = ({ spaceId }: Props) => {
  const app = useAppStore();

  return (
    <StaffNotes
      queryKey={["staff-space-notes", spaceId]}
      loadPage={async (before) => {
        const ack = await app.gateway.listStaffSpaceNotes(spaceId, before);
        if (!ack.ok) throw new Error(ack.message);
        return { notes: ack.notes, hasMore: ack.hasMore };
      }}
      addNote={async (content) => {
        const ack = await app.gateway.addStaffSpaceNote(spaceId, content);
        if (!ack.ok) throw new Error(ack.message);
      }}
    />
  );
};
