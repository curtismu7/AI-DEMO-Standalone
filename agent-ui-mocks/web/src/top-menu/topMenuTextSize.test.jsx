// The visible symbol must be part of the accessible name (WCAG 2.5.3 / Axe
// label-content-name-mismatch); the description follows it so speech input can
// still select the control by its visible text.
import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TopMenu from "./TopMenu.jsx";

for (const [surface, open, idPrefix] of [
  ["View popover", () => fireEvent.click(screen.getByTestId("view-menu")), "view"],
  ["phone sheet", () => fireEvent.click(screen.getByTestId("menu-button")), "sheet"],
]) {
  describe(`${surface} text-size stepper`, () => {
    it("keeps A− and A+ in their accessible names and changes the controlled size", () => {
      const onChange = vi.fn();
      render(<TopMenu fontSize={{ value: "M", onChange }} />);
      open();
      const { getByRole } = within(screen.getByTestId(`${idPrefix}-font-stepper`));
      const smaller = getByRole("button", { name: "A−, smaller text" });
      const larger = getByRole("button", { name: "A+, larger text" });
      expect(smaller).toHaveTextContent("A−");
      expect(larger).toHaveTextContent("A+");
      fireEvent.click(larger);
      expect(onChange).toHaveBeenCalledWith("L");
      fireEvent.click(smaller);
      expect(onChange).toHaveBeenCalledWith("S");
    });
  });
}
