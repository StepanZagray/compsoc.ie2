import logoUrl from "#/assets/img/compsoc/compsoc_logo.png?format=webp&w=100"
import { cn } from "#/lib/utils"

/** The brand lockup, as on the banners: the hexagon, "CompSoc", "University of Galway". */
export function CompSocLogo({
	className,
}: {
	className?: string
}) {
	return (
		<div
			className={cn(
				"relative flex h-full shrink-0 items-center gap-2 text-foreground-light",
				className,
			)}
		>
			<img
				src={logoUrl}
				alt=""
				width={28}
				height={28}
				className="relative h-7 w-7 object-contain"
			/>
			<div className="nav-wordmark relative hidden flex-col justify-center font-[Poppins,sans-serif] sm:flex">
				{/* Dims the wordmark while the home hero has the logo; the
				    logo flight wipes it away (see useLogoFlight). */}
				<span
					className="nav-wordmark-shade pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-background/60 opacity-0"
					aria-hidden
				/>
				<span className="font-medium text-[0.9375rem] leading-none tracking-[-0.01em]">
					CompSoc
				</span>
				<span className="mt-0.5 font-light text-[0.5rem] leading-none opacity-75">
					University of Galway
				</span>
			</div>
		</div>
	)
}
