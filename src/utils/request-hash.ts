import { createHash } from "node:crypto";

export const generateRequestHash = (data: unknown): string => {
  const serializedData = JSON.stringify(data);

  return createHash("sha256").update(serializedData).digest("hex");
};
