export interface UserProfile {
  id: string;
  username: string;
  fullName: string;
}

export interface CreateUserRequest {
  username: string;
  fullName: string;
}

export interface UpdateUserProfileRequest {
  fullName?: string;
}

export interface UserIdParams {
  userId: string;
}
