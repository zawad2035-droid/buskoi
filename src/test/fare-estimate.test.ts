import { describe, expect, it } from "vitest";

import { findTransferRides } from "@/lib/route-finder";
import { estimateFare, estimateRideFare } from "@/lib/fare-estimate";

describe("Dhaka bus fare estimates", () => {
  it("uses Tk 2.70/km and a Tk 10 minimum for regular city buses", () => {
    expect(estimateFare(10, "Non-Franchise (Semi-Seating)", "Example Bus")).toMatchObject({
      amountTk: 27,
      ratePerKm: 2.7,
      minimumTk: 10,
      classification: "Dhaka city bus",
    });
    expect(estimateFare(2, "State-Owned (General)", "BRTC")?.amountTk).toBe(10);
  });

  it("uses Tk 2.60/km for DTCA buses with the city-bus minimum", () => {
    expect(estimateFare(10, "DTCA Franchise (Non-AC)", "Example Bus")).toMatchObject({
      amountTk: 26,
      ratePerKm: 2.6,
      minimumTk: 10,
      classification: "DTCA bus",
    });
  });

  it("uses the Tk 8 minimum for routes explicitly identified as minibuses", () => {
    expect(estimateFare(2, "Non-Franchise (Local/Mini)", "Example Bus")).toMatchObject({
      amountTk: 8,
      ratePerKm: 2.6,
      minimumTk: 8,
      classification: "minibus",
    });
  });

  it("does not infer a fare for AC or gas services, or invalid distances", () => {
    expect(estimateFare(10, "Non-Franchise (AC)", "Example Bus")).toBeNull();
    expect(estimateFare(10, "Non-Franchise (Gas)", "Example Bus")).toBeNull();
    expect(estimateFare(0, "State-Owned (General)", "BRTC")).toBeNull();
  });

  it("sums two-leg fares after applying each bus's minimum separately", () => {
    const ride = findTransferRides("Maowa", "Bhulta")[0];
    expect(ride).toBeDefined();
    if (!ride) return;

    const first = estimateFare(ride.first.distanceKm, ride.first.bus.service, ride.first.bus.operator);
    const second = estimateFare(ride.second.distanceKm, ride.second.bus.service, ride.second.bus.operator);
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    if (!first || !second) return;
    expect(estimateRideFare(ride)).toBe(first.amountTk + second.amountTk);
  });
});