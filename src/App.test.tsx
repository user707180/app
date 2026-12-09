import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("shows the API URL it was given", () => {
    render(<App apiBaseUrl="https://api.example.com/api/v1" />);
    expect(screen.getByText(/api\.example\.com/)).toBeInTheDocument();
  });
});
