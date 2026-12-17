import * as React from "react";
import { cn } from "@/lib/utils";

type EmblemSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_PX: Record<EmblemSize, number> = {
  xs: 28,
  sm: 36,
  md: 44,
  lg: 64,
  xl: 88,
};

export function ShobhasEmblem({
  size = "md",
  className,
}: {
  size?: EmblemSize;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");
  const px = SIZE_PX[size];
  const flameGradId = `sk-flame-${uid}`;
  const clipId = `sk-clip-${uid}`;
  const woodGradId = `sk-wood-${uid}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Shobha's Kitchen chef crest"
      className={cn("shrink-0 select-none", className)}
    >
      <defs>
        <linearGradient id={flameGradId} x1="60" y1="10" x2="60" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6C343" />
          <stop offset="52%" stopColor="#EC7B1A" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id={woodGradId} x1="16" y1="78" x2="104" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B2016" />
          <stop offset="50%" stopColor="#2D1810" />
          <stop offset="100%" stopColor="#22110B" />
        </linearGradient>
        <clipPath id={clipId}>
          <circle cx="60" cy="60" r="52" />
        </clipPath>
      </defs>

      {/* Outer Espresso Wood Frame + Turmeric Gold Inner Rim */}
      <circle cx="60" cy="60" r="58" fill="#2D1810" />
      <circle cx="60" cy="60" r="55" stroke="#E5A01D" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="52" fill={`url(#${flameGradId})`} />

      <g clipPath={`url(#${clipId})`}>
        {/* Subtle Warm Sunburst Halo */}
        <circle cx="60" cy="54" r="36" fill="#FDE68A" opacity="0.24" />

        {/* Left Crossed Spatula (Palta) */}
        <g transform="translate(26 42) rotate(-32)">
          <rect
            x="-7"
            y="-18"
            width="14"
            height="22"
            rx="3.5"
            fill="#FFF7EA"
            stroke="#2D1810"
            strokeWidth="2"
          />
          <line x1="-2.5" y1="-13" x2="-2.5" y2="-2" stroke="#2D1810" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="2.5" y1="-13" x2="2.5" y2="-2" stroke="#2D1810" strokeWidth="1.5" strokeLinecap="round" />
          <rect
            x="-2.2"
            y="4"
            width="4.4"
            height="26"
            rx="2"
            fill="#E5A01D"
            stroke="#2D1810"
            strokeWidth="1.8"
          />
        </g>

        {/* Right Crossed Spatula (Palta) */}
        <g transform="translate(94 42) rotate(32)">
          <rect
            x="-7"
            y="-18"
            width="14"
            height="22"
            rx="3.5"
            fill="#FFF7EA"
            stroke="#2D1810"
            strokeWidth="2"
          />
          <line x1="-2.5" y1="-13" x2="-2.5" y2="-2" stroke="#2D1810" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="2.5" y1="-13" x2="2.5" y2="-2" stroke="#2D1810" strokeWidth="1.5" strokeLinecap="round" />
          <rect
            x="-2.2"
            y="4"
            width="4.4"
            height="26"
            rx="2"
            fill="#E5A01D"
            stroke="#2D1810"
            strokeWidth="1.8"
          />
        </g>

        {/* Chef Coat & Shoulders */}
        <path
          d="M27 100C29 82 41 73 60 73C79 73 91 82 93 100H27Z"
          fill="#FFFFFF"
          stroke="#2D1810"
          strokeWidth="2.2"
        />
        {/* Double-Breasted Lapel & Collar */}
        <path
          d="M49 74L60 88L71 74"
          fill="#FFF7EA"
          stroke="#2D1810"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M60 88V98"
          stroke="#2D1810"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="54" cy="86" r="1.4" fill="#2D1810" />
        <circle cx="66" cy="86" r="1.4" fill="#2D1810" />

        {/* Hair Back */}
        <path
          d="M42 48C42 36 78 36 78 48V64C78 68 74 72 60 72C46 72 42 68 42 64V48Z"
          fill="#2D1810"
        />

        {/* Neck */}
        <rect
          x="54"
          y="64"
          width="12"
          height="12"
          rx="4"
          fill="#EBB28A"
          stroke="#2D1810"
          strokeWidth="1.8"
        />

        {/* Ears */}
        <circle cx="43.5" cy="54" r="3.4" fill="#F3C29F" stroke="#2D1810" strokeWidth="1.6" />
        <circle cx="76.5" cy="54" r="3.4" fill="#F3C29F" stroke="#2D1810" strokeWidth="1.6" />

        {/* Face */}
        <path
          d="M44 47C44 37.5 76 37.5 76 47V54C76 63.5 68.5 69.5 60 69.5C51.5 69.5 44 63.5 44 54V47Z"
          fill="#F5C8A8"
          stroke="#2D1810"
          strokeWidth="2"
        />

        {/* Hair Parting */}
        <path
          d="M44 48C47 41 54 39.5 60 42.5C66 39.5 73 41 76 48C73 43.5 66 43 60 45C54 43 47 43.5 44 48Z"
          fill="#2D1810"
        />

        {/* Kumkum Bindi */}
        <circle cx="60" cy="47.2" r="2.1" fill="#B91C1C" />

        {/* Eyebrows & Smiling Eyes */}
        <path d="M49.5 50.2C51.2 48.8 53.8 48.8 55.4 50" stroke="#2D1810" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M64.6 50C66.2 48.8 68.8 48.8 70.5 50.2" stroke="#2D1810" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="52.6" cy="53.2" r="1.7" fill="#2D1810" />
        <circle cx="67.4" cy="53.2" r="1.7" fill="#2D1810" />

        {/* Warm Rosy Cheeks */}
        <ellipse cx="48.8" cy="57.2" rx="2.7" ry="1.4" fill="#DF6A18" opacity="0.28" />
        <ellipse cx="71.2" cy="57.2" rx="2.7" ry="1.4" fill="#DF6A18" opacity="0.28" />

        {/* Traditional Maharashtrian Nath (Nose Ring) */}
        <path
          d="M58.5 56.8C56.2 57.5 55.8 59.8 58 60.4"
          stroke="#E5A01D"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="57" cy="59.4" r="0.9" fill="#B91C1C" />

        {/* Warm Smile */}
        <path
          d="M54.8 61.8C56.8 64.2 63.2 64.2 65.2 61.8"
          stroke="#881515"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Puffed Chef Toque (Hat) */}
        <path
          d="M42 36C37 33 36 24 43 21C45 15 53 13 60 15C67 13 75 15 77 21C84 24 83 33 78 36V41H42V36Z"
          fill="#FFFFFF"
          stroke="#2D1810"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <line x1="51" y1="22" x2="52" y2="35" stroke="#E8D9C3" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="60" y1="20" x2="60" y2="35" stroke="#E8D9C3" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="69" y1="22" x2="68" y2="35" stroke="#E8D9C3" strokeWidth="1.6" strokeLinecap="round" />
        {/* Hat Band */}
        <rect
          x="42"
          y="36.5"
          width="36"
          height="5.5"
          rx="1.5"
          fill="#FFF7EA"
          stroke="#2D1810"
          strokeWidth="1.9"
        />
      </g>

      {/* Curved Espresso Wood Wordmark Ribbon */}
      <path
        d="M15 84C35 90.5 85 90.5 105 84L101 102.5C82 108 38 108 19 102.5L15 84Z"
        fill={`url(#${woodGradId})`}
        stroke="#E5A01D"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <text
        x="60"
        y="99"
        textAnchor="middle"
        fill="#FFF9F0"
        fontFamily="Georgia, serif"
        fontStyle="italic"
        fontWeight="700"
        fontSize="12.5"
        letterSpacing="0.3"
      >
        Shobha&apos;s
      </text>
    </svg>
  );
}

