import { describe, expect, it } from "vitest";
import { demoTarget } from "./guard";
describe("demo database guard", () => {
  it("accepts only explicit disposable loopback demo databases", () => {
    expect(
      demoTarget("mongodb://127.0.0.1:27017/namad_demo_test123", "test"),
    ).toBe("namad_demo_test123");
    for (const uri of [
      "mongodb://remote:27017/namad_demo",
      "mongodb://127.0.0.1/production",
      "mongodb+srv://localhost/namad_demo",
      "mongodb://localhost/namad_demo?replicaSet=x",
      "mongodb://user:pass@localhost/namad_demo",
      "mongodb://localhost:99999/namad_demo",
    ])
      expect(() => demoTarget(uri, "development")).toThrow();
    expect(() =>
      demoTarget("mongodb://localhost/namad_demo", "production"),
    ).toThrow();
  });
});
