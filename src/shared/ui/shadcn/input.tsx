import type { ComponentProps } from "react";
import { platformInput } from "../platform-styles";
import { cn } from "./cn";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn(platformInput, "h-11 min-w-0 aria-invalid:border-red-600", className)} {...props} />;
}
