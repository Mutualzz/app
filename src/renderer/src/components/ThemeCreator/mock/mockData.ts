import type { PresenceStatus } from "@mutualzz/types";

export type MockUserKey = "alice" | "bob" | "charlie" | "dana";

interface MockUser {
  avatarType: number;
  status: PresenceStatus;
}

export const mockUsers: Record<MockUserKey, MockUser> = {
  alice: { avatarType: 0, status: "online" },
  bob: { avatarType: 1, status: "idle" },
  charlie: { avatarType: 2, status: "dnd" },
  dana: { avatarType: 3, status: "offline" }
};

export const MOCK_MEMBER_NAME_COLOR = "#99aab5";

export const MOCK_FONT_URL = "https://fonts.bunny.net/family/rubik";
