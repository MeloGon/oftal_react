import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppException } from '@/domain'
import { LoginPage } from '@/features/auth/routes/LoginPage'
import { useAuthStore } from '@/stores/auth-store'

const originalSignIn = useAuthStore.getState().signIn

beforeEach(() => {
  useAuthStore.setState({
    status: 'unauthenticated',
    session: null,
    profile: null,
    error: null,
    signIn: originalSignIn,
  })
})

afterEach(() => {
  useAuthStore.setState({ signIn: originalSignIn })
  vi.restoreAllMocks()
})

describe('LoginPage', () => {
  it('muestra errores de validación de zod y no llama a signIn si los campos son inválidos', async () => {
    const signInMock = vi.fn().mockResolvedValue(undefined)
    useAuthStore.setState({ signIn: signInMock })

    render(<LoginPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Ingresa tu correo electrónico.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu contraseña.')).toBeInTheDocument()
    expect(signInMock).not.toHaveBeenCalled()

    fireEvent.input(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'no-es-correo' },
    })
    fireEvent.input(screen.getByLabelText('Contraseña'), {
      target: { value: '123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Ingresa un correo electrónico válido.')).toBeInTheDocument()
    expect(screen.getByText('La contraseña debe tener al menos 6 caracteres.')).toBeInTheDocument()
    expect(signInMock).not.toHaveBeenCalled()
  })

  it('alterna la visibilidad de la contraseña', () => {
    render(<LoginPage />)

    const passwordInput = screen.getByLabelText('Contraseña')
    expect(passwordInput).toHaveAttribute('type', 'password')

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(passwordInput).toHaveAttribute('type', 'text')

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('envía correo recortado y contraseña a useAuthStore.signIn cuando el formulario es válido', async () => {
    const signInMock = vi.fn().mockResolvedValue(undefined)
    useAuthStore.setState({ signIn: signInMock })

    render(<LoginPage />)

    fireEvent.input(screen.getByLabelText('Correo electrónico'), {
      target: { value: '  ana@optinova.pe  ' },
    })
    fireEvent.input(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    await waitFor(() => {
      expect(signInMock).toHaveBeenCalledWith('ana@optinova.pe', 'secreto123')
    })
  })

  it('muestra el error traducido en alerta cuando signIn falla', async () => {
    const signInMock = vi.fn().mockRejectedValue(
      new AppException({
        kind: 'unauthorized',
        message: 'Correo o contraseña incorrectos.',
      }),
    )
    useAuthStore.setState({ signIn: signInMock })

    render(<LoginPage />)

    fireEvent.input(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'ana@optinova.pe' },
    })
    fireEvent.input(screen.getByLabelText('Contraseña'), {
      target: { value: 'incorrecta' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Correo o contraseña incorrectos.')).toBeInTheDocument()
  })
})
