// src/services/api.real.js
import { toFrontRoles } from "../features/auth/roles";
import i18n from './i18n';
import axiosInstance from './axios';
import { AuthUser } from '../types';
export const BACKEND_PAGE_SIZE = 20;

// Helper to combine user and profile
const combineUserWithProfile = (userData: Record<string, any>, profileData: Record<string, any>, membershipData: Record<string, any> | null): AuthUser => {
  // first, middle (often empty) and last name, with single spaces
  const full_name = [userData.first_name, userData.middle_name, userData.last_name].filter(Boolean).join(' ');

  const status: 'graduated' | 'active' = profileData?.status === 'GRADUATED' ? 'graduated' : 'active';

  // Derive role from backend roles array (e.g. ["Student"], ["DepartmentHead"])
  // Super Admin gets the admin console (/dashboard/admin) and takes priority over every other role.
  const backendRoles: string[] = userData.roles || [];
  let role = 'student'; // default
  if (backendRoles.includes('SuperAdmin')) {
    role = 'Super_admin';
  } else if (backendRoles.includes('DepartmentHead')) {
    role = 'service_admin';
  } else if (backendRoles.includes('Counselor')){
    role = 'QA_counselor';
  } else if (backendRoles.includes('Teacher')){
    role = 'teacher'
  } else if (backendRoles.includes('CommunicationOfficer')){
    role = 'QA_moderator'
  } else if (backendRoles.includes('EventOrganizer')){
    role = 'Event_manager'
  } else if (backendRoles.includes('EducationHead')){
    role = 'Course_coordinator'
  } 


  return {
    id: userData.id,
    full_name,
    email: userData.email,
    gender: userData.gender === 'M' ? 'Male' : (userData.gender === 'F' ? 'Female' : ''),
    role,
    roles: toFrontRoles(backendRoles),
    setup: userData.setup ?? null,
    profile: {
      baptismal_name: profileData?.baptismal_name || '',
      profile_image: profileData?.profile_image || null,
      batch: profileData?.batch_year ? `${profileData.batch_year} Year` : '',
      batch_year: profileData?.batch_year ?? null,
      department: profileData?.department || '',
      department_is_stage: Boolean(profileData?.department_is_stage),
      can_choose_year: Boolean(profileData?.can_choose_year),
      telegram: profileData?.telegram_username || '',
      personal_phone: profileData?.personal_phone || '',
      sms_opt_in: Boolean(profileData?.sms_opt_in),
      emergency_name: profileData?.emergency_name || '',
      emergency_phone: profileData?.emergency_phone || '',
      emergency_relation: profileData?.emergency_relation || '',
      home_address: profileData?.home_address || '',
      previous_church: profileData?.previous_church || '',
      activity_serving: profileData?.activity_serving || '',
      dorm_block_room: profileData?.dorm_block && profileData?.dorm_room ? `Block ${profileData.dorm_block} - Room ${profileData.dorm_room}` : '',
      confession_father: profileData?.confession_father || '',
      birth_date: profileData?.birth_date || '',
      occupation: profileData?.occupation || '',
      guardian_name: profileData?.guardian_name || '',
      guardian_phone: profileData?.guardian_phone || '',
      is_deacon: Boolean(profileData?.is_deacon),
      member_status: profileData?.status || 'LEARNER',
      level: profileData?.level ?? null,
      joined_on: profileData?.joined_on || '',
      status: status,
      assignedGroup: membershipData?.service_group_name || null, // populated from membership endpoint
    },
  };
};

export const api = {
  getUser: async (): Promise<AuthUser> => {
    // The three requests are independent, so run them in parallel (the page
    // stays on the loading screen until all of them are done).
    const [userResponse, profileData, membershipData] = await Promise.all([
      axiosInstance.get('/auth/users/me/'),
      // Student profile: may not exist yet (user may need onboarding)
      axiosInstance.get('/api/student/profiles/me/').then((r) => r.data).catch(() => {
        console.warn('Student profile not found. User may need onboarding.');
        return {};
      }),
      // Service group membership: 404 just means "not assigned to a group"
      axiosInstance.get('/api/service/groups/my-membership/').then((r) => r.data).catch(() => null),
    ]);

    return combineUserWithProfile(userResponse.data, profileData, membershipData);
  },

  login: async (email: string, password: string): Promise<{ success: boolean; user: AuthUser }> => {
    // 1. Clear old state to ensure the interceptor doesn't send a stale token
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');

    // 2. Authenticate
    let response;
    try {
      response = await axiosInstance.post('/auth/jwt/create/', { username: email, password });
    } catch (error: any) {
      if (error.response && error.response.status === 401) {
        const wrong: any = new Error(i18n.t("login_wrong"));
        wrong.code = "wrong_credentials";
        throw wrong;
      }
      throw error;
    }

    const { access, refresh } = response.data;

    // 3. Persist tokens
    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);

    // 4. Fetch the full user object
    // Because getUser() uses axiosInstance, it will trigger the interceptor, 
    // which will find the NEW token in localStorage.
    try {
      const combinedUser = await api.getUser();
      return { success: true, user: combinedUser };
    } catch (error) {
      console.error("Critical: Auth succeeded but profile fetch failed.", error);
      throw new Error("Login successful, but failed to load user profile. Please try refreshing.");
    }
  },

  register: async (userData: Record<string, any>): Promise<{ success: boolean; user: AuthUser }> => {
    const payload = {
      username: userData.email,
      first_name: userData.first_name,
      middle_name: userData.middle_name,
      last_name: userData.last_name,
      email: userData.email,
      gender: userData.gender, // M or F
      password: userData.password,
      re_password: userData.password, // Required by Djoser default config
    };

    console.log('🚀 Sending registration payload:', payload);

    try {
      const response = await axiosInstance.post('/auth/users/', payload);
      return await api.login(userData.email, userData.password);
    } catch (error: any) {
      console.error(' Registration error response:', error.response?.data);
      throw error;
    }
  },
  requestPasswordReset: async (email: string) => {
    await axiosInstance.post('/auth/users/reset_password/', { email });
    return { success: true };
  },

  requestPasswordResetConfirm: async (
    uid: string,
    token: string,
    new_password: string,
    re_new_password: string
  ) => {
    await axiosInstance.post('/auth/users/reset_password_confirm/', {
      uid,
      token,
      new_password,
      re_new_password,
    });
    return { success: true };
  },

  updateProfile: async (profileData: Record<string, any>) => {
    // Sending PATCH to /me/ endpoint since that's what we mapped in the backend
    const response = await axiosInstance.patch('/api/student/profiles/me/', profileData);
    return response.data;
  },

  // the signed-in person's own email and password page
  getAccountStatus: async () => (await axiosInstance.get('/api/account/status/')).data,
  requestEmailCode: async (email: string, currentPassword: string) =>
    (await axiosInstance.post('/api/account/email-code/', { email, current_password: currentPassword })).data,
  saveNames: async (names: { first_name: string; middle_name: string; last_name: string; gender: string }) =>
    (await axiosInstance.post('/api/account/names/', names)).data,
  confirmEmail: async (code: string) => (await axiosInstance.post('/api/account/confirm-email/', { code })).data,
  changePassword: async (currentPassword: string, newPassword: string) =>
    (await axiosInstance.post('/api/account/change-password/', { current_password: currentPassword, new_password: newPassword })).data,
};
