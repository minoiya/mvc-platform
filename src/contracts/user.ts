export interface UserProfile {
  id: string;
  isAdmin: boolean;
  username: string;
  fullName: string;
}

export interface CreateUserRequest {
  username: string;
  fullName: string;
  password: string;
}

export interface UpdateUserProfileRequest {
  fullName?: string;
}

export interface SetUserAdminRequest {
  isAdmin: boolean;
}

export interface UserIdParams {
  userId: string;
}
