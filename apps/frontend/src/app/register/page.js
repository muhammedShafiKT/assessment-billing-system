"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button, Card, CardBody, Input, ThemeToggle } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading: authLoading, register } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = "Full name is required";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address";
    }
    if (!password || password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      showToast({
        variant: "success",
        title: "Account created",
        message: "Welcome to Kabani Billing.",
      });
      router.replace("/dashboard");
    } catch (err) {
      setFormError(err.message || "Unable to create account");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg p-4 sm:p-6">
      <header className="mx-auto flex w-full max-w-7xl justify-end">
        <ThemeToggle />
      </header>

      <main className="mx-auto my-auto w-full max-w-md py-8">
        <Card className="shadow-[0_4px_24px_-4px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.04)]">
          <CardBody className="p-8 space-y-6">
            <div className="flex flex-col items-start">
              <Image
                src="/logo.png"
                alt="Kabani Billing"
                width={40}
                height={40}
                className="mb-4 h-10 w-10 rounded-lg object-cover shadow-sm"
              />
              <h1 className="text-xl font-semibold tracking-tight text-ink">
                Create your account
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Start billing customers and tracking payments in seconds.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Full Name"
                type="text"
                autoComplete="name"
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={fieldErrors.name}
                required
              />
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="jane@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
                helperText="Use at least 6 characters."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="rounded-md p-1.5 text-muted transition-colors hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                }
                required
              />
              <div className="pt-2">
                <Button type="submit" className="w-full" loading={submitting}>
                  Create account
                </Button>
              </div>
            </form>

            <div className="border-t border-border pt-6 text-center">
              <p className="text-sm text-muted">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-medium text-primary hover:text-primary-hover transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </CardBody>
        </Card>
      </main>

      <footer className="mx-auto w-full max-w-7xl py-2 text-center">
        <p className="text-xs text-muted">
          Kabani Billing &middot; Mini Billing System
        </p>
      </footer>
    </div>
  );
}
