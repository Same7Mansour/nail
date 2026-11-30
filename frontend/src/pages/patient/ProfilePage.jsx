import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import ProfileImageField from "@/components/common/ProfileImageField";
import SocialProfileHero from "@/components/common/SocialProfileHero";
import { useAuth } from "@/hooks/useAuth";
import { createProfile, getMyProfile, updateProfile } from "@/services/patientService";
import { uploadImage } from "@/services/uploadService";
import { extractErrorMessage } from "@/utils/helpers";

const createEmptyProfile = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  fullName: "",
  age: "",
  gender: "",
  phone: "",
  address: "",
  profileImage: "",
  medicalHistory: "",
  allergies: "",
  chronicDiseases: "",
  nailProblemsHistory: "",
  profileCompleted: false,
});

function PatientProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(createEmptyProfile(user));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await getMyProfile();
        const patient = response.patient;
        setForm({
          name: patient.name || user?.name || "",
          email: patient.email || user?.email || "",
          fullName: patient.fullName || "",
          age: patient.age || "",
          gender: patient.gender || "",
          phone: patient.phone || "",
          address: patient.address || "",
          profileImage: patient.profileImage || "",
          medicalHistory: patient.medicalHistory || "",
          allergies: patient.allergies || "",
          chronicDiseases: (patient.chronicDiseases || []).join(", "),
          nailProblemsHistory: patient.nailProblemsHistory || "",
          profileCompleted: Boolean(patient.profileCompleted),
        });
      } catch (err) {
        setForm(createEmptyProfile(user));
        if (err?.response?.status !== 404) {
          setError(extractErrorMessage(err, "Unable to load profile"));
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const profilePayload = {
        fullName: form.fullName,
        age: form.age === "" ? undefined : Number(form.age),
        gender: form.gender || undefined,
        phone: form.phone,
        address: form.address,
        profileImage: form.profileImage,
        medicalHistory: form.medicalHistory,
        allergies: form.allergies,
        chronicDiseases: form.chronicDiseases
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        nailProblemsHistory: form.nailProblemsHistory,
      };
      const action = form.profileCompleted ? updateProfile : createProfile;
      const response = await action(profilePayload);
      const patient = response.patient;

      setForm((current) => ({
        ...current,
        fullName: patient.fullName || "",
        age: patient.age || "",
        gender: patient.gender || "",
        phone: patient.phone || "",
        address: patient.address || "",
        profileImage: patient.profileImage || "",
        medicalHistory: patient.medicalHistory || "",
        allergies: patient.allergies || "",
        chronicDiseases: (patient.chronicDiseases || []).join(", "),
        nailProblemsHistory: patient.nailProblemsHistory || "",
        profileCompleted: true,
      }));
      updateUser({
        ...user,
        profileImage: patient.profileImage || "",
      });

      setMessage(response.message || "Profile saved successfully");
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to save profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loader label="Loading patient profile..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Patient profile" title="Your profile" />

      <SocialProfileHero
        role="patient"
        roleLabel="Patient"
        name={form.fullName || form.name}
        subtitle={form.email}
        image={form.profileImage}
        facts={[
          { label: "Phone", value: form.phone || "Not added" },
          { label: "Gender", value: form.gender || "Not added" },
          { label: "Age", value: form.age || "Not added" },
        ]}
      />

      <Card title="Account details" subtitle="Read-only fields from your patient account">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Account name" value={form.name} disabled />
          <Input label="Account email" value={form.email} disabled />
        </div>
      </Card>

      <Card title={form.profileCompleted ? "Edit profile" : "Complete profile"}>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <div className="sm:col-span-2">
            <ProfileImageField
              role="patient"
              value={form.profileImage}
              uploadImage={uploadImage}
              onUploaded={(imageUrl) =>
                setForm((current) => ({ ...current, profileImage: imageUrl }))
              }
              onRemoved={() =>
                setForm((current) => ({ ...current, profileImage: "" }))
              }
              label="Patient image"
            />
          </div>
          <Input label="Full name" name="fullName" value={form.fullName} onChange={onChange} />
          <Input label="Age" name="age" type="number" min="1" max="120" value={form.age} onChange={onChange} />
          <Input
            label="Gender"
            name="gender"
            as="select"
            value={form.gender}
            onChange={onChange}
            options={[
              { label: "Select gender", value: "" },
              { label: "Male", value: "male" },
              { label: "Female", value: "female" },
            ]}
          />
          <Input label="Phone" name="phone" value={form.phone} onChange={onChange} />
          <div className="sm:col-span-2">
            <Input label="Address" name="address" value={form.address} onChange={onChange} />
          </div>
          <div className="sm:col-span-2">
            <Input
              label="Medical history"
              name="medicalHistory"
              as="textarea"
              rows="4"
              value={form.medicalHistory}
              onChange={onChange}
            />
          </div>
          <Input label="Allergies" name="allergies" value={form.allergies} onChange={onChange} />
          <Input
            label="Chronic diseases"
            name="chronicDiseases"
            value={form.chronicDiseases}
            onChange={onChange}
            helperText="Separate multiple values with commas."
          />
          <div className="sm:col-span-2">
            <Input
              label="Nail problems history"
              name="nailProblemsHistory"
              as="textarea"
              rows="4"
              value={form.nailProblemsHistory}
              onChange={onChange}
            />
          </div>

          <div className="sm:col-span-2">
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={saving}>
              {form.profileCompleted ? "Update profile" : "Create profile"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default PatientProfilePage;
