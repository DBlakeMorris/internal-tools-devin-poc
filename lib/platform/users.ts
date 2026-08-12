import type { DB } from "./db";
import type { Role } from "./rbac";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

export function listUsers(db: DB): User[] {
  return db.prepare("SELECT * FROM users ORDER BY id").all() as User[];
}

export function findUser(db: DB, id: number): User | undefined {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
}
