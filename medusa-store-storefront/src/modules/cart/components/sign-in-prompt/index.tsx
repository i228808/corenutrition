import { Button, Heading, Text } from "@medusajs/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const SignInPrompt = () => {
  return (
    <div className="bg-transparent flex items-center justify-between">
      <div>
        <Heading level="h2" className="txt-xlarge font-display uppercase tracking-wide text-brand-lime">
          Already have an account?
        </Heading>
        <Text className="txt-medium text-brand-grey mt-2">
          Sign in for a better experience.
        </Text>
      </div>
      <div>
        <LocalizedClientLink href="/account">
          <Button variant="secondary" className="h-10 bg-transparent border border-brand-lime text-brand-lime hover:bg-brand-lime hover:text-black rounded-none uppercase tracking-wider" data-testid="sign-in-button">
            Sign in
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt
