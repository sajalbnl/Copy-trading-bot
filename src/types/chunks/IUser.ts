export enum UserRole {
  ADMIN = "ADMIN",
  STANDARD = "STANDARD",
}

export interface IUser {
  address: string;
  role: UserRole;
  telegramChatId?: string;
}
