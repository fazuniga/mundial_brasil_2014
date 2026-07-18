import Link from "next/link";
import { MaterialIcon } from "@/components/material-icon";
import { Alert } from "@/components/ui/alert";

export function ApuestasLoginPrompt() {
  return (
    <Alert className="border-primary/30 bg-primary/5 text-on-surface">
      <span className="flex flex-wrap items-center gap-2">
        <MaterialIcon name="login" className="text-base text-primary" />
        Inicia sesión para guardar tus pronósticos.
        <Link href="/login" className="font-medium text-primary hover:underline">
          Iniciar sesión
        </Link>
      </span>
    </Alert>
  );
}
