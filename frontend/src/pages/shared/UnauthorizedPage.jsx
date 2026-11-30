import { Link } from "react-router-dom";
import Card from "@/components/ui/Card";

function UnauthorizedPage() {
  return (
    <div className="mx-auto max-w-2xl py-12">
      <Card
        title="Access denied"
        subtitle="This page is restricted by the backend role middleware."
      >
        <p className="mb-6 text-sm text-slate-500">
          Your current account does not have permission to open this page.
        </p>
        <Link to="/home" className="inline-flex rounded-2xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white">
          Back to workspace
        </Link>
      </Card>
    </div>
  );
}

export default UnauthorizedPage;
