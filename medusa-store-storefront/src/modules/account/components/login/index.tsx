import { login } from "@lib/data/customer"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import { useActionState } from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Login = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(login, null)

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="login-page"
    >
      <h1 className="text-3xl font-display uppercase tracking-wider text-brand-lime mb-2 text-center w-full">Access Your Account</h1>
      <p className="text-center text-sm font-sans text-brand-grey mb-8 uppercase tracking-widest">
        Welcome back, Elite Member.
      </p>
      <form className="w-full" action={formAction}>
        <div className="flex flex-col w-full gap-y-4">
          <Input
            label="Email"
            name="email"
            type="email"
            title="Enter a valid email address."
            autoComplete="email"
            required
            data-testid="email-input"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            data-testid="password-input"
          />
        </div>
        <ErrorMessage error={message} data-testid="login-error-message" />
        <SubmitButton
          data-testid="sign-in-button"
          className="w-full mt-8 bg-brand-lime text-brand-black hover:bg-brand-white hover:text-brand-black font-display tracking-widest uppercase border-0 rounded-none h-12 transition-all duration-300 transform hover:scale-[1.02]"
        >
          Sign in
        </SubmitButton>
      </form>
      <span className="text-center text-brand-grey text-sm mt-8 block">
        Not yet part of the elite?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.REGISTER)}
          className="text-brand-white hover:text-brand-lime underline decoration-brand-lime/50 underline-offset-4 transition-colors font-medium ml-1"
          data-testid="register-button"
        >
          Join Now
        </button>
      </span>
    </div>
  )
}

export default Login
