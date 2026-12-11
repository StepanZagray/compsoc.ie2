import logoUrl from "#/assets/img/compsoc/compsoc_logo.png?format=webp&w=100"
import { cn } from "#/lib/utils"

/**
 * The society's mark: the hexagon with a prompt in it, as the bar shows it
 * (the launcher's button, like a distro logo on a riced bar). Decorative:
 * whatever holds it carries the name.
 */
export function CompSocLogo({
	className,
}: {
	className?: string
}) {
	return (
		<img
			src={logoUrl}
			alt=""
			width={100}
			height={100}
			decoding="async"
			className={cn("compsoc-logo", className)}
		/>
	)
}
