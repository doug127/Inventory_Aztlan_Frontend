import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MotionConfig, motion } from 'framer-motion'
import { useAuthStore } from '@/stores/authStore'
import { authService } from '../authService'
import { loginSchema } from '../authSchemas'
import { loginErrorMessage } from '../authErrors'
import { BrandMark, Checkbox, EASE_OUT, FadeIn, FormAlert, PasswordField, SubmitButton, TextField } from '../components/AuthUI'
import { runSessionTransition } from '@/stores/sessionTransitionStore'
import canaveral from '@/assets/image/login-canaveral.jpg'
import { ThemeToggle } from '@/components/theme/ThemeToggle'

const headline = ['Control de combustible,', 'fertilizantes e insumos', 'del rancho.']

/**
 * Panel de la izquierda (solo en pantallas anchas): foto del cañaveral de fondo, ligeramente desenfocada,
 * con un degradado negro semitransparente para que el logo y el texto se lean con claridad. Al cargar,
 * la foto pasa de más desenfocada a su desenfoque final, como una cámara que enfoca las letras.
 */
function BrandPanel() {
  return (
    <aside className='relative isolate hidden flex-col justify-between overflow-hidden bg-bosque p-10 text-blanco lg:flex xl:p-14'>
      <motion.img
        src={canaveral}
        alt=''
        aria-hidden
        initial={{ scale: 1.14, filter: 'blur(10px)' }}
        animate={{ scale: 1.06, filter: 'blur(2.5px)' }}
        transition={{ duration: 1.6, ease: EASE_OUT }}
        className='pointer-events-none absolute inset-0 -z-10 size-full object-cover'
      />
      {/* Degradado: más oscuro arriba (logo) y abajo (titular y pie), más claro al centro. */}
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.25)_35%,rgba(0,0,0,0.45)_60%,rgba(0,0,0,0.78)_100%)]'
      />
      <FadeIn>
        <BrandMark tone='light' />
      </FadeIn>

      <div className='relative max-w-md'>
        <h2 className='text-[2.6rem] font-semibold leading-[1.12] tracking-tight [text-shadow:0_2px_16px_rgba(0,0,0,0.35)] xl:text-5xl'>
          {headline.map((line, i) => (
            <motion.span
              key={line}
              className='block'
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.08, ease: EASE_OUT }}
            >
              {line}
            </motion.span>
          ))}
        </h2>
        <FadeIn delay={0.4}>
          <p className='mt-5 text-base leading-relaxed text-blanco/85 [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]'>
            Registra cada retiro, consulta existencias por almacén y conoce el consumo de cada activo.
          </p>
        </FadeIn>
      </div>

      <p className='relative text-sm text-blanco/70'>© {new Date().getFullYear()} Agrícola Aztlán</p>
    </aside>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setSession = useAuthStore((s) => s.setSession)
  const [error, setError] = useState('')
  // Aviso que deja otra pantalla al redirigir aquí (p. ej., contraseña restablecida).
  const notice = location.state?.notice

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', remember: true },
  })

  const onSubmit = async (values) => {
    setError('')
    try {
      const session = await authService.login(values)
      // La pantalla de transición cubre la vista y debajo se guarda la sesión y se entra a la app.
      await runSessionTransition(
        'login',
        () => {
          setSession(session)
          navigate(session.user.mustChangePassword ? '/change-password' : (location.state?.from ?? '/'), { replace: true })
        },
        { name: session.user.fullName?.split(' ')[0] }
      )
    } catch (err) {
      setError(loginErrorMessage(err))
    }
  }

  return (
    <MotionConfig reducedMotion='user'>
      <div className='grid min-h-svh bg-white font-plex text-ink-900 dark:bg-grafito lg:grid-cols-[minmax(0,7fr)_minmax(0,9fr)]'>
        <BrandPanel />

        <main className='relative flex flex-col px-6 py-10 sm:px-12'>
          <ThemeToggle className='absolute right-4 top-4 sm:right-6 sm:top-6' />
          <BrandMark className='lg:hidden' />

          <div className='flex flex-1 items-center justify-center'>
            <FadeIn delay={0.05} className='w-full max-w-[380px] py-10'>
              <h1 className='text-[1.75rem] font-semibold tracking-tight'>Iniciar sesión</h1>
              <p className='mt-1.5 text-[15px] text-ink-500'>Usa el correo que te asignó el administrador.</p>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className='mt-8 space-y-5'>
                <FormAlert variant='success' message={!error ? notice : ''} />

                <TextField
                  label='Correo electrónico'
                  placeholder='nombre@aztlan.mx'
                  autoComplete='username'
                  inputMode='email'
                  autoFocus
                  error={errors.identifier?.message}
                  {...register('identifier')}
                />

                <PasswordField
                  label='Contraseña'
                  placeholder='••••••••'
                  autoComplete='current-password'
                  error={errors.password?.message}
                  {...register('password')}
                />

                <div className='flex items-center justify-between gap-3'>
                  <Checkbox label='Mantener sesión' {...register('remember')} />
                  <Link
                    to='/forgot-password'
                    className='rounded text-sm font-semibold text-forest-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700/30'
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>

                <FormAlert variant='error' message={error} />

                <SubmitButton loading={isSubmitting} loadingText='Iniciando sesión…'>
                  Iniciar sesión
                </SubmitButton>
              </form>
            </FadeIn>
          </div>

          <p className='text-center text-xs text-ink-500 lg:hidden'>© {new Date().getFullYear()} Agrícola Aztlán</p>
        </main>
      </div>
    </MotionConfig>
  )
}
