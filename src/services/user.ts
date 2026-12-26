import { randomUUID } from 'node:crypto';
import type { CreateUserRequest, UpdateUserProfileRequest, UserProfile } from '#contracts/user';

const users = new Map<string, UserProfile>();

export function listUsers(): UserProfile[] {
  return Array.from(users.values());
}

export function getUserById(userId: string): UserProfile | null {
  return users.get(userId) ?? null;
}

export function createUser(input: CreateUserRequest): UserProfile {
  const user: UserProfile = {
    id: randomUUID(),
    username: input.username,
    fullName: input.fullName,
  };
  users.set(user.id, user);
  return user;
}

export function updateUser(userId: string, input: UpdateUserProfileRequest): UserProfile | null {
  const current = users.get(userId);
  if (!current) return null;

  const updated: UserProfile = {
    ...current,
    ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
  };
  users.set(userId, updated);
  return updated;
}

export function deleteUser(userId: string): boolean {
  return users.delete(userId);
}
