import type { APIRole } from "@mutualzz/types";
import type { Role } from "@stores/objects/Role";

export type RoleEditable = Pick<
  APIRole,
  "name" | "color" | "allow" | "hoist" | "mentionable"
>;

export const pickEditable = (role: Role): RoleEditable => {
  const json = role.toJSON();

  return {
    name: json.name,
    color: json.color ?? "#ffffff",
    allow: BigInt(json.allow ?? 0n),
    hoist: json.hoist,
    mentionable: json.mentionable
  };
};
