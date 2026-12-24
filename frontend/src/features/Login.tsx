import { useState } from "react";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { login } from "@/api/client";
import { Button } from "@/components/common";
import { Brand } from "@/components/Brand";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
const schema = z.object({
  email: z.string().trim().email("Enter your demo email."),
  password: z.string().min(1, "Enter your password."),
});
export default function Login({ done }: { done: (email: string) => void }) {
  const [show, reveal] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors },
  } = useForm({ resolver: zodResolver(schema) });
  return (
    <main className="login">
      <section className="loginPanel">
        <Brand />
        <div className="loginForm">
          <small>Restaurant workspace</small>
          <h1>Welcome back</h1>
          <p>Sign in to manage orders, tables and billing.</p>
          <form
            onSubmit={handleSubmit(async (d) => {
              try {
                done(await login(d.email, d.password));
              } catch (e) {
                setError("root", { message: (e as Error).message });
              }
            })}
          >
            <label>
              Email address
              <input
                {...register("email")}
                type="email"
                autoComplete="username"
                placeholder="you@restaurant.com"
              />
            </label>
            <label>
              Password
              <div className="pass">
                <input
                  {...register("password")}
                  autoComplete="current-password"
                  type={show ? "text" : "password"}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => reveal(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {(errors.root || errors.email || errors.password) && (
              <div className="error" role="alert">
                {errors.root?.message ||
                  errors.email?.message ||
                  errors.password?.message}
              </div>
            )}
            <Button disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
              <ArrowRight />
            </Button>
          </form>
        </div>
        <div className="subtle">Basil POS &nbsp; / &nbsp; Demo workspace</div>
      </section>
      <div className="art">
        <img
          src="/supper.svg"
          alt="Illustration of a table set for dinner at sunset"
        />
      </div>
    </main>
  );
}
