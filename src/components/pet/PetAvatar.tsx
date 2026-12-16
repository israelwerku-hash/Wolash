import type { PetMood } from "@/lib/game-rules";

interface PetAvatarProps {
  species: "LAMB" | "DOVE";
  mood: PetMood;
  hatKey?: string | null;
  bgKey?: string | null;
  size?: "mini" | "sm" | "lg";
  celebrating?: boolean;
  perkedUp?: boolean;
}

function BackgroundLayer({
  bgKey,
  isDepressed,
}: {
  bgKey?: string | null;
  isDepressed: boolean;
}) {
  if (isDepressed) {
    return (
      <div className="absolute inset-0 bg-gradient-to-b from-[#070708] via-[#0B0B0C] to-[#141416]">
        {/* Deep storm clouds */}
        <div className="absolute -top-3 left-6 h-12 w-28 rounded-full bg-[#1F1F23]/80 blur-[2px]" />
        <div className="absolute top-1 right-6 h-10 w-24 rounded-full bg-[#1A1A1E]/85 blur-[2px]" />
        <div className="absolute bottom-0 inset-x-0 h-10 rounded-t-[50%] bg-[#050506]/90" />
      </div>
    );
  }

  switch (bgKey) {
    case "meadow":
      return (
        <div className="absolute inset-0 bg-gradient-to-b from-[#D9F0E3] via-[#EBF7EE] to-[#BFE3C8]">
          <div className="absolute bottom-0 inset-x-0 h-12 rounded-t-[50%] bg-[#87BA93]/55" />
          <div className="absolute top-4 right-5 h-7 w-7 rounded-full bg-[#FFE39A]/85" />
        </div>
      );
    case "sunrise":
      return (
        <div className="absolute inset-0 bg-gradient-to-b from-[#FDE2C8] via-[#FFF1D6] to-[#F6D5A9]">
          <div className="absolute top-6 left-1/2 -translate-x-1/2 h-24 w-24 rounded-full bg-[#FFC86B]/55 blur-md" />
          <div className="absolute bottom-0 inset-x-0 h-10 rounded-t-[45%] bg-[#E7B67D]/45" />
        </div>
      );
    case "starry":
      return (
        <div className="absolute inset-0 bg-gradient-to-b from-[#1E2742] via-[#2B3759] to-[#3B476B]">
          <span className="absolute top-5 left-7 h-1.5 w-1.5 rounded-full bg-[#FFE99E]" />
          <span className="absolute top-9 right-10 h-2 w-2 rounded-full bg-[#FFF3C4]" />
          <span className="absolute top-14 left-16 h-1 w-1 rounded-full bg-white/80" />
          <span className="absolute top-6 right-20 h-1 w-1 rounded-full bg-white/80" />
          <div className="absolute top-4 left-1/4 h-7 w-7 rounded-full bg-[#FBE49D]/90" />
        </div>
      );
    case "stained-glass":
      return (
        <div className="absolute inset-0 bg-gradient-to-b from-[#EAE1FA] via-[#F7E8F6] to-[#DFECFA]">
          <div className="absolute inset-x-8 top-3 bottom-6 rounded-t-full border-2 border-[#C8B6E2]/50 bg-white/35" />
        </div>
      );
    default:
      return (
        <div className="absolute inset-0 bg-gradient-to-b from-[#FFF6E7] via-[#FDF8F2] to-[#F2E7D8]">
          <div className="absolute bottom-0 inset-x-0 h-9 rounded-t-[50%] bg-[#E7DAC7]/55" />
        </div>
      );
  }
}

