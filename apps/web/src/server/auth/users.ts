/** People who can sign in. Anyone may make an account by confirming an emailed code. */
import { newId } from "../crypto";
import { pg } from "../db";

export interface User {
  id: string;
  email: string;
  name: string | null;
  created_at: Date;
  seen_at: Date | null;
}

export async function userByEmail(email: string): Promise<User | undefined> {
  const [u] = await pg()<User[]>`select * from afterword.users where email = ${email}`;
  return u;
}

export async function userById(id: string): Promise<User | undefined> {
  const [u] = await pg()<User[]>`select * from afterword.users where id = ${id}`;
  return u;
}

/** The person with this address, made on their first sign-in. */
export async function ensureUser(email: string): Promise<{ user: User; created: boolean }> {
  const had = await userByEmail(email);
  if (had) return { user: had, created: false };
  const [made] = await pg()<User[]>`
    insert into afterword.users (id, email) values (${newId("u")}, ${email})
    on conflict (email) do nothing returning *`;
  if (made) {
    // Invitations waiting for this address now have a person to belong to.
    await pg()`update afterword.members set user_id = ${made.id}
               where email = ${email} and user_id is null and removed_at is null`;
    return { user: made, created: true };
  }
  return { user: (await userByEmail(email))!, created: false };
}

/** What a person is called: the name they gave, or the part of their address before the @. */
export function displayName(u: Pick<User, "name" | "email">): string {
  return u.name?.trim() || u.email.split("@")[0]!;
}

export async function setName(userId: string, name: string): Promise<void> {
  await pg()`update afterword.users set name = ${name} where id = ${userId}`;
}
