import bcrypt from "bcryptjs";

const DUMMY_HASH = bcrypt.hashSync('123blabla', 12);

export function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
    return bcrypt.compare(password, hash ?? DUMMY_HASH);
}