function HatSvg({ hatKey }: { hatKey?: string | null }) {
  if (!hatKey) return null;

  switch (hatKey) {
    case "sprout":
      return (
        <g transform="translate(80, 26)">
          <path d="M0 16 Q0 4 0 0" stroke="#4F7A5B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M0 7 Q-12 -3 -16 5 Q-8 13 0 7 Z" fill="#6AA878" />
          <path d="M0 4 Q12 -6 16 2 Q8 10 0 4 Z" fill="#4F7A5B" />
        </g>
      );
    case "shepherd":
      return (
        <g transform="translate(80, 34)">
          <ellipse cx="0" cy="8" rx="22" ry="5" fill="#B57B4C" />
          <path d="M-15 7 Q-13 -10 0 -10 Q13 -10 15 7 Z" fill="#C98D5B" />
          <rect x="-15" y="4" width="30" height="3.5" rx="1.5" fill="#4F7A5B" />
        </g>
      );
    case "halo":
      return (
        <g transform="translate(80, 22)">
          <ellipse
            cx="0"
            cy="0"
            rx="19"
            ry="5.5"
            fill="none"
            stroke="#F4B942"
            strokeWidth="4"
          />
          <ellipse
            cx="0"
            cy="0"
            rx="19"
            ry="5.5"
            fill="none"
            stroke="#FFF2B2"
            strokeWidth="1.5"
          />
        </g>
      );
    case "crown":
      return (
        <g transform="translate(80, 30)">
          {/* Festive Christmas hat (Crown of Peace) */}
          <path
            d="M-18 8 C-17 -6 -8 -14 4 -13 C12 -12 17 -7 18 1 C13 0 10 -2 7 1 C6 4 9 6 12 8 Z"
            fill="#C93B35"
            stroke="#9F2722"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect
            x="-19"
            y="4"
            width="34"
            height="7"
            rx="3.5"
            fill="#FFFDF8"
            stroke="#DFD3C3"
            strokeWidth="1.5"
          />
          <circle
            cx="18.5"
            cy="2"
            r="4.5"
            fill="#FFFDF8"
            stroke="#DFD3C3"
            strokeWidth="1.5"
          />
        </g>
      );
    default:
      return null;
  }
}

