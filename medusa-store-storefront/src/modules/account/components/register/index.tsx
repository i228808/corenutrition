"use client"

import { useActionState } from "react"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(signup, null)

  return (
    <div
      className="max-w-sm w-full flex flex-col items-center"
      data-testid="register-page"
    >
      <h1 className="text-3xl font-display uppercase tracking-wider text-brand-lime mb-2 text-center w-full">
        Become a CoreNutrition Member
      </h1>
      <p className="text-center text-sm font-sans text-brand-grey mb-8 uppercase tracking-widest">
        Create your CoreNutrition Member profile, and get access to an enhanced
        shopping experience.
      </p>
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <Input
            label="First name"
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label="Last name"
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label="Email"
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label="Phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <Input
            label="Password"
            name="password"
            required
            type="password"
            autoComplete="new-password"
            data-testid="password-input"
          />
        </div>
        <ErrorMessage error={message} data-testid="register-error" />
        <span className="text-center text-brand-grey text-small-regular mt-6">
          By creating an account, you agree to CoreNutrition&apos;s{" "}
          <LocalizedClientLink
            href="/content/privacy-policy"
            className="underline text-brand-lime hover:text-white transition-colors"
          >
            Privacy Policy
          </LocalizedClientLink>{" "}
          and{" "}
          <LocalizedClientLink
            href="/content/terms-of-use"
            className="underline text-brand-lime hover:text-white transition-colors"
          >
            Terms of Use
          </LocalizedClientLink>
          .
        </span>
        <SubmitButton className="w-full mt-8 bg-brand-lime text-brand-black hover:bg-brand-white hover:text-brand-black font-display tracking-widest uppercase border-0 rounded-none h-12 transition-all duration-300 transform hover:scale-[1.02]" data-testid="register-button">
          Join
        </SubmitButton>
      </form>
      <span className="text-center text-brand-grey text-sm mt-8 block">
        Already a member?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="text-brand-white hover:text-brand-lime underline decoration-brand-lime/50 underline-offset-4 transition-colors font-medium ml-1"
        >
          Sign in
        </button>
        .
      </span>
    </div>
  )
}

export default Register
