import type { DirectRide, TransferRide } from "@/lib/route-finder";

export type FareEstimate = {
  amountTk: number;
  ratePerKm: number;
  minimumTk: number;
  classification: "Dhaka city bus" | "DTCA bus" | "minibus";
};

/** Estimates passenger fare from the published Dhaka per-kilometre schedule. */
export function estimateFare(distanceKm: number, service: string, operator: string): FareEstimate | null {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return null;

  const isNonAc = /\bNon-AC\b/i.test(service);
  if ((!isNonAc && /\bAC\b/i.test(service)) || /\bGas\b/i.test(service)) return null;

  const isMinibus = /\bmini(?:bus)?\b/i.test(service);
  const isDtca = /DTCA Franchise/i.test(service);
  const ratePerKm = isMinibus || isDtca ? 2.6 : 2.7;
  const minimumTk = isMinibus ? 8 : 10;

  return {
    amountTk: Math.max(minimumTk, Math.round(distanceKm * ratePerKm)),
    ratePerKm,
    minimumTk,
    classification: isMinibus ? "minibus" : isDtca ? "DTCA bus" : "Dhaka city bus",
  };
}

/** Adds separate legs, applying each leg's rate and minimum independently. */
export function estimateRideFare(ride: DirectRide | TransferRide): number | null {
  if ("first" in ride) {
    const first = estimateFare(ride.first.distanceKm, ride.first.bus.service, ride.first.bus.operator);
    const second = estimateFare(ride.second.distanceKm, ride.second.bus.service, ride.second.bus.operator);
    return first && second ? first.amountTk + second.amountTk : null;
  }

  return estimateFare(ride.distanceKm, ride.bus.service, ride.bus.operator)?.amountTk ?? null;
}