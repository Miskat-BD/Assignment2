export type Role = "attendee" | "organizer"
export interface IUser {
    name: string,
    email: string,
    password: string,
    role?: Role
}