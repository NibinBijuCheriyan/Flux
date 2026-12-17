import { useState } from 'react'
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Lock, LogIn, Mail, UserPlus } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { UI_STRINGS } from '../../lib/uiStrings'

const S = UI_STRINGS.login

type LoginProps = {
    passwordRecovery?: boolean
}

export function Login({ passwordRecovery = false }: LoginProps) {
    const {
        signIn,
        signUp,
        requestPasswordReset,
        verifyPasswordResetOtp,
        updatePassword,
        signOut,
    } = useAuth()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [otp, setOtp] = useState('')
    const [loading, setLoading] = useState(false)
    const [isRegistering, setIsRegistering] = useState(false)
    const [isForgotPassword, setIsForgotPassword] = useState(false)
    const [otpSent, setOtpSent] = useState(false)
    const [otpVerified, setOtpVerified] = useState(false)
    const [resetCompleted, setResetCompleted] = useState(false)
    const [message, setMessage] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [role, setRole] = useState<'employee' | 'owner'>('employee')
    const [verificationSent, setVerificationSent] = useState(false)

    const clearFeedback = () => {
        setMessage('')
        setErrorMessage('')
    }

    const showError = (error: unknown) => {
        setErrorMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        clearFeedback()
        setLoading(true)
        try {
            if (isRegistering) {
                const { error } = await signUp(email, password, role)
                if (error) throw error
                setVerificationSent(true)
            } else {
                const { error } = await signIn(email, password)
                if (error) throw error
            }
        } catch (error: unknown) {
            showError(error)
        } finally {
            setLoading(false)
        }
    }

    const sendResetOtp = async () => {
        clearFeedback()
        setLoading(true)
        try {
            const { error } = await requestPasswordReset(email.trim())
            if (error) throw error
            setOtpSent(true)
            setMessage('If an account exists for that email, a password reset code has been sent.')
        } catch (error: unknown) {
            showError(error)
        } finally {
            setLoading(false)
        }
    }

    const handleRequestOtp = async (e: React.FormEvent) => {
        e.preventDefault()
        await sendResetOtp()
    }

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault()
        clearFeedback()
        setLoading(true)
        try {
            const { error } = await verifyPasswordResetOtp(email.trim(), otp.trim())
            if (error) throw error
            setOtpVerified(true)
            setMessage('Email verified. Choose a new password.')
        } catch (error: unknown) {
            showError(error)
        } finally {
            setLoading(false)
        }
    }

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault()
        clearFeedback()
        if (password !== confirmPassword) {
            setErrorMessage('The passwords do not match.')
            return
        }

        setLoading(true)
        try {
            const { error } = await updatePassword(password)
            if (error) throw error
            setResetCompleted(true)
            await signOut()
        } catch (error: unknown) {
            showError(error)
        } finally {
            setLoading(false)
        }
    }

    const startForgotPassword = () => {
        clearFeedback()
        setIsForgotPassword(true)
        setIsRegistering(false)
        setOtpSent(false)
        setOtpVerified(false)
        setResetCompleted(false)
        setOtp('')
        setPassword('')
        setConfirmPassword('')
    }

    const returnToSignIn = () => {
        clearFeedback()
        setIsForgotPassword(false)
        setIsRegistering(false)
        setOtpSent(false)
        setOtpVerified(false)
        setResetCompleted(false)
        setOtp('')
        setPassword('')
        setConfirmPassword('')
    }

    if (verificationSent) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <div className="card max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Mail className="w-8 h-8 text-green-600" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Check Your Email</h2>
                    <p className="text-gray-600 mb-4">
                        We've sent a verification link to <strong>{email}</strong>. Click the link to activate your account.
                    </p>
                    <button
                        onClick={() => { setVerificationSent(false); setIsRegistering(false) }}
                        className="btn-secondary w-full"
                    >
                        Back to Sign In
                    </button>
                </div>
            </div>
        )
    }

    if (resetCompleted) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <div className="card max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Password Updated</h2>
                    <p className="text-gray-600 mb-6">Your password has been changed. Sign in with your new password.</p>
                    <button onClick={returnToSignIn} className="btn-primary w-full">
                        Back to Sign In
                    </button>
                </div>
            </div>
        )
    }

    const changingPassword = passwordRecovery || otpVerified
    const resetRequest = isForgotPassword && !changingPassword

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="card max-w-md w-full">
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-6">
                        <img src="/logo.png" alt="Flux Logo" className="h-12 w-auto object-contain" />
                    </div>
                    <p className="text-gray-600">
                        {changingPassword
                            ? 'Choose a new password for your account'
                            : resetRequest
                                ? 'We’ll email you a one-time reset code'
                                : isRegistering
                                    ? 'Create your account'
                                    : S.signInSubtitle}
                    </p>
                </div>

                {changingPassword ? (
                    <form onSubmit={handleUpdatePassword} className="space-y-6">
                        <div>
                            <label className="label" htmlFor="new-password">New Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    id="new-password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input pl-10"
                                    placeholder="Enter a new password"
                                    autoComplete="new-password"
                                    minLength={6}
                                    required
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Use at least 6 characters.</p>
                        </div>
                        <div>
                            <label className="label" htmlFor="confirm-password">Confirm New Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    id="confirm-password"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="input pl-10"
                                    placeholder="Enter the new password again"
                                    autoComplete="new-password"
                                    minLength={6}
                                    required
                                />
                            </div>
                        </div>
                        {message && <p role="status" className="text-sm text-green-700">{message}</p>}
                        {errorMessage && <p role="alert" className="text-sm text-red-600">{errorMessage}</p>}
                        <button type="submit" disabled={loading} className="btn-primary w-full">
                            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Updating Password...</> : 'Update Password'}
                        </button>
                    </form>
                ) : resetRequest ? (
                    <>
                        <form onSubmit={otpSent ? handleVerifyOtp : handleRequestOtp} className="space-y-6">
                            <div>
                                <label className="label" htmlFor="reset-email">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        id="reset-email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="input pl-10"
                                        placeholder={S.emailPlaceholder}
                                        autoComplete="email"
                                        required
                                        disabled={otpSent}
                                    />
                                </div>
                            </div>
                            {otpSent && (
                                <div>
                                    <label className="label" htmlFor="reset-otp">Email Verification Code</label>
                                    <div className="relative">
                                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            id="reset-otp"
                                            type="text"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
                                            className="input pl-10"
                                            placeholder="Enter the code from your email"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            required
                                        />
                                    </div>
                                </div>
                            )}
                            {message && <p role="status" className="text-sm text-green-700">{message}</p>}
                            {errorMessage && <p role="alert" className="text-sm text-red-600">{errorMessage}</p>}
                            <button type="submit" disabled={loading} className="btn-primary w-full">
                                {loading ? (
                                    <><Loader2 className="w-5 h-5 animate-spin" /> {otpSent ? 'Verifying Code...' : 'Sending Code...'}</>
                                ) : otpSent ? 'Verify Code' : 'Send Reset Code'}
                            </button>
                        </form>
                        {otpSent && (
                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => void sendResetOtp()}
                                className="w-full mt-3 text-sm text-blue-600 hover:text-blue-800 font-medium disabled:opacity-50"
                            >
                                Resend code
                            </button>
                        )}
                        <button onClick={returnToSignIn} className="w-full mt-4 flex items-center justify-center gap-2 text-sm text-gray-600 hover:text-gray-900">
                            <ArrowLeft className="w-4 h-4" /> Back to Sign In
                        </button>
                    </>
                ) : (
                    <>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="label" htmlFor="login-email">{S.emailLabel}</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        id="login-email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="input pl-10"
                                        placeholder={S.emailPlaceholder}
                                        autoComplete="email"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <label className="label" htmlFor="login-password">{S.passwordLabel}</label>
                                    {!isRegistering && (
                                        <button type="button" onClick={startForgotPassword} className="text-sm text-blue-600 hover:text-blue-800 font-medium">
                                            Forgot password?
                                        </button>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <input
                                        id="login-password"
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="input pl-10"
                                        placeholder={S.passwordPlaceholder}
                                        autoComplete={isRegistering ? 'new-password' : 'current-password'}
                                        required
                                        minLength={6}
                                    />
                                </div>
                            </div>

                            {isRegistering && (
                                <div>
                                    <label className="label">Role</label>
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setRole('employee')}
                                            className={`flex-1 py-2.5 px-4 rounded-lg border-2 text-sm font-medium transition-all ${role === 'employee'
                                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                                }`}
                                        >
                                            Employee
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setRole('owner')}
                                            className={`flex-1 py-2.5 px-4 rounded-lg border-2 text-sm font-medium transition-all ${role === 'owner'
                                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                                }`}
                                        >
                                            Owner
                                        </button>
                                    </div>
                                </div>
                            )}

                            {errorMessage && <p role="alert" className="text-sm text-red-600">{errorMessage}</p>}
                            <button type="submit" disabled={loading} className="btn-primary w-full">
                                {loading ? (
                                    <><Loader2 className="w-5 h-5 animate-spin" /> {isRegistering ? 'Creating Account...' : S.signingInButton}</>
                                ) : (
                                    <span className="flex items-center justify-center gap-2">
                                        {isRegistering ? <><UserPlus className="w-5 h-5" /> Create Account</> : <><LogIn className="w-5 h-5" /> {S.signInButton}</>}
                                    </span>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 text-center">
                            <button
                                onClick={() => {
                                    clearFeedback()
                                    setIsRegistering(!isRegistering)
                                }}
                                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                            >
                                {isRegistering ? 'Already have an account? Sign In' : "Don't have an account? Register"}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
