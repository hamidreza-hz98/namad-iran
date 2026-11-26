import { describe, expect, it } from "vitest";
import { getDatabaseEnv } from "./env";

describe("database environment", () => {
  it("accepts MongoDB connection strings", () => {
    expect(
      getDatabaseEnv({ MONGODB_URI: "mongodb://localhost:27017/namad" })
        .mongodbUri,
    ).toBe("mongodb://localhost:27017/namad");
    expect(
      getDatabaseEnv({ MONGODB_URI: "mongodb+srv://host.example/namad" })
        .mongodbUri,
    ).toBe("mongodb+srv://host.example/namad");
  });
  it("rejects missing or non-MongoDB values without exposing secrets", () => {
    expect(() => getDatabaseEnv({})).toThrow("A valid MONGODB_URI");
    expect(() =>
      getDatabaseEnv({ MONGODB_URI: "https://secret.example" }),
    ).toThrow("A valid MONGODB_URI");
    expect(() => getDatabaseEnv({ MONGODB_URI: "mongodb://" })).toThrow(
      "A valid MONGODB_URI",
    );
  });
});
