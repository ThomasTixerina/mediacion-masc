"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Scale,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  isSupabaseConfigured,
  sanitizeRedirectPath,
} from "@/lib/supabase/config";

type AuthMode = "login" | "signup" | "magic";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRedirectPath(searchParams.get("next"));
  const urlError = searchParams.get("error");
  const supabaseReady = isSupabaseConfigured();

  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError === "auth_callback_error"
      ? "No se pudo validar tu enlace de acceso. Intenta iniciar sesión de nuevo."
      : urlError === "confirm_error"
        ? "El enlace de confirmación expiró o no es válido."
        : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseReady || isLoading) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const trimmedEmail = email.trim();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        router.push(safeNext);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
            data: {
              full_name: fullName.trim() || undefined,
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push(safeNext);
          router.refresh();
        } else {
          setSuccessMsg(
            "Cuenta creada. Revisa tu correo electrónico para confirmar tu registro antes de entrar."
          );
        }
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg(
        "Te enviamos un enlace mágico de acceso. Abre el correo desde este navegador para entrar."
      );
    } catch {
      setErrorMsg(
        "Ocurrió un error al conectar con Supabase Auth. Verifica tu configuración."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FBF9F6] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#006A63]/20 bg-[#D8F3EF] px-3.5 py-1.5 text-xs font-semibold text-[#004D47]">
            <Scale className="h-3.5 w-3.5" />
            MASC México · LGMASC
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#1B1C1A]">
            Acceso al Simulador de Mediación
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#55423D]">
            Inicia sesión para practicar en sala, evaluar la rúbrica de 20
            criterios y conservar tu progreso.
          </p>
        </div>

        {!supabaseReady ? (
          <div className="rounded-2xl border border-[#B45309]/30 bg-white p-6 shadow-xs">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
              <div className="min-w-0 flex-1 text-xs leading-relaxed text-[#55423D]">
                <h2 className="font-display text-base font-semibold text-[#1B1C1A]">
                  Configuración de Supabase Auth pendiente
                </h2>
                <p className="mt-1.5">
                  Las rutas protegidas y el flujo de autenticación ya están
                  listos. Para activarlos, agrega tus llaves públicas en{" "}
                  <code className="rounded bg-[#F5F3F0] px-1.5 py-0.5 font-mono text-[11px] text-[#1B1C1A]">
                    .env.local
                  </code>{" "}
                  y reinicia el servidor:
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl border border-[#DFD9D4] bg-[#F5F3F0] p-3 font-mono text-[11px] break-all whitespace-pre-wrap text-[#004D47]">
{`NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
                </pre>
                <div className="mt-4">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5E1700] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#7C2D12]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Volver al simulador en modo local
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#DFD9D4] bg-white p-6 shadow-xs sm:p-7">
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#DFD9D4] bg-[#F5F3F0] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-lg py-2.5 transition ${
                  mode === "login"
                    ? "bg-white text-[#5E1700] shadow-2xs ring-1 ring-[#DFD9D4]"
                    : "text-[#55423D] hover:text-[#1B1C1A]"
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-lg py-2.5 transition ${
                  mode === "signup"
                    ? "bg-white text-[#5E1700] shadow-2xs ring-1 ring-[#DFD9D4]"
                    : "text-[#55423D] hover:text-[#1B1C1A]"
                }`}
              >
                Crear cuenta
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("magic");
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-lg py-2.5 transition ${
                  mode === "magic"
                    ? "bg-white text-[#5E1700] shadow-2xs ring-1 ring-[#DFD9D4]"
                    : "text-[#55423D] hover:text-[#1B1C1A]"
                }`}
              >
                Enlace mágico
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B1C1A]">
                    Nombre completo (opcional)
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ej. María González"
                    className="w-full rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] px-3.5 py-2.5 text-base text-[#1B1C1A] placeholder:text-[#7A655F] sm:text-sm focus:border-[#006A63] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006A63]/15"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B1C1A]">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7A655F]" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] py-2.5 pr-3.5 pl-9 text-base text-[#1B1C1A] sm:text-sm placeholder:text-[#7A655F] focus:border-[#006A63] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006A63]/15"
                  />
                </div>
              </div>

              {mode !== "magic" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B1C1A]">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7A655F]" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-lg border border-[#DFD9D4] bg-[#FBF9F6] py-2.5 pr-3.5 pl-9 text-base text-[#1B1C1A] sm:text-sm placeholder:text-[#7A655F] focus:border-[#006A63] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#006A63]/15"
                    />
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-[#BA1A1A]/25 bg-[#FFDAD6] p-3 text-xs text-[#93000A]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#BA1A1A]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-[#006A63]/25 bg-[#D8F3EF] p-3 text-xs text-[#004D47]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#006A63]" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E1700] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7C2D12] disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : mode === "signup" ? (
                  <UserPlus className="h-4 w-4" />
                ) : mode === "magic" ? (
                  <Sparkles className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>
                  {mode === "login"
                    ? "Entrar al Simulador"
                    : mode === "signup"
                      ? "Registrar cuenta"
                      : "Enviar enlace mágico"}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FBF9F6] text-xs text-[#55423D]">
          Cargando acceso...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
