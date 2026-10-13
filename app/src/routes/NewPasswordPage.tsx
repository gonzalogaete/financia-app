import { useNavigate } from '@tanstack/react-router'
import { Logo } from '@/components/layout/Logo'
import { Card } from '@/components/ui/Card'
import { PasswordForm } from '@/features/auth/components/PasswordForm'

/** `/clave-nueva`: destino del correo de recuperación (Supabase abre la sesión con el enlace). */
export function NewPasswordPage() {
  const navigate = useNavigate()
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <Card className="w-full max-w-sm items-center gap-5 p-7 text-center">
        <h1 className="m-0">
          <Logo size="lg" />
        </h1>
        <p className="m-0 font-extrabold">Elige tu clave nueva</p>
        <PasswordForm submitLabel="Guardar clave" onDone={() => void navigate({ to: '/' })} />
      </Card>
    </main>
  )
}
