import logoUrl from "#/assets/img/compsoc/compsoc_logo.png?format=webp&w=100"
import { cn } from "#/lib/utils"

/** The bar's lockup: the hexagon icon, the wordmark and the university line. */
export function CompSocLogo({
	className,
}: {
	className?: string
}) {
	return (
		<div
			className={cn(
				"relative flex h-full shrink-0 items-center gap-2.5 text-foreground-light",
				className,
			)}
		>
			<img
				src={logoUrl}
				alt=""
				width={36}
				height={36}
				className="relative h-9 w-9 object-contain"
			/>
			<div className="nav-wordmark relative flex flex-col justify-center">
				{/* Dims the wordmark while the home hero has the logo; the
				    logo flight wipes it away (see useLogoFlight). */}
				<span
					className="nav-wordmark-shade pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-background/60 opacity-0"
					aria-hidden
				/>
				<span className="font-semibold text-[1.0625rem] leading-none tracking-[-0.03em]">
					CompSoc
				</span>
				<span className="label mt-1 text-[0.5625rem] text-muted-foreground leading-none tracking-[0.12em]">
					Univ. of Galway
				</span>
			</div>
		</div>
	)
}
