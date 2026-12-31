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

export interface DataTableResponse<T> {
  draw: number;
  recordsTotal: number;
  recordsFiltered: number;
  data: T[];
}

export interface ListUsersDataTableQuery {
  draw: number;
  start: number;
  length: number;
  search?: string;
  orderBy?: 'username' | 'fullName' | 'isAdmin' | 'createdAt';
  orderDir?: 'asc' | 'desc';
}
