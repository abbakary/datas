/**
 * Control Plane shell — dark operational surface + shared sidebar layout.
 */
import ModuleDashboardLayout from "../../../core/ModuleDashboardLayout";
import "../cpStyles.css";

export default function CPLayout({ children }) {
  return (
    <ModuleDashboardLayout role="operator" variant="controlplane">
      <div className="cp-surface">{children}</div>
    </ModuleDashboardLayout>
  );
}
