import { expect, it } from "vitest";
import * as work from "../lib/work/index.js";

it("does not expose the retired claim graph-verification renewal API", () => {
  expect(work).not.toHaveProperty("renewWorkClaimWithGraphVerification");
});
