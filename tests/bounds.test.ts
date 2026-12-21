import { describe, expect, it } from "vitest";
import { advanceSimulation, createSimulation, injectFault } from "@/lib/simulation/engine";
import { MAX_ALERTS, MAX_INCIDENTS, MAX_SAMPLES } from "@/lib/simulation/types";

describe("bounded retention", () => {
  it("keeps engine collections bounded after ten simulated minutes", () => {
    let state = createSimulation(42);
    for (let tick = 0; tick < 600; tick += 1) {
      if (tick % 5 === 0) {
        state = injectFault(state, {
          type: "latency",
          target: "api",
          intensity: 50,
          duration: 20,
        });
      }
      state = advanceSimulation(state, 1);
    }
    expect(state.samples.length).toBeLessThanOrEqual(MAX_SAMPLES);
    expect(state.alerts.length).toBeLessThanOrEqual(MAX_ALERTS);
    expect(state.incidents.length).toBeLessThanOrEqual(MAX_INCIDENTS);
  });
});
