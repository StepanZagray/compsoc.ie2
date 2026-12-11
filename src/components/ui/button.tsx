import { Button as ButtonPrimitive } from "@base-ui/react/button"
import {
	cva,
	type VariantProps,
} from "class-variance-authority"

import { cn } from "#/lib/utils"

/**
 * A plain control (the primary action is `SlabLink`). One kind is in use:
 * `transparent`, a bare icon button (the bar's menu button). Like every
 * control it has a 2px border that is there only when it means something:
 * `--border-secondary` under the pointer (hover on a control), the accent
 * when the keyboard is on it (focused), at the windows' 300ms pace.
 */
const buttonVariants = cva(
	"inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-md border-2 border-transparent font-medium text-sm outline-none transition-colors hover:border-border-secondary focus-visible:border-border-accent disabled:pointer-events-none disabled:opacity-50 [&_svg:not([class*='size-'])]:size-5 [&_svg]:pointer-events-none [&_svg]:shrink-0",
	{
		variants: {
			variant: {
				transparent: "bg-transparent",
			},
			size: {
				default: "h-11 gap-1.5 px-3.5",
			},
		},
		defaultVariants: {
			variant: "transparent",
			size: "default",
		},
	},
)

function Button({
	className,
	variant = "transparent",
	size = "default",
	...props
}: ButtonPrimitive.Props &
	VariantProps<typeof buttonVariants>) {
	return (
		<ButtonPrimitive
			data-slot="button"
			className={cn(
				buttonVariants({ variant, size, className }),
			)}
			{...props}
		/>
	)
}

export { Button, buttonVariants }
