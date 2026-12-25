import { ReactNode, useState } from "react";
import ProfilePicture from "../../components/ui/ProfilePicture";
import { firstApiError } from "../../features/resources/utils";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { FiArrowLeft } from "react-icons/fi";
import Swal from "../../lib/popup";
import { useTranslation } from "react-i18next";
import { api } from "../../lib/api";
import EthiopianDateField from "../../components/ui/EthiopianDateField";

type EditProfileFormData = {
  baptismal_name: string; birth_date: string; occupation: string;
  telegram: string; personal_phone: string; sms_opt_in: boolean;
  guardian_name: string; guardian_phone: string;
  emergency_name: string; emergency_phone: string; emergency_relation: string;
  home_address: string; previous_church: string; activity_serving: string;
  confession_father: string; is_deacon: boolean;
};

/** A titled group of fields, so the form says what each part is for. */
const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="rounded-2xl border border-border p-4 sm:p-5">
    <h2 className="text-base font-semibold text-foreground">{title}</h2>
    {hint && <p className="mb-4 mt-0.5 text-sm text-muted-foreground">{hint}</p>}
    <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${hint ? "" : "mt-4"}`}>{children}</div>
  </section>
);

const EditProfile = () => {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const genderLabel = user?.gender === "M" || user?.gender === "Male" ? t("gender_m") : user?.gender === "F" || user?.gender === "Female" ? t("gender_f") : "";
  const p = user?.profile;

  const [formData, setFormData] = useState<EditProfileFormData>({
    baptismal_name: p?.baptismal_name || "", birth_date: p?.birth_date || "", occupation: p?.occupation || "",
    telegram: p?.telegram || "", personal_phone: p?.personal_phone || "", sms_opt_in: Boolean(p?.sms_opt_in),
    guardian_name: p?.guardian_name || "", guardian_phone: p?.guardian_phone || "",
    emergency_name: p?.emergency_name || "", emergency_phone: p?.emergency_phone || "", emergency_relation: p?.emergency_relation || "",
    home_address: p?.home_address || "", previous_church: p?.previous_church || "", activity_serving: p?.activity_serving || "",
    confession_father: p?.confession_father || "", is_deacon: Boolean(p?.is_deacon),
  });
  // What each box held when the page opened. A box that HAD a value and is now empty must be sent as empty,
  // or the old value could never be removed. A box that was empty from the start is not sent at all.
  const [opened] = useState(formData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState(p?.profile_image || "");
  const choosePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setPhoto(file); setPhotoPreview(URL.createObjectURL(file)); }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      if (photo) fd.append("profile_image", photo);
      // [box on this page, field name on the server]
      const boxes: [keyof EditProfileFormData, string][] = [
        ["baptismal_name", "baptismal_name"], ["birth_date", "birth_date"], ["occupation", "occupation"],
        ["telegram", "telegram_username"], ["personal_phone", "personal_phone"],
        ["guardian_name", "guardian_name"], ["guardian_phone", "guardian_phone"],
        ["emergency_name", "emergency_name"], ["emergency_phone", "emergency_phone"], ["emergency_relation", "emergency_relation"],
        ["home_address", "home_address"], ["previous_church", "previous_church"], ["activity_serving", "activity_serving"],
        ["confession_father", "confession_father"],
      ];
      boxes.forEach(([box, field]) => {
        const now = String(formData[box] ?? "").trim();
        const before = String(opened[box] ?? "").trim();
        if (now || before) fd.append(field, now); // "" clears a value that was there before
      });
      fd.append("sms_opt_in", String(formData.sms_opt_in));
      fd.append("is_deacon", String(formData.is_deacon));
      await api.updateProfile(fd);
      const refreshedUser = await api.getUser();
      setUser(refreshedUser);
      Swal.fire({ icon: "success", title: t("profile_updated"), text: t("profile_update_success"), confirmButtonColor: "hsl(var(--accent))" });
      navigate("/dashboard/profile");
    } catch (error: any) {
      Swal.fire({ icon: "error", title: t("update_failed"), text: firstApiError(error?.response?.data) || error?.message || t("something_went_wrong"), confirmButtonColor: "hsl(var(--accent))" });
    } finally { setIsSubmitting(false); }
  };

  const labelClass = "block text-sm font-medium text-foreground mb-1.5";
  const hintClass = "mt-1 text-xs text-muted-foreground";
  const optional = <span className="font-normal text-muted-foreground"> {t("prof_optional", "(optional)")}</span>;

  /** A plain text box with a label, an example in it, and an optional hint. */
  const text = (name: keyof EditProfileFormData, label: string, placeholder: string, opts: { optional?: boolean; hint?: string; type?: string } = {}) => (
    <div>
      <label className={labelClass} htmlFor={`f-${name}`}>{label}{opts.optional && optional}</label>
      <input id={`f-${name}`} type={opts.type || "text"} name={name} value={String(formData[name] ?? "")} onChange={handleChange} placeholder={placeholder} className="input" />
      {opts.hint && <p className={hintClass}>{opts.hint}</p>}
    </div>
  );

  /** A value that was set at sign-up and cannot be changed here. */
  const fixed = (label: string, value: string) => (
    <div>
      <label className={labelClass}>{label}</label>
      <input type="text" readOnly disabled value={value} className="input" />
    </div>
  );

  /** A tick box with a title and an optional explanation. */
  const tick = (name: "sms_opt_in" | "is_deacon", title: string, help?: string) => (
    <div className="md:col-span-2">
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={formData[name]} onChange={(e) => setFormData((prev) => ({ ...prev, [name]: e.target.checked }))} className="mt-1 h-4 w-4" />
        <span>
          <span className="block text-sm font-medium text-foreground">{title}</span>
          {help && <span className="block text-xs text-muted-foreground">{help}</span>}
        </span>
      </label>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/dashboard/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition">
          <FiArrowLeft className="h-4 w-4" /> {t("back_to_profile")}
        </Link>
      </div>

      <div className="card">
        <h1 className="text-xl font-bold text-foreground mb-1">{t("edit_profile")}</h1>
        <p className="mb-6 text-sm text-muted-foreground">{t("prof_intro")}</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Photo */}
          <div className="flex items-center gap-4 sm:gap-5">
            <ProfilePicture src={photoPreview} name={user?.full_name || ""} className="h-20 w-20 flex-shrink-0 rounded-2xl border-2 border-accent/30 text-3xl" />
            <div className="min-w-0 flex-1">
              <label className={labelClass} htmlFor="f-photo">{t("change_photo")}</label>
              <input id="f-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto}
                className="block w-full max-w-full text-sm text-muted-foreground file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-accent file:text-accent-foreground hover:file:bg-accent-hover file:cursor-pointer" />
              <p className={hintClass}>{t("prof_photo_hint", "A clear photo of your face. Without one, your first initial is shown.")}</p>
            </div>
          </div>

          <Section title={t("prof_sec_about", "About you")} hint={t("prof_sec_about_hint")}>
            {fixed(t("full_name_label"), user?.full_name || "")}
            {fixed(t("email_address"), user?.email || "")}
            {fixed(t("gender_label"), genderLabel)}
            {text("baptismal_name", t("prof_baptismal_name"), t("prof_baptismal_ph"), { optional: true })}
            <div>
              <label className={labelClass} htmlFor="f-birth_date">{t("prof_birth_date")}</label>
              <EthiopianDateField id="f-birth_date" value={formData.birth_date} onChange={(iso) => setFormData((prev) => ({ ...prev, birth_date: iso }))} />
              <p className={hintClass}>{t("prof_birth_hint")}</p>
            </div>
            {text("occupation", t("prof_occupation"), t("prof_occupation_ph"), { optional: true })}
          </Section>

          <Section title={t("prof_sec_contact", "How we reach you")}>
            {text("personal_phone", t("prof_phone", "Your phone number"), t("prof_phone_ph", "e.g. 0911 223 344"), { hint: t("prof_phone_hint", "Used only if you tick the SMS box below.") })}
            {text("telegram", t("telegram"), t("telegram_placeholder", "@username"), { optional: true })}
            {text("home_address", t("home_address"), t("prof_address_ph", "Town or sub-city"), { optional: true })}
            {tick("sms_opt_in", t("sms_opt_in_label"), t("sms_opt_in_help"))}
          </Section>

          <Section title={t("prof_sec_guardian")} hint={t("prof_sec_guardian_hint")}>
            {text("guardian_name", t("prof_guardian_name"), t("prof_em_name_ph", "Name of a parent or guardian"))}
            {text("guardian_phone", t("prof_guardian_phone"), t("prof_phone_ph", "e.g. 0911 223 344"))}
          </Section>

          <Section title={t("prof_sec_emergency", "Emergency contact")} hint={t("prof_sec_emergency_hint", "Someone we can call if we cannot reach you, such as a parent or guardian.")}>
            {text("emergency_name", t("prof_em_name", "Contact name"), t("prof_em_name_ph", "Name of a parent or guardian"), { optional: true })}
            {text("emergency_phone", t("prof_em_phone", "Contact phone number"), t("prof_phone_ph", "e.g. 0911 223 344"), { optional: true })}
            {text("emergency_relation", t("relationship"), t("prof_em_rel_ph", "e.g. Mother, Father, Brother"), { optional: true })}
          </Section>

          <Section title={t("spiritual_information")} hint={t("prof_sec_more_hint")}>
            {text("confession_father", t("confession_father"), t("prof_confession_ph", "Your spiritual father's name"), { optional: true })}
            {text("previous_church", t("previous_church"), t("prof_church_ph"), { optional: true })}
            {text("activity_serving", t("activities_serving"), t("prof_activity_ph"), { optional: true })}
            {tick("is_deacon", t("prof_is_deacon"))}
          </Section>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? t("saving") : t("save_changes")}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditProfile;