export function ToranAccentRule({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("toran-rule h-[3px] w-full shrink-0", className)}
    />
  );
}

export function ShobhasWordmark({
  variant = "light",
  showTagline = false,
  subtitle,
  emblemSize = "md",
  className,
}: {
  variant?: "light" | "wood";
  showTagline?: boolean;
  subtitle?: string;
  emblemSize?: EmblemSize;
  className?: string;
}) {
  const isWood = variant === "wood";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <ShobhasEmblem size={emblemSize} />
      <div className="min-w-0">
        <p
          className={cn(
            "text-[10px] font-semibold tracking-[0.1em]",
            isWood ? "text-[#F6C343]" : "text-[#DF6A18]",
          )}
        >
          ॥ शोभा च किचन ॥
        </p>
        <p
          className={cn(
            "font-serif truncate text-[20px] font-semibold leading-tight tracking-tight",
            isWood ? "text-[#FFF9F0]" : "text-[#24150E]",
          )}
        >
          Shobha&apos;s Kitchen
        </p>
        {subtitle ? (
          <p
            className={cn(
              "mt-0.5 truncate text-[11px] font-medium",
              isWood ? "text-[#D9C5B2]" : "text-[#6E5141]",
            )}
          >
            {subtitle}
          </p>
        ) : showTagline ? (
          <p
            className={cn(
              "mt-0.5 truncate text-[11px] italic",
              isWood ? "text-[#E8D9C3]" : "text-[#6E5141]",
            )}
          >
            We serve authentic food with love..!
          </p>
        ) : null}
      </div>
    </div>
  );
}
