import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import PageHeader from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";

function AdminProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin profile"
        title="Your personal information"
        description="The backend currently does not expose admin profile view/update endpoints beyond the login response."
      />

      <Card title="Available account data" subtitle="Fields returned by admin authentication.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" value={user?.name || ""} disabled />
          <Input label="Email" value={user?.email || ""} disabled />
          <Input label="Role" value={user?.role || ""} disabled />
        </div>
      </Card>
    </div>
  );
}

export default AdminProfilePage;
