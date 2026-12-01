import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import DiagramMock from "./DiagramMock";

describe("isolated Diagram mock harness", () => {
  test("Reset rewinds the walk and replaces its scene", () => {
    render(<DiagramMock />);
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    const before = screen.getByTestId("diagram-mock-scene");
    expect(before.textContent).toContain("Selected detail");
    expect(screen.getByTestId("step-counter")).toHaveTextContent("Step 2 of 3");
    expect(screen.getByTestId("diagram-mock-draw").style.width).not.toBe("0%");
    fireEvent.click(screen.getByRole("button", { name: "Reset positions" }));
    expect(screen.getByTestId("diagram-mock-scene")).not.toBe(before);
    expect(screen.getByTestId("step-counter")).toHaveTextContent("Step 0 of 3");
    expect(screen.getByTestId("diagram-mock-scene").textContent).not.toContain("Selected detail");
    expect(screen.getByTestId("diagram-mock-draw").style.width).toBe("0%");
  });
});
