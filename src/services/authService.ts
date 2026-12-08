export type AuthUser = {
    id: number
    name: string
    email: string
    avatar?: string
}

type DemoAccount = AuthUser & {
    salt: string
    passwordHash: string
}

const accountsKey = 'goc-tin-demo-accounts'
const demoUser: AuthUser = {
    id: 1,
    name: '3ae test',
    email: '3aetest@example.com',
}

function readAccounts(): DemoAccount[] {
    return JSON.parse(localStorage.getItem(accountsKey) ?? '[]')
}

async function hashPassword(password: string, salt: string) {
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
        'raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'],
    )
    const hash = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600_000 },
        key,
        256,
    )
    return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function login(email: string, password: string): Promise<AuthUser> {
    const normalizedEmail = email.trim().toLowerCase()
    if (normalizedEmail === demoUser.email && password === 'Test1234') {
        return demoUser
    }

    const account = readAccounts().find((item) => item.email === normalizedEmail)
    if (!account || await hashPassword(password, account.salt) !== account.passwordHash) {
        throw new Error('Email hoặc mật khẩu không đúng.')
    }

    return { id: account.id, name: account.name, email: account.email }
}

export async function register(
    name: string,
    email: string,
    password: string,
): Promise<AuthUser> {
    const trimmedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()
    if (!trimmedName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || password.length < 8) {
        throw new Error('Nhập họ tên, email hợp lệ và mật khẩu ít nhất 8 ký tự.')
    }

    const salt = crypto.randomUUID()
    const passwordHash = await hashPassword(password, salt)
    const accounts = readAccounts()
    if (normalizedEmail === demoUser.email || accounts.some((item) => item.email === normalizedEmail)) {
        throw new Error('Email này đã được đăng ký.')
    }

    const id = Math.max(Date.now(), ...accounts.map((item) => item.id + 1))
    const user = { id, name: trimmedName, email: normalizedEmail }
    localStorage.setItem(accountsKey, JSON.stringify([...accounts, { ...user, salt, passwordHash }]))
    return user
}
