/**
 * Sign in, the Matte body: just the form.
 *
 * - The loud thing is the greeting. The email, the password and Sign in, the one accent button, sit on one white card.
 * - The other way in, Continue with GitHub, is a white key under Sign in. A forgotten password is quiet words under the
 *   card. Access, terms and privacy are smaller still, at the foot of the page.
 *
 * The checks, the call, the refusal and where focus goes are the block's (blocks/sign-in.tsx).
 */
import { LINKS, PRODUCT, SignedIn, useSignIn } from "@/blocks/sign-in";
import { GitHubLogo } from "@/components/brand-logos";
import { Button } from "@/components/button";
import { Callout } from "@/components/callout";
import { Heading, Main } from "@/components/framed";
import { TextField } from "@/components/input";

const quiet =
  "matter-target relative inline-flex min-h-11 items-center rounded-control text-fg-muted [-webkit-tap-highlight-color:transparent] hover:text-fg " +
  "focus-visible:outline-(length:--focus-width) focus-visible:outline-offset-(--focus-gap) focus-visible:outline-focus";
const inset = "px-5 @min-[36rem]:px-8";

export function SignInMatteBody() {
  const { form, fields, errors, refused, busy, signedIn, change, submit } = useSignIn();

  return (
    <div data-body="matte" className="@container grid min-h-full w-full min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(2.5rem,1fr)_auto_minmax(2.5rem,1fr)] justify-items-center gap-y-8 px-4 py-4">
      <Main className="row-start-2 grid w-full max-w-[28rem] grid-cols-[minmax(0,1fr)] content-center gap-7 @min-[36rem]:gap-8">
        <Heading level={1} className={"text-figure-lg text-[length:min(2.5rem,12cqi)]! leading-[1.05]! text-fg [overflow-wrap:anywhere] @min-[36rem]:text-[length:3.5rem]! " + inset}>
          Welcome back
        </Heading>

        {signedIn ? (
          <SignedIn />
        ) : (
          <>
            <div className="matter-paper rounded-surface p-5.5 forced-colors:border @min-[36rem]:p-8">
              <form ref={form} method="post" noValidate aria-label="Sign in" onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)] gap-5">
                {refused && <Callout tone="danger" title="Could not sign in">{refused}</Callout>}
                <TextField
                  label="Email"
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  value={fields.email}
                  error={errors.email}
                  onChange={(e) => change("email", e.target.value)}
                />
                <TextField
                  label="Password"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={fields.password}
                  error={errors.password}
                  onChange={(e) => change("password", e.target.value)}
                />
                <div className="grid gap-3">
                  <Button className="w-full" size="lg" type="submit" variant="primary" pending={busy}>
                    Sign in
                  </Button>
                  {/* The longest label on the card: at twice the text size it takes a second line and the key grows. */}
                  <Button className="h-auto! min-h-control-lg w-full whitespace-normal! py-2 text-center" size="lg" type="button" variant="secondary" disabled={busy} icon={<GitHubLogo />}>
                    Continue with GitHub
                  </Button>
                </div>
              </form>
            </div>
            <div className={"-my-2.5 flex justify-center text-body " + inset}>
              <a href={LINKS.forgot} className={quiet}>
                Forgot password?
              </a>
            </div>
          </>
        )}
      </Main>

      <footer className="row-start-3 flex flex-wrap self-end justify-center gap-x-6 text-small">
        <a href={LINKS.request} aria-label={`Request access to ${PRODUCT}`} className={quiet}>
          Request access
        </a>
        <a href={LINKS.terms} className={quiet}>
          Terms
        </a>
        <a href={LINKS.privacy} className={quiet}>
          Privacy
        </a>
      </footer>
    </div>
  );
}
