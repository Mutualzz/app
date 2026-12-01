import { StaffNotes } from "@components/Staff/StaffNotes";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffNote } from "@mutualzz/types";
import { useTranslation } from "react-i18next";

interface Props {
  userId: string;
}

const PAGE_LIMIT = 50;

export const StaffUserNotesSection = ({ userId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("staff");

  return (
    <StaffNotes
      queryKey={["staff-notes", userId]}
      placeholder={t("user.notes.placeholder")}
      loadPage={async (before) => {
        const notes = await app.rest.get<APIStaffNote[]>(
          `/staff/users/${userId}/notes`,
          { ...(before ? { before } : {}), limit: PAGE_LIMIT }
        );
        return { notes, hasMore: notes.length === PAGE_LIMIT };
      }}
      addNote={(content) =>
        app.rest.post<APIStaffNote>(`/staff/users/${userId}/notes`, { content })
      }
    />
  );
};
