import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const variants = cva("btn", {
  variants: {
    variant: {
      default: "primary",
      outline: "outlineBtn",
      ghost: "ghost",
      destructive: "danger",
    },
    size: { default: "regular", sm: "compact", icon: "iconBtn" },
  },
  defaultVariants: { variant: "default", size: "default" },
});
export function Button({
  asChild,
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof variants> & { asChild?: boolean }) {
  const Tag = asChild ? Slot : "button";
  return (
    <Tag className={cn(variants({ variant, size }), className)} {...props} />
  );
}
