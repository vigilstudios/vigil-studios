import { DashboardHeading } from "@/components/vigil/DashboardHeading";
import { BugReportForm } from "./BugReportForm";

export const metadata = { title: "Report a bug" };

export default function ReportABugPage() {
  return (
    <div className="max-w-2xl">
      <DashboardHeading title="Report a bug" description="Tell us what went wrong so we can look into it." />
      <BugReportForm />
    </div>
  );
}
