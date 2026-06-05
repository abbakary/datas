/**
 * Editorial workspace shell — mirrors Control Plane surface styling for editors.
 */
import ModuleDashboardLayout from "../../../core/ModuleDashboardLayout";
import "../../controlplane/cpStyles.css";
import "../editorialStyles.css";

export default function EditorCPLayout({ children }) {
  return (
    <ModuleDashboardLayout role="editor">
      <div className="cp-surface editorial-surface">{children}</div>
    </ModuleDashboardLayout>
  );
}
