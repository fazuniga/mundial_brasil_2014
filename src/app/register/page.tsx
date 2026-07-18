"use client";

import { MaterialIcon } from "@/components/material-icon";
import { Alert } from "@/components/ui/alert";
import Link from "next/link";
import { useActionState } from "react";
import { register, type RegisterFormState } from "./actions";

const inputClassName =
  "h-10 rounded border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface transition-[border-color,box-shadow] placeholder:text-on-surface-variant/60 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

const initialState: RegisterFormState = {
  error: null,
  firstName: "",
  lastName: "",
  email: "",
};

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(register, initialState);

  return (
    <main id="main-content" className="flex min-h-screen flex-grow items-center justify-center p-gutter-md">
      <div className="mx-auto flex w-full max-w-7xl justify-center">
        <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-xl border border-outline-variant/60 bg-card shadow-md">
          <div className="flex flex-col gap-6 p-6 md:p-8">
            <div className="space-y-2 text-center">
              <p className="font-geist text-xs font-semibold uppercase tracking-widest text-accent">
                Polla Mundial 2026
              </p>
              <h1 className="font-headline flex items-center justify-center gap-2 text-3xl font-bold text-primary text-balance">
                <MaterialIcon name="sports_soccer" filled className="text-3xl" />
                Registrarse
              </h1>
              <p className="font-geist text-sm text-on-surface-variant">
                Crea tu cuenta para unirte a los pronósticos y la clasificación del torneo.
              </p>
            </div>

            <form action={formAction} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="firstName"
                    className="font-geist text-xs font-medium text-on-surface"
                  >
                    Nombre
                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    autoComplete="given-name"
                    placeholder="Nombre…"
                    defaultValue={state.firstName}
                    className={inputClassName}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="lastName"
                    className="font-geist text-xs font-medium text-on-surface"
                  >
                    Apellido
                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    required
                    autoComplete="family-name"
                    placeholder="Apellido…"
                    defaultValue={state.lastName}
                    className={inputClassName}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="email"
                  className="font-geist text-xs font-medium text-on-surface"
                >
                  Correo electrónico
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="nombre@ejemplo.com…"
                  defaultValue={state.email}
                  className={inputClassName}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="password"
                  className="font-geist text-xs font-medium text-on-surface"
                >
                  Contraseña
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={inputClassName}
                />
              </div>

              {state.error && <Alert variant="destructive">{state.error}</Alert>}

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={pending}
                  className="font-geist flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary-container motion-safe:active:scale-[0.98] disabled:opacity-50"
                >
                  {pending ? "Creando cuenta…" : "Crear cuenta"}
                  <MaterialIcon name="person_add" className="text-[18px]" />
                </button>
              </div>
            </form>

            <div className="pt-2 text-center">
              <p className="font-geist text-sm text-on-surface-variant">
                ¿Ya tienes cuenta?{" "}
                <Link
                  href="/login"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Iniciar sesión
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-sm px-4 text-center">
          <p className="font-geist text-sm italic text-on-surface-variant">
            &ldquo;La pelota es redonda, el partido dura noventa minutos y todo lo
            demás es pura teoría.&rdquo;
          </p>
        </div>
        </div>
      </div>
    </main>
  );
}
