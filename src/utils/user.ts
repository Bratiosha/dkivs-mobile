import type { User } from "@/types/domain";

export const getFullName = (user: Pick<User, "firstName" | "lastName">) =>
  `${user.firstName} ${user.lastName}`;

export const getInitials = (user: Pick<User, "firstName" | "lastName">) =>
  `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase();
