export const ROLES = ["analyst", "compliance", "admin"] as const;

export type Role = (typeof ROLES)[number];

export type Permission = "kyc.view" | "kyc.recommend" | "kyc.confirm" | "audit.view";

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  analyst: ["kyc.view", "kyc.recommend"],
  compliance: ["kyc.view", "kyc.confirm", "audit.view"],
  admin: ["kyc.view", "audit.view"],
};

export class AuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthorizationError";
  }
}

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function assertCan(role: Role, permission: Permission): void {
  if (!can(role, permission)) {
    throw new AuthorizationError(`Role "${role}" is not allowed to ${permission}`);
  }
}
