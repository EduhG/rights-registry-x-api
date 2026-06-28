import { AuditChange } from "./audit.types";

export function buildDiff(before: any, after: any, path = ""): AuditChange[] {
  const changes: AuditChange[] = [];

  const keys = new Set([
    ...Object.keys(before || {}),
    ...Object.keys(after || {}),
  ]);

  for (const key of keys) {
    const currentPath = path ? `${path}.${key}` : key;

    const oldValue = before?.[key];

    const newValue = after?.[key];

    const bothObjects = isObject(oldValue) && isObject(newValue);

    if (bothObjects) {
      changes.push(...buildDiff(oldValue, newValue, currentPath));

      continue;
    }

    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes.push({
        field: currentPath,
        oldValue,
        newValue,
      });
    }
  }

  return changes;
}

function isObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
