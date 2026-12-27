export const workflows = {
  dispatch: { name: "Order to dispatch", systems: ["Storefront", "Inventory", "Shipping"], action: "Release sample order", result: "Shipment created", detail: "The dispatch desk receives a shipping reference and the order is ready for handover." },
  appointment: { name: "Intake to follow-up", systems: ["Intake form", "Calendar", "Reminders"], action: "Confirm sample visit", result: "Reminder queued", detail: "The calendar reserves the appointment and schedules a reminder for the client." },
  release: { name: "Feedback to release", systems: ["Feedback inbox", "Issue tracker", "Release notes"], action: "Publish sample release", result: "Release published", detail: "The issue tracker marks the feature shipped and the release notes include the change." }
};
export type WorkflowKey = keyof typeof workflows;
export function isWorkflowKey(value: unknown): value is WorkflowKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(workflows, value);
}
