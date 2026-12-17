import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../hooks/useAuth'
import { trpc } from '../providers/trpc'
import { Toaster } from 'sonner'
import '../admin/Admin.css'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const kicked = Boolean((location.state as { kicked?: boolean } | null)?.kicked)
  const { user, isLoading, refresh } = useAuth()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const login = trpc.auth.login.useMutation()

  useEffect(() => { if (user) navigate('/admin.html', { replace: true }) }, [user, navigate])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await login.mutateAsync({ username, password })
      await refresh()
      toast.success('تم تسجيل الدخول بنجاح')
      navigate('/admin.html', { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر تسجيل الدخول')
    }
  }

  return <main className="admin-login-page" dir="rtl">
    <Toaster position="top-center" richColors />
    <Link className="admin-login-back" to="/"><ArrowRight size={17} />العودة إلى المتجر</Link>
    <section className="admin-login-brand"><img src="/images/farsha-logo.png" alt="فرشة" /><span>إدارة المتجر والمحتوى</span></section>
    <section className="admin-login-card">
      <div className="admin-login-icon"><ShieldCheck size={27} strokeWidth={1.5} /></div>
      <div className="admin-login-heading"><h1>تسجيل دخول لوحة التحكم</h1><p>منطقة خاصة بإدارة منتجات فرشة وطلباتها ومحتواها.</p></div>
      {kicked && <div className="admin-login-notice" role="alert"><ShieldCheck size={17} /><span>تم تسجيل خروجك لأن لوحة التحكم فُتحت من جهاز آخر. سجّل الدخول من جديد للمتابعة.</span></div>}
      <form onSubmit={submit}>
        <label className="admin-field"><span>اسم المستخدم</span><div className="admin-login-input"><UserRound size={18} /><input required autoComplete="username" dir="ltr" value={username} onChange={(event) => setUsername(event.target.value)} /></div></label>
        <label className="admin-field"><span>كلمة المرور</span><div className="admin-login-input"><LockKeyhole size={18} /><input required autoComplete="current-password" dir="ltr" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
        <button className="admin-button admin-login-submit" disabled={login.isPending || isLoading}>{login.isPending ? <LoaderCircle className="spin" size={18} /> : <LockKeyhole size={18} />}{login.isPending ? 'جارٍ التحقق…' : 'تسجيل الدخول'}</button>
      </form>
      <div className="admin-login-security"><ShieldCheck size={15} /><span>اتصال محمي، وجلسة واحدة فقط — تسجيل الدخول من جهاز جديد يُخرج الأجهزة الأخرى تلقائياً.</span></div>
    </section>
    <p className="admin-login-footer">فرشة للأثاث · نظام إدارة المتجر</p>
  </main>
}
