// Text size is Small | Medium | Large only (criterion 28, owner 2026-12-06, Q8): no A− / A+ stepper.
// The same segmented control sits in the View popover and in the phone sheet.
import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TopMenu from "./TopMenu.jsx";

for (const [surface, open, idPrefix] of [
  ["View popover", () => fireEvent.click(screen.getByTestId("view-menu")), "view"],
  ["phone sheet", () => fireEvent.click(screen.getByTestId("menu-button")), "sheet"],
]) {
  describe(`${surface} text size`, () => {
    it("offers Small, Medium and Large, no stepper, and changes the controlled size", () => {
      const onChange = vi.fn();
      render(<TopMenu fontSize={{ value: "M", onChange }} />);
      open();
      expect(screen.queryByTestId(`${idPrefix}-font-stepper`)).toBeNull();
      fireEvent.click(screen.getByTestId(`${idPrefix}-font-L`));
      expect(onChange).toHaveBeenCalledWith("L");
      expect(screen.getByTestId(`${idPrefix}-font-M`)).toHaveAttribute("aria-pressed", "true");
      const group = screen.getByTestId(`${idPrefix}-font-S`).closest('[role="group"]');
      expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["Small", "Medium", "Large"]);
    });
  });
}
