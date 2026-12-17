import type { InsertUser } from "@db/schema";
import { nextNumericId, readCollection, writeCollection } from "../lib/store";
import { env } from "../lib/env";

export async function findUserByUnionId(unionId: string) {
  const users = await readCollection("users");
  return users.find((user) => user.unionId === unionId);
}

export async function upsertUser(data: InsertUser) {
  const users = await readCollection("users");
  const existing = users.find((user) => user.unionId === data.unionId);
  const now = new Date();
  const role = data.role === undefined && data.unionId && data.unionId === env.ownerUnionId ? ("admin" as const) : data.role;

  if (existing) {
    await writeCollection("users", users.map((user) => user.unionId === data.unionId
      ? { ...user, ...data, role: role ?? user.role, lastSignInAt: now, updatedAt: now }
      : user));
    return;
  }
  await writeCollection("users", [...users, {
    id: nextNumericId(users),
    unionId: data.unionId,
    name: data.name ?? null,
    email: data.email ?? null,
    avatar: data.avatar ?? null,
    passwordHash: data.passwordHash ?? null,
    role: role ?? ("user" as const),
    createdAt: now,
    updatedAt: now,
    lastSignInAt: now,
  }]);
}
