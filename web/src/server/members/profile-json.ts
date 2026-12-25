import type { MemberProfile, User } from "../../generated/prisma/client";
import { levelBrief } from "../education/levels.ts";
import { avatarUrl } from "../files/storage.ts";

const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : null);

/** What the screens receive about a member's profile. */
export function profileJson(profile: MemberProfile & { level?: { id: number; name: string; nameAm: string | null } | null }, user: User) {
  return {
    id: profile.id,
    user: user.id,
    user_email: user.email,
    first_name: user.firstName,
    middle_name: user.middleName,
    last_name: user.lastName,
    gender: user.gender,
    profile_image: avatarUrl(profile.photoUrl), // a small square version, made by the file storage
    baptismal_name: profile.baptismalName,
    birth_date: day(profile.birthDate),
    personal_phone: profile.phone,
    telegram_username: profile.telegram,
    home_address: profile.address,
    occupation: profile.occupation,
    sms_opt_in: profile.smsOptIn,
    guardian_name: profile.guardianName,
    guardian_phone: profile.guardianPhone,
    emergency_name: profile.emergencyName,
    emergency_phone: profile.emergencyPhone,
    emergency_relation: profile.emergencyRelation,
    confession_father: profile.confessionFather,
    is_deacon: profile.isDeacon,
    previous_church: profile.previousSundaySchool,
    activity_serving: profile.serving,
    level: levelBrief(profile.level),
    status: profile.status,
    joined_on: day(profile.joinedOn),
    created_at: profile.createdAt,
    updated_at: profile.updatedAt,
    // Still read by the older screens; they have no meaning in a Sunday school and go away with those screens.
    batch_year: null,
    department: "",
    department_is_stage: false,
    can_choose_year: false,
    dorm_block: null,
    dorm_room: null,
  };
}
