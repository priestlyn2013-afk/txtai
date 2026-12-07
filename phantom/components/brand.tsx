"use client";
import { useId } from "react";
/** Original PHANTOM insignia. Decorative; surrounding controls supply their names. */
export function PhantomSigil({ className = "" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={"phantom-sigil " + className}
      viewBox="0 0 100 110"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={"flame" + id}
          x1="20"
          y1="10"
          x2="75"
          y2="100"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#d596ff" />
          <stop offset=".5" stopColor="#8f32ef" />
          <stop offset="1" stopColor="#391074" />
        </linearGradient>
        <linearGradient
          id={"hood" + id}
          x1="25"
          y1="22"
          x2="75"
          y2="94"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#b56bff" />
          <stop offset=".55" stopColor="#6825b0" />
          <stop offset="1" stopColor="#231035" />
        </linearGradient>
      </defs>
      <path
        d="M51 3C55 18 73 20 70 37L82 29C78 46 99 52 88 75L80 91L78 73C72 88 59 101 50 105C39 100 25 89 21 75L21 93C9 81 5 69 13 56L14 42L23 53C20 34 37 29 34 16L41 25C47 19 49 12 51 3Z"
        fill={"url(#flame" + id + ")"}
      />
      <path
        d="M50 20C39 36 18 45 20 66C21 84 38 97 50 102C65 95 82 82 80 65C78 47 60 34 50 20Z"
        fill="#1b0c2c"
        stroke="#ab5dff"
        strokeWidth="1.5"
      />
      <path
        d="M50 28L71 52L78 76L63 89L66 66L50 49L34 65L37 89L23 76L29 53L50 28Z"
        fill={"url(#hood" + id + ")"}
      />
      <path
        d="M50 45C41 54 30 58 31 71C32 82 43 91 50 95C61 89 69 81 70 70C71 60 58 53 50 45Z"
        fill="#080510"
      />
      <path
        d="M37 65L46 69L43 73L36 69L37 65ZM63 65L54 69L57 73L64 69L63 65Z"
        fill="#d6b0ff"
      />
      <path
        d="M32 52L48 31M68 52L53 32"
        stroke="#e7bbff"
        strokeOpacity=".7"
        strokeWidth="1.2"
      />
    </svg>
  );
}
export function KojiPortrait() {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className="koji-portrait"
      viewBox="0 0 180 150"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={"aura" + id}>
          <stop stopColor="#7923c4" stopOpacity=".65" />
          <stop offset="1" stopColor="#7923c4" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={"cloak" + id}
          x1="48"
          y1="25"
          x2="132"
          y2="141"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#a95aff" />
          <stop offset=".45" stopColor="#41116e" />
          <stop offset="1" stopColor="#180b28" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="84" rx="85" ry="65" fill={"url(#aura" + id + ")"} />
      <path
        d="M37 137C38 119 50 105 58 98C36 66 62 30 89 15C121 35 143 68 123 98C139 113 146 126 146 138H37Z"
        fill={"url(#cloak" + id + ")"}
        stroke="#9c47e8"
        strokeWidth="1.5"
      />
      <path
        d="M89 30C62 53 49 72 62 98L77 110H104L118 97C133 73 115 47 89 30Z"
        fill="#10091e"
        stroke="#643393"
        strokeWidth="2"
      />
      <rect
        x="60"
        y="61"
        width="61"
        height="43"
        rx="20"
        fill="#090c19"
        stroke="#553777"
        strokeWidth="1.5"
      />
      <ellipse cx="76" cy="80" rx="5" ry="7" fill="#8eddff" />
      <ellipse cx="105" cy="80" rx="5" ry="7" fill="#8eddff" />
      <ellipse
        cx="76"
        cy="80"
        rx="9"
        ry="11"
        fill="#56baff"
        fillOpacity=".12"
      />
      <ellipse
        cx="105"
        cy="80"
        rx="9"
        ry="11"
        fill="#56baff"
        fillOpacity=".12"
      />
      <path
        d="M83 95Q90 100 98 95"
        stroke="#5983a6"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M56 108L71 122L65 138M125 108L108 122L116 138"
        stroke="#9b4ed4"
        strokeOpacity=".6"
        strokeWidth="2"
      />
      <path
        d="M46 53L40 66M136 57L142 69"
        stroke="#8e36e8"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="90" cy="127" r="4" fill="#b67bff" />
    </svg>
  );
}
