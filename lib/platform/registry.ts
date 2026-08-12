import type { Permission, Role } from "./rbac";
import { can } from "./rbac";

export type ToolDefinition = {
  id: string;
  name: string;
  description: string;
  href: string;
  /** Permission a role must hold for the tool to appear in the shell. */
  permission: Permission;
};

/** Adding a tool to the platform means adding an entry here plus its route. */
export const TOOL_REGISTRY: ToolDefinition[] = [
  {
    id: "kyc-review-queue",
    name: "KYC Review Queue",
    description: "Maker-checker review of customer onboarding cases",
    href: "/tools/kyc",
    permission: "kyc.view",
  },
  {
    id: "audit-log",
    name: "Audit Log",
    description: "Read-only record of every state change on the platform",
    href: "/tools/audit",
    permission: "audit.view",
  },
];

export function toolsForRole(role: Role): ToolDefinition[] {
  return TOOL_REGISTRY.filter((tool) => can(role, tool.permission));
}
