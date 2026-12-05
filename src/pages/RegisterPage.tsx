import './LoginPage.css'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { register } from '../services/authService'

export default function RegisterPage() {
    const navigate = useNavigate()
    const location = useLocation()
    const returnTo = location.state?.returnTo
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (isLoading) return

        const formData = new FormData(event.currentTarget)
        const name = String(formData.get('name') ?? '').trim()
        const email = String(formData.get('email') ?? '').trim()
        const password = String(formData.get('password') ?? '')
        const confirmPassword = String(formData.get('confirmPassword') ?? '')

        if (!name) {
            setError('Vui lòng nhập họ tên.')
            return
        }

        if (password !== confirmPassword) {
            setError('Hai mật khẩu không khớp.')
            return
        }

        setError('')
        setIsLoading(true)

        try {
            await register(name, email, password)
            navigate('/dang-nhap', {
                replace: true,
                state: { registered: true, returnTo },
            })
        } catch (caughtError) {
            setError(
                caughtError instanceof Error
                    ? caughtError.message
                    : 'Đăng ký thất bại.',
            )
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <section className="login-page">
            <h1>Đăng ký</h1>

            <form onSubmit={handleSubmit}>
                <label htmlFor="register-name">Họ tên</label>
                <input id="register-name" name="name" autoComplete="name" required />

                <label htmlFor="register-email">Email</label>
                <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                />

                <label htmlFor="register-password">Mật khẩu</label>
                <input
                    id="register-password"
                    name="password"
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    required
                />

                <label htmlFor="register-confirm">Nhập lại mật khẩu</label>
                <input
                    id="register-confirm"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                />

                {error && <p role="alert">{error}</p>}

                <button type="submit" disabled={isLoading}>
                    {isLoading ? 'Đang đăng ký…' : 'Đăng ký'}
                </button>
            </form>

            <p>
                Đã có tài khoản?{' '}
                <Link to="/dang-nhap" state={{ returnTo }}>
                    Đăng nhập
                </Link>
            </p>
        </section>
    )
}