import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Loader from "@/components/ui/Loader";
import PageHeader from "@/components/common/PageHeader";
import ProfileImageField from "@/components/common/ProfileImageField";
import SocialProfileHero from "@/components/common/SocialProfileHero";
import ClinicLocationPicker from "@/components/common/ClinicLocationPicker";
import { useAuth } from "@/hooks/useAuth";
import { getMyDoctorProfile, updateMyDoctorProfile } from "@/services/doctorService";
import { uploadImage } from "@/services/uploadService";
import { extractErrorMessage } from "@/utils/helpers";

function DoctorProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    specialization: "",
    experienceYears: "",
    profileImage: "",
    clinicAddress: "",
    workingHours: "",
    acceptingAppointments: false,
    offersPaidConsultations: false,
    consultationFee: "",
    clinicLat: "",
    clinicLng: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await getMyDoctorProfile();
        const doctor = response.doctor;
        const coords = doctor?.clinicLocation?.coordinates;
        const clinicLat = Array.isArray(coords) && coords.length === 2 ? String(coords[1]) : "";
        const clinicLng = Array.isArray(coords) && coords.length === 2 ? String(coords[0]) : "";
        setForm({
          name: doctor.name || user?.name || "",
          email: doctor.email || user?.email || "",
          phone: doctor.phone || "",
          specialization: doctor.specialization || "",
          experienceYears: doctor.experienceYears || "",
          profileImage: doctor.profileImage || "",
          clinicAddress: doctor.clinicAddress || "",
          workingHours: doctor.workingHours || "",
          acceptingAppointments: Boolean(doctor.acceptingAppointments),
          offersPaidConsultations: Boolean(doctor.offersPaidConsultations),
          consultationFee: doctor.consultationFee || "",
          clinicLat,
          clinicLng,
        });
      } catch (loadError) {
        setError(extractErrorMessage(loadError, "Unable to load doctor profile"));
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
      const response = await updateMyDoctorProfile({
        phone: form.phone,
        specialization: form.specialization,
        experienceYears: form.experienceYears,
        profileImage: form.profileImage,
        clinicAddress: form.clinicAddress,
        workingHours: form.workingHours,
        acceptingAppointments: form.acceptingAppointments,
        offersPaidConsultations: form.offersPaidConsultations,
        consultationFee: form.consultationFee,
        clinicLat: form.clinicLat,
        clinicLng: form.clinicLng,
      });

      const doctor = response.doctor;
      setForm((current) => ({
        ...current,
        phone: doctor.phone || "",
        specialization: doctor.specialization || "",
        experienceYears: doctor.experienceYears || "",
        profileImage: doctor.profileImage || "",
        clinicAddress: doctor.clinicAddress || "",
        workingHours: doctor.workingHours || "",
        acceptingAppointments: Boolean(doctor.acceptingAppointments),
        offersPaidConsultations: Boolean(doctor.offersPaidConsultations),
        consultationFee: doctor.consultationFee || "",
        clinicLat: Array.isArray(doctor?.clinicLocation?.coordinates) ? String(doctor.clinicLocation.coordinates[1] ?? "") : current.clinicLat,
        clinicLng: Array.isArray(doctor?.clinicLocation?.coordinates) ? String(doctor.clinicLocation.coordinates[0] ?? "") : current.clinicLng,
      }));
      updateUser({
        ...user,
        phone: doctor.phone || "",
        specialization: doctor.specialization || "",
        experienceYears: doctor.experienceYears || 0,
        consultationFee: doctor.consultationFee || 0,
        offersPaidConsultations: Boolean(doctor.offersPaidConsultations),
        profileImage: doctor.profileImage || "",
      });
      setMessage(response.message || "Doctor profile updated successfully");
    } catch (saveError) {
      setError(extractErrorMessage(saveError, "Unable to update doctor profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loader label="Loading doctor profile..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Doctor profile" title="Your profile" />

      <SocialProfileHero
        role="doctor"
        roleLabel="Doctor"
        name={form.name}
        subtitle={form.specialization || form.clinicAddress || form.email}
        image={form.profileImage}
        facts={[
          { label: "Phone", value: form.phone || "Not added" },
          { label: "Experience", value: form.experienceYears ? `${form.experienceYears} years` : "Not added" },
          { label: "Consultation", value: form.offersPaidConsultations ? `$${form.consultationFee || 0}` : "Disabled" },
          { label: "Email", value: form.email || "-" },
        ]}
      />

      <Card title="Account details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" value={form.name} disabled />
          <Input label="Email" value={form.email} disabled />
        </div>
      </Card>

      <Card title="Edit profile">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <div className="sm:col-span-2">
            <ProfileImageField
              role="doctor"
              value={form.profileImage}
              uploadImage={uploadImage}
              onUploaded={(imageUrl) =>
                setForm((current) => ({ ...current, profileImage: imageUrl }))
              }
              onRemoved={() =>
                setForm((current) => ({ ...current, profileImage: "" }))
              }
              label="Doctor image"
            />
          </div>
          <Input label="Phone" name="phone" value={form.phone} onChange={onChange} />
          <Input
            label="Experience years"
            name="experienceYears"
            type="number"
            min="0"
            value={form.experienceYears}
            onChange={onChange}
          />
          <div className="sm:col-span-2">
            <Input
              label="Specialization"
              name="specialization"
              value={form.specialization}
              onChange={onChange}
            />
          </div>

          <div className="sm:col-span-2">
            <div className="rounded-[28px] border border-slate-200 bg-white p-5">
              <p className="text-sm font-semibold text-slate-950">Clinic</p>
              <p className="mt-1 text-sm text-slate-500">
                Add your clinic address, working hours, and location so patients can find you on the map.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Clinic address"
                    name="clinicAddress"
                    value={form.clinicAddress}
                    onChange={onChange}
                    placeholder="Street, area, city"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Working hours"
                    name="workingHours"
                    value={form.workingHours}
                    onChange={onChange}
                    placeholder="Example: Sat-Thu 10:00 - 18:00"
                  />
                </div>

                <Input
                  label="Clinic latitude"
                  name="clinicLat"
                  value={form.clinicLat}
                  onChange={onChange}
                  placeholder="30.0444"
                />
                <Input
                  label="Clinic longitude"
                  name="clinicLng"
                  value={form.clinicLng}
                  onChange={onChange}
                  placeholder="31.2357"
                />

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <input
                      type="checkbox"
                      checked={form.acceptingAppointments}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          acceptingAppointments: event.target.checked,
                        }))
                      }
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Accepting appointments
                    </span>
                  </label>
                </div>

                <div className="sm:col-span-2 grid gap-4 rounded-[24px] border border-emerald-100 bg-emerald-50/60 p-4 dark:border-emerald-900/70 dark:bg-emerald-950/20 sm:grid-cols-2">
                  <label className="flex items-center gap-3 rounded-2xl border border-white bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
                    <input
                      type="checkbox"
                      checked={form.offersPaidConsultations}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          offersPaidConsultations: event.target.checked,
                        }))
                      }
                    />
                    <span className="text-sm font-medium text-slate-700 dark:text-white">
                      Offer paid consultations
                    </span>
                  </label>

                  <Input
                    label="Consultation fee"
                    name="consultationFee"
                    type="number"
                    min="0"
                    value={form.consultationFee}
                    onChange={onChange}
                    placeholder="Example: 25"
                    disabled={!form.offersPaidConsultations}
                  />
                </div>

                <div className="sm:col-span-2">
                  <ClinicLocationPicker
                    value={
                      form.clinicLat && form.clinicLng
                        ? { lat: Number(form.clinicLat), lng: Number(form.clinicLng) }
                        : null
                    }
                    onChange={(coords) =>
                      setForm((current) => ({
                        ...current,
                        clinicLat: String(coords.lat),
                        clinicLng: String(coords.lng),
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={saving}>
              Update profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default DoctorProfilePage;
