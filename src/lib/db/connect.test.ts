import { afterEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { connectDatabase } from "./connect";

describe("database connection", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.MONGODB_URI;
  });
  it("sanitizes driver errors and retries after a failed connection", async () => {
    process.env.MONGODB_URI = "mongodb://user:secret@127.0.0.1:27017/test";
    const connect = vi
      .spyOn(mongoose, "connect")
      .mockRejectedValueOnce(new Error("secret raw driver error"))
      .mockResolvedValueOnce(mongoose);
    await expect(connectDatabase()).rejects.toThrow(
      /^Unable to connect to the database\.$/,
    );
    await expect(connectDatabase()).resolves.toBe(mongoose);
    expect(connect).toHaveBeenCalledTimes(2);
  });
  it("shares an in-flight connection attempt", async () => {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/test";
    const connect = vi.spyOn(mongoose, "connect").mockResolvedValue(mongoose);
    await Promise.all([connectDatabase(), connectDatabase()]);
    expect(connect).toHaveBeenCalledTimes(1);
  });
});
