import { Link } from "react-router-dom";
import Card from "@/components/ui/Card";

function NotFoundPage() {
  return (
    <div className="page-shell max-w-2xl py-12">
      <Card title="Page not found" subtitle="The route you requested does not exist in the frontend workspace.">
        <Link
          to="/"
          className="inline-flex rounded-2xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white"
        >
          Go home
        </Link>
      </Card>
    </div>
  );
}

export default NotFoundPage;