export function PetAvatar({
  species,
  mood,
  hatKey,
  bgKey,
  size = "lg",
  celebrating = false,
  perkedUp = false,
}: PetAvatarProps) {
  const isMini = size === "mini";
  const isSmall = size === "sm" || isMini;
  const isDepressed = mood === "DEPRESSED";
  const isSad = mood === "DRAMATIC" || isDepressed;
  const isJoyful = mood === "HAPPY" || mood === "PAIRED" || perkedUp;

  const boxClass = isMini
    ? "h-14 w-14 rounded-2xl"
    : size === "sm"
    ? "h-24 w-24 rounded-2xl"
    : "h-56 w-full rounded-3xl";

  return (
    <div
      className={`relative overflow-hidden border shadow-inner flex items-center justify-center ${
        isDepressed ? "border-[#2A2A2E]" : "border-[#E6DACB]"
      } ${boxClass}`}
    >
      <BackgroundLayer bgKey={bgKey} isDepressed={isDepressed} />

      {/* Mood badge overlay in corner on large view */}
      {!isSmall && mood === "DEPRESSED" && (
        <div className="absolute top-3 left-3 z-10 rounded-full bg-[#1C1C20] px-3 py-1 text-[11px] font-semibold text-[#F7F2EA] border border-[#34343A] shadow-sm">
          Sleepy &amp; Lonely 🌧️
        </div>
      )}
      {!isSmall && mood === "DRAMATIC" && (
        <div className="absolute top-3 left-3 z-10 rounded-full bg-[#D96B52]/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
          Dramatic Mode
        </div>
      )}
      {!isSmall && mood === "HAPPY" && (
        <div className="absolute top-3 right-3 z-10 rounded-full bg-[#4F7A5B]/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
          {celebrating ? "Celebrating Together! 🎉" : "Thriving ✨"}
        </div>
      )}
      {!isSmall && mood === "PAIRED" && (
        <div className="absolute top-3 right-3 z-10 rounded-full bg-[#4F7A5B]/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
          Paired &amp; Happy ✨
        </div>
      )}
      {!isSmall && mood === "WAITING" && (
        <div className="absolute top-3 right-3 z-10 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-[#6F6559] shadow-sm border border-[#E5DACB]">
          Waiting...
        </div>
      )}

      {/* Mini study perked-up badge */}
      {isMini && perkedUp && (
        <span
          title="Partner is in study with you!"
          className="absolute -top-0.5 -right-0.5 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-[#4F7A5B] text-[10px] text-white shadow-xs animate-bounce"
        >
          📖
        </span>
      )}

      {/* Cheerful sparkle accents when celebrating or thriving */}
      {!isSmall && (celebrating || mood === "HAPPY") && (
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
          <span className="absolute top-9 left-10 text-base text-[#E8A838] animate-pulse">
            ✦
          </span>
          <span className="absolute top-14 right-11 text-sm text-[#4F7A5B] animate-pulse">
            ✦
          </span>
          <span className="absolute bottom-10 left-14 text-xs text-[#E8A838]/85 animate-pulse">
            ✦
          </span>
          {celebrating && (
            <span className="absolute bottom-11 right-14 text-sm text-[#E8A838] animate-bounce">
              ✨
            </span>
          )}
        </div>
      )}

      <svg
        viewBox="0 0 160 150"
        className={`relative z-10 ${
          isMini ? "h-12 w-12" : size === "sm" ? "h-20 w-20" : "h-44 w-44"
        } ${
          celebrating
            ? "animate-[bounce_0.95s_ease-in-out_infinite]"
            : mood === "HAPPY" || (isMini && perkedUp)
            ? "animate-[bounce_2.4s_ease-in-out_infinite]"
            : isJoyful
            ? "transition-transform duration-500 -translate-y-0.5"
            : ""
        }`}
        aria-label={`${species.toLowerCase()} pet in ${mood.toLowerCase()} mood`}
      >
        {/* Little floating raincloud + sleepy zZz when DEPRESSED */}
        {isDepressed && (
          <g>
            <g transform="translate(80, 12)">
              <ellipse cx="-10" cy="4" rx="11" ry="7" fill="#46464D" />
              <ellipse cx="6" cy="4" rx="12" ry="8" fill="#46464D" />
              <ellipse cx="-2" cy="0" rx="11" ry="8" fill="#595962" />
              <line x1="-10" y1="14" x2="-12" y2="21" stroke="#7DA5CC" strokeWidth="2" strokeLinecap="round" />
              <line x1="0" y1="15" x2="-2" y2="22" stroke="#7DA5CC" strokeWidth="2" strokeLinecap="round" />
              <line x1="10" y1="14" x2="8" y2="21" stroke="#7DA5CC" strokeWidth="2" strokeLinecap="round" />
            </g>
            <text
              x="114"
              y="44"
              fill="#B8C0CC"
              fontSize="11"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              z
            </text>
            <text
              x="122"
              y="35"
              fill="#9AA3B0"
              fontSize="13"
              fontWeight="700"
              fontFamily="sans-serif"
            >
              Z
            </text>
          </g>
        )}

        {/* Ground shadow */}
        <ellipse
          cx="80"
          cy="134"
          rx="38"
          ry="8"
          fill="#000000"
          opacity={isDepressed ? "0.3" : "0.08"}
        />

        {species === "LAMB" ? (
          <g transform={isDepressed ? "translate(0, 5)" : undefined}>
            {/* Fluffy body */}
            <circle cx="58" cy="100" r="22" fill="#FFFDF8" stroke="#E5DACB" strokeWidth="2" />
            <circle cx="102" cy="100" r="22" fill="#FFFDF8" stroke="#E5DACB" strokeWidth="2" />
            <circle cx="80" cy="96" r="27" fill="#FFFDF8" />
            <circle cx="64" cy="82" r="18" fill="#FFFDF8" />
            <circle cx="96" cy="82" r="18" fill="#FFFDF8" />

            {/* Hooves */}
            <rect x="62" y="118" width="10" height="14" rx="5" fill="#4C433B" />
            <rect x="88" y="118" width="10" height="14" rx="5" fill="#4C433B" />

            {/* Ears */}
            <ellipse
              cx="45"
              cy={isSad ? "78" : "64"}
              rx="13"
              ry="7"
              transform={isSad ? "rotate(-42 45 78)" : "rotate(-15 45 64)"}
              fill="#F3DEC6"
              stroke="#DFC4A6"
              strokeWidth="1.5"
            />
            <ellipse
              cx="115"
              cy={isSad ? "78" : "64"}
              rx="13"
              ry="7"
              transform={isSad ? "rotate(42 115 78)" : "rotate(15 115 64)"}
              fill="#F3DEC6"
              stroke="#DFC4A6"
              strokeWidth="1.5"
            />

            {/* Face */}
            <ellipse cx="80" cy="70" rx="25" ry="22" fill="#F8E7D4" stroke="#E2C8AC" strokeWidth="1.5" />
            {/* Wool tuft on top of head */}
            <circle cx="71" cy="49" r="9" fill="#FFFDF8" />
            <circle cx="80" cy="46" r="10" fill="#FFFDF8" />
            <circle cx="89" cy="49" r="9" fill="#FFFDF8" />

            {/* Mood face expressions */}
            {(mood === "HAPPY" || (isMini && perkedUp)) && (
              <g>
                <path d="M67 68 Q71 63 75 68" stroke="#252320" strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <path d="M85 68 Q89 63 93 68" stroke="#252320" strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <ellipse cx="63" cy="74" rx="4" ry="2.5" fill="#F3A69E" opacity="0.65" />
                <ellipse cx="97" cy="74" rx="4" ry="2.5" fill="#F3A69E" opacity="0.65" />
                <path d="M75 78 Q80 83 85 78" stroke="#252320" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              </g>
            )}
            {mood === "PAIRED" && !(isMini && perkedUp) && (
              <g>
                <circle cx="70" cy="67" r="3.4" fill="#252320" />
                <circle cx="90" cy="67" r="3.4" fill="#252320" />
                <circle cx="71.2" cy="65.5" r="1.2" fill="#FFFFFF" />
                <circle cx="91.2" cy="65.5" r="1.2" fill="#FFFFFF" />
                <ellipse cx="63" cy="74" rx="4" ry="2.4" fill="#F3A69E" opacity="0.6" />
                <ellipse cx="97" cy="74" rx="4" ry="2.4" fill="#F3A69E" opacity="0.6" />
                <path d="M74 77 Q80 83 86 77" stroke="#252320" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </g>
            )}
            {mood === "WAITING" && !(isMini && perkedUp) && (
              <g>
                <circle cx="70" cy="68" r="3.2" fill="#252320" />
                <circle cx="90" cy="68" r="3.2" fill="#252320" />
                <circle cx="71" cy="66.8" r="1" fill="#FFFFFF" />
                <circle cx="91" cy="66.8" r="1" fill="#FFFFFF" />
                <path d="M77 79 Q80 80 83 79" stroke="#252320" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </g>
            )}
            {isDepressed && !(isMini && perkedUp) && (
              <g>
                {/* Heavy-lidded closed sleepy downcast eyes + teardrops */}
                <path d="M65 65 L75 67" stroke="#252320" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M66 68 Q70 72 74 68" stroke="#252320" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M95 65 L85 67" stroke="#252320" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M86 68 Q90 72 94 68" stroke="#252320" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M75 82 Q80 77 85 82" stroke="#252320" strokeWidth="2.3" fill="none" strokeLinecap="round" />
                <path d="M64 74 Q61 81 64 84 Q67 81 64 74 Z" fill="#77B5E8" />
                <path d="M96 74 Q93 81 96 84 Q99 81 96 74 Z" fill="#77B5E8" />
              </g>
            )}
            {mood === "DRAMATIC" && !(isMini && perkedUp) && (
              <g>
                <path d="M66 67 L74 70" stroke="#252320" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M94 67 L86 70" stroke="#252320" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M74 82 Q80 76 86 82" stroke="#252320" strokeWidth="2.3" fill="none" strokeLinecap="round" />
                <path d="M64 74 Q61 81 64 84 Q67 81 64 74 Z" fill="#77B5E8" />
              </g>
            )}
          </g>
        ) : (
          <g transform={isDepressed ? "translate(0, 5)" : undefined}>
            {/* Dove wings */}
            <path
              d={
                isSad
                  ? "M54 90 Q34 106 48 118 Q62 114 66 98 Z"
                  : "M54 88 Q28 76 38 102 Q52 108 66 96 Z"
              }
              fill="#F3EFEA"
              stroke="#DED5C8"
              strokeWidth="1.5"
            />
            <path
              d={
                isSad
                  ? "M106 90 Q126 106 112 118 Q98 114 94 98 Z"
                  : "M106 88 Q132 76 122 102 Q108 108 94 96 Z"
              }
              fill="#F3EFEA"
              stroke="#DED5C8"
              strokeWidth="1.5"
            />
            {/* Dove body */}
            <ellipse cx="80" cy="98" rx="28" ry="26" fill="#FFFDF9" stroke="#E2D8CA" strokeWidth="1.8" />
            {/* Dove head */}
            <circle cx="80" cy="66" r="22" fill="#FFFDF9" stroke="#E2D8CA" strokeWidth="1.8" />
            {/* Tiny feet */}
            <path d="M70 123 L67 131 M70 123 L73 131" stroke="#E09453" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M90 123 L87 131 M90 123 L93 131" stroke="#E09453" strokeWidth="2.5" strokeLinecap="round" />
            {/* Beak */}
            <polygon points="75,72 85,72 80,79" fill="#F2AA4C" stroke="#D78929" strokeWidth="1" />

            {/* Mood eyes */}
            {(mood === "HAPPY" || (isMini && perkedUp)) && (
              <g>
                <path d="M67 64 Q71 59 75 64" stroke="#252320" strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <path d="M85 64 Q89 59 93 64" stroke="#252320" strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <ellipse cx="63" cy="70" rx="4" ry="2.4" fill="#F3A69E" opacity="0.6" />
                <ellipse cx="97" cy="70" rx="4" ry="2.4" fill="#F3A69E" opacity="0.6" />
              </g>
            )}
            {mood === "PAIRED" && !(isMini && perkedUp) && (
              <g>
                <circle cx="70" cy="63" r="3.4" fill="#252320" />
                <circle cx="90" cy="63" r="3.4" fill="#252320" />
                <circle cx="71.2" cy="61.5" r="1.2" fill="#FFFFFF" />
                <circle cx="91.2" cy="61.5" r="1.2" fill="#FFFFFF" />
                <ellipse cx="63" cy="70" rx="4" ry="2.4" fill="#F3A69E" opacity="0.6" />
                <ellipse cx="97" cy="70" rx="4" ry="2.4" fill="#F3A69E" opacity="0.6" />
              </g>
            )}
            {mood === "WAITING" && !(isMini && perkedUp) && (
              <g>
                <circle cx="70" cy="64" r="3.2" fill="#252320" />
                <circle cx="90" cy="64" r="3.2" fill="#252320" />
                <circle cx="71" cy="62.8" r="1" fill="#FFFFFF" />
                <circle cx="91" cy="62.8" r="1" fill="#FFFFFF" />
              </g>
            )}
            {isDepressed && !(isMini && perkedUp) && (
              <g>
                {/* Heavy-lidded closed sleepy downcast eyes + teardrops */}
                <path d="M65 61 L75 63" stroke="#252320" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M66 64 Q70 68 74 64" stroke="#252320" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M95 61 L85 63" stroke="#252320" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M86 64 Q90 68 94 64" stroke="#252320" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                <path d="M64 70 Q61 77 64 80 Q67 77 64 70 Z" fill="#77B5E8" />
                <path d="M96 70 Q93 77 96 80 Q99 77 96 70 Z" fill="#77B5E8" />
              </g>
            )}
            {mood === "DRAMATIC" && !(isMini && perkedUp) && (
              <g>
                <path d="M66 63 L74 66" stroke="#252320" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M94 63 L86 66" stroke="#252320" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M64 70 Q61 77 64 80 Q67 77 64 70 Z" fill="#77B5E8" />
              </g>
            )}
          </g>
        )}

        <HatSvg hatKey={hatKey} />
      </svg>
    </div>
  );
}
