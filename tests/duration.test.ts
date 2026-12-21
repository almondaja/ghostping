import { describe, expect, it } from "vitest";
import { advanceSimulation, createSimulation, injectFault } from "@/lib/simulation/engine";

describe("fault duration", () => {
  it("keeps a one-second downtime active for one probe before recovery", () => {
    let state = injectFault(createSimulation(1), {
      type: "downtime",
      target: "db",
      intensity: 100,
      duration: 1,
    });
    state = advanceSimulation(state, 1);
    expect(state.nodes.find((node) => node.id === "db")?.status).toBe("down");
    expect(state.samples.at(-1)?.probes.find((probe) => probe.node === "db")?.status).toBe("down");
    state = advanceSimulation(state, 1);
    expect(state.nodes.find((node) => node.id === "db")?.status).not.toBe("down");
    expect(state.incidents[0]?.resolved).toBe(true);
    expect(state.incidents[0]?.end).toBe(1);
  });
});
