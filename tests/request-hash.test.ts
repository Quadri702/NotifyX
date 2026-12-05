import { generateRequestHash } from "../src/utils/request-hash.js";

describe("generateRequestHash", () => {
  it("should generate the same hash for identical data", () => {
    const firstHash = generateRequestHash({
      recipient: "user@example.com",
      message: "Welcome to NotifyX",
    });

    const secondHash = generateRequestHash({
      recipient: "user@example.com",
      message: "Welcome to NotifyX",
    });

    expect(firstHash).toBe(secondHash);
  });

  it("should generate different hashes for different data", () => {
    const firstHash = generateRequestHash({
      recipient: "user@example.com",
      message: "Welcome to NotifyX",
    });

    const secondHash = generateRequestHash({
      recipient: "user@example.com",
      message: "Your order has shipped",
    });

    expect(firstHash).not.toBe(secondHash);
  });
});
