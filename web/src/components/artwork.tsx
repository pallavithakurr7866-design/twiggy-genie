import type { SVGProps } from 'react';

type SvgProps = SVGProps<SVGSVGElement>;

/**
 * Overhead volumetric brass Kadai Paneer feast with whole spices & rising steam.
 * Supports subtle pointer parallax offsets (px/py in -1..1).
 */
export function HeroKadaiFeast({
  px = 0,
  py = 0,
  className = 'w-full h-auto',
}: {
  px?: number;
  py?: number;
  className?: string;
}) {
  const spiceNear = `translate(${(px * 14).toFixed(1)}px, ${(py * 14).toFixed(1)}px)`;
  const spiceFar = `translate(${(px * -10).toFixed(1)}px, ${(py * -10).toFixed(1)}px)`;
  const bowlShift = `translate(${(px * 5).toFixed(1)}px, ${(py * 5).toFixed(1)}px)`;

  return (
    <svg
      viewBox="0 0 600 600"
      fill="none"
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Warm cast ground ring under kadai */}
        <radialGradient id="kadai-ground" cx="50%" cy="50%" r="50%">
          <stop offset="62%" stopColor="#16110E" stopOpacity="0.28" />
          <stop offset="86%" stopColor="#16110E" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#16110E" stopOpacity="0" />
        </radialGradient>

        {/* Hammered brass outer rim */}
        <linearGradient id="brass-rim" x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#FCE19A" />
          <stop offset="28%" stopColor="#D78E1C" />
          <stop offset="56%" stopColor="#8E4E09" />
          <stop offset="82%" stopColor="#E6A93B" />
          <stop offset="100%" stopColor="#6B3705" />
        </linearGradient>

        {/* Inner brushed copper-brass bevel */}
        <linearGradient id="brass-inner" x1="85%" y1="15%" x2="15%" y2="85%">
          <stop offset="0%" stopColor="#5D2E05" />
          <stop offset="45%" stopColor="#A96012" />
          <stop offset="100%" stopColor="#F8D27A" />
        </linearGradient>

        {/* Rich spiced Kadai Paneer tomato-onion masala gravy */}
        <radialGradient id="gravy-base" cx="44%" cy="40%" r="56%">
          <stop offset="0%" stopColor="#E0501A" />
          <stop offset="48%" stopColor="#C13114" />
          <stop offset="82%" stopColor="#8E1E0B" />
          <stop offset="100%" stopColor="#5C1206" />
        </radialGradient>

        {/* Glistening tadka oil gloss */}
        <radialGradient id="tadka-sheen" cx="35%" cy="32%" r="48%">
          <stop offset="0%" stopColor="#FF9E44" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#E0501A" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#C13114" stopOpacity="0" />
        </radialGradient>

        {/* Paneer sculpted face gradient */}
        <linearGradient id="paneer-top" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="70%" stopColor="#F5E5C3" />
          <stop offset="100%" stopColor="#E3BC7A" />
        </linearGradient>

        <linearGradient id="paneer-side" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E3BA76" />
          <stop offset="100%" stopColor="#B86B22" />
        </linearGradient>

        {/* Chilli gloss */}
        <linearGradient id="chilli-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E8461E" />
          <stop offset="65%" stopColor="#B3240C" />
          <stop offset="100%" stopColor="#721205" />
        </linearGradient>

        {/* Cardamom pod */}
        <linearGradient id="cardamom-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B4BF68" />
          <stop offset="65%" stopColor="#748234" />
          <stop offset="100%" stopColor="#46521B" />
        </linearGradient>
      </defs>

      {/* Architectural Dabba Signal coordinate grid behind vessel */}
      <g opacity="0.22" stroke="#16110E" strokeWidth="1.5">
        <circle cx="300" cy="300" r="268" strokeDasharray="6 10" />
        <circle cx="300" cy="300" r="228" />
        <line x1="300" y1="16" x2="300" y2="56" />
        <line x1="300" y1="544" x2="300" y2="584" />
        <line x1="16" y1="300" x2="56" y2="300" />
        <line x1="544" y1="300" x2="584" y2="300" />
      </g>

      {/* Small geometric Dabbawala routing signal marks on outer ring */}
      <g style={{ transform: spiceFar, transition: 'transform 180ms ease-out' }}>
        <polygon points="94,126 112,96 130,126" fill="#16110E" />
        <circle cx="508" cy="118" r="11" fill="#C13114" stroke="#16110E" strokeWidth="2.5" />
        <rect
          x="484"
          y="468"
          width="22"
          height="22"
          rx="4"
          transform="rotate(45 495 479)"
          fill="#16110E"
        />
        <circle cx="102" cy="482" r="8" stroke="#16110E" strokeWidth="2.5" />
      </g>

      {/* Main Brass Kadai Group */}
      <g style={{ transform: bowlShift, transition: 'transform 220ms ease-out' }}>
        {/* Soft cast footprint */}
        <ellipse cx="306" cy="316" rx="206" ry="202" fill="url(#kadai-ground)" />

        {/* Left & Right Forged Iron Kadai Handles */}
        <path
          d="M114 252 C74 252 68 348 114 348"
          stroke="#16110E"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M112 256 C80 256 76 344 112 344"
          stroke="#463C35"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M486 252 C526 252 532 348 486 348"
          stroke="#16110E"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M488 256 C520 256 524 344 488 344"
          stroke="#463C35"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Brass rivets attaching handles */}
        <circle cx="117" cy="264" r="4.5" fill="#FCE19A" stroke="#16110E" strokeWidth="1.8" />
        <circle cx="117" cy="336" r="4.5" fill="#FCE19A" stroke="#16110E" strokeWidth="1.8" />
        <circle cx="483" cy="264" r="4.5" fill="#FCE19A" stroke="#16110E" strokeWidth="1.8" />
        <circle cx="483" cy="336" r="4.5" fill="#FCE19A" stroke="#16110E" strokeWidth="1.8" />

        {/* Outer Hammered Brass Rim */}
        <circle
          cx="300"
          cy="300"
          r="192"
          fill="url(#brass-rim)"
          stroke="#16110E"
          strokeWidth="3.5"
        />
        {/* Inner rolled brass bevel */}
        <circle
          cx="300"
          cy="300"
          r="172"
          fill="url(#brass-inner)"
          stroke="#16110E"
          strokeWidth="2"
        />

        {/* Rich Spiced Kadai Gravy */}
        <circle cx="300" cy="300" r="158" fill="url(#gravy-base)" />
        <circle cx="300" cy="300" r="158" fill="url(#tadka-sheen)" />

        {/* Simmering gravy contour swirls */}
        <path
          d="M196 244 C228 214 278 202 326 212"
          stroke="#F28232"
          strokeOpacity="0.48"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M398 358 C372 396 322 414 270 406"
          stroke="#6A1405"
          strokeOpacity="0.6"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M210 364 C236 392 276 410 318 408"
          stroke="#F48F3A"
          strokeOpacity="0.34"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Charred Green & Red Capsicum (Bell Pepper) Slices */}
        <path
          d="M204 282 C194 252 214 228 242 234 C236 250 226 268 204 282 Z"
          fill="#2D6A32"
          stroke="#16110E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M209 270 C206 254 216 242 230 242"
          stroke="#72B55C"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M394 256 C418 274 416 306 392 318 C388 298 386 278 394 256 Z"
          fill="#2D6A32"
          stroke="#16110E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M396 268 C406 280 404 296 394 306"
          stroke="#72B55C"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M276 418 C306 426 338 416 346 392 C324 398 298 400 276 418 Z"
          fill="#2D6A32"
          stroke="#16110E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Glossy Red Onion Petals */}
        <path
          d="M342 192 C372 194 394 212 390 232 C374 220 356 210 342 192 Z"
          fill="#7D2047"
          stroke="#16110E"
          strokeWidth="2"
        />
        <path
          d="M352 198 C368 202 380 212 382 222"
          stroke="#D790AA"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M196 336 C188 364 202 388 224 390 C216 372 208 354 196 336 Z"
          fill="#7D2047"
          stroke="#16110E"
          strokeWidth="2"
        />
        <path
          d="M200 348 C198 364 206 376 216 382"
          stroke="#D790AA"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Sculpted Charred Paneer Cubes (3D Isometric Tiles with Tandoor Grill Marks) */}
        {[
          { x: 244, y: 214, rot: -14, s: 1.04 },
          { x: 320, y: 222, rot: 18, s: 0.96 },
          { x: 218, y: 294, rot: 9, s: 1.0 },
          { x: 292, y: 282, rot: -8, s: 1.12 },
          { x: 362, y: 310, rot: 22, s: 0.94 },
          { x: 254, y: 356, rot: -20, s: 0.98 },
          { x: 328, y: 354, rot: 12, s: 1.02 },
        ].map((cube, idx) => (
          <g
            key={idx}
            transform={`translate(${cube.x} ${cube.y}) rotate(${cube.rot}) scale(${cube.s})`}
          >
            {/* Soft gravy recess shadow */}
            <rect x="-20" y="-14" width="44" height="36" rx="7" fill="#4E0E04" fillOpacity="0.45" />
            {/* Side extrusion */}
            <rect
              x="-22"
              y="-14"
              width="42"
              height="34"
              rx="7"
              fill="url(#paneer-side)"
              stroke="#16110E"
              strokeWidth="2.2"
            />
            {/* Top cream paneer face */}
            <rect
              x="-22"
              y="-20"
              width="42"
              height="32"
              rx="7"
              fill="url(#paneer-top)"
              stroke="#16110E"
              strokeWidth="2.2"
            />
            {/* Golden tandoor sear lines */}
            <path
              d="M-13 -9 L10 -12 M-11 -1 L12 -4 M-8 6 L8 4"
              stroke="#B45716"
              strokeOpacity="0.65"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Specular sheen dot */}
            <circle cx="-11" cy="-14" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
          </g>
        ))}

        {/* Golden Ginger Juliennes */}
        <g stroke="#F8D88B" strokeWidth="2.6" strokeLinecap="round">
          <line x1="278" y1="264" x2="312" y2="254" />
          <line x1="286" y1="272" x2="318" y2="266" />
          <line x1="296" y1="334" x2="326" y2="322" />
          <line x1="242" y1="322" x2="268" y2="334" />
        </g>

        {/* Fresh Coriander Sprigs (Center Garnish) */}
        <g stroke="#16110E" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M294 294 C282 280 278 264 290 258 C302 254 310 272 298 292 Z" fill="#3B8C40" />
          <path d="M300 294 C314 282 332 282 334 294 C336 306 316 310 300 298 Z" fill="#4BA44F" />
          <path d="M294 298 C280 306 270 318 278 328 C288 336 302 318 298 300 Z" fill="#2E7533" />
          <path
            d="M298 298 C308 312 316 324 308 334"
            stroke="#2E7533"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>

        {/* Roasted Cumin & Coriander Seed Flecks */}
        <g fill="#2A1208" opacity="0.82">
          <ellipse cx="228" cy="258" rx="3.2" ry="1.4" transform="rotate(28 228 258)" />
          <ellipse cx="366" cy="264" rx="3.2" ry="1.4" transform="rotate(-35 366 264)" />
          <ellipse cx="388" cy="340" rx="3" ry="1.3" transform="rotate(42 388 340)" />
          <ellipse cx="218" cy="348" rx="3.2" ry="1.4" transform="rotate(-22 218 348)" />
          <ellipse cx="304" cy="396" rx="3" ry="1.3" transform="rotate(14 304 396)" />
          <circle cx="348" cy="284" r="2.2" fill="#FCE19A" />
          <circle cx="268" cy="242" r="2" fill="#FCE19A" />
          <circle cx="282" cy="382" r="2.2" fill="#FCE19A" />
        </g>

        {/* Curry leaf sprig tucked at top-left edge of kadai */}
        <g transform="translate(152 192) rotate(-38)">
          <path
            d="M0 0 C14 -6 28 -8 46 -6"
            stroke="#235428"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M8 -3 C10 -14 19 -16 22 -5 C16 -3 12 -2 8 -3 Z"
            fill="#357A3B"
            stroke="#16110E"
            strokeWidth="1.5"
          />
          <path
            d="M22 -5 C25 -17 35 -18 37 -6 C31 -4 26 -4 22 -5 Z"
            fill="#418F47"
            stroke="#16110E"
            strokeWidth="1.5"
          />
          <path
            d="M14 -1 C17 9 27 10 29 -2 C23 -2 18 -1 14 -1 Z"
            fill="#2B6730"
            stroke="#16110E"
            strokeWidth="1.5"
          />
          <path
            d="M30 -4 C34 6 43 6 45 -5 C39 -4 34 -4 30 -4 Z"
            fill="#357A3B"
            stroke="#16110E"
            strokeWidth="1.5"
          />
        </g>

        {/* Top Specular Metallic Arc on Brass Rim */}
        <path
          d="M178 164 A184 184 0 0 1 398 142"
          stroke="#FFF5D6"
          strokeOpacity="0.65"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Hammered brass dimple accents along rim */}
        <g fill="#FFF5D6" fillOpacity="0.28">
          <ellipse cx="144" cy="212" rx="6" ry="3.2" transform="rotate(-62 144 212)" />
          <ellipse cx="132" cy="368" rx="6" ry="3.2" transform="rotate(68 132 368)" />
          <ellipse cx="456" cy="218" rx="6" ry="3.2" transform="rotate(62 456 218)" />
          <ellipse cx="448" cy="382" rx="6" ry="3.2" transform="rotate(-55 448 382)" />
          <ellipse cx="298" cy="482" rx="7" ry="3.2" />
        </g>
      </g>

      {/* Volumetric Rising Steam Ribbons */}
      <g fill="none" strokeLinecap="round">
        <path
          className="animate-steam-1"
          d="M244 202 C230 166 262 146 248 112"
          stroke="#FFFDF8"
          strokeOpacity="0.72"
          strokeWidth="6"
        />
        <path
          className="animate-steam-2"
          d="M302 184 C320 144 286 122 308 82"
          stroke="#FFFDF8"
          strokeOpacity="0.82"
          strokeWidth="7"
        />
        <path
          className="animate-steam-3"
          d="M358 206 C372 174 344 154 360 120"
          stroke="#FFFDF8"
          strokeOpacity="0.66"
          strokeWidth="5.5"
        />
      </g>

      {/* Orbital Whole Spices — Pointer Parallax Foreground */}
      <g style={{ transform: spiceNear, transition: 'transform 140ms ease-out' }}>
        {/* Whole Kashmiri Red Chilli (Top Right) */}
        <g transform="translate(464 164) rotate(28)">
          <path
            d="M0 -8 C16 -24 22 -38 28 -44"
            stroke="#2D6A32"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M-8 -4 C14 -12 34 18 20 66 C12 90 -6 106 -14 114 C-14 96 -6 72 -4 48 C-2 24 -18 4 -8 -4 Z"
            fill="url(#chilli-grad)"
            stroke="#16110E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M6 12 C12 28 10 50 2 70"
            stroke="#FF9A7A"
            strokeOpacity="0.7"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Star Anise Pod (Bottom Left) */}
        <g transform="translate(114 416) rotate(-15)">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path
                d="M0 0 C8 -10 10 -28 0 -38 C-10 -28 -8 -10 0 0 Z"
                fill="#5A2811"
                stroke="#16110E"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <ellipse cx="0" cy="-21" rx="3.4" ry="5.5" fill="#B5652A" />
              <circle cx="-0.8" cy="-22.5" r="1.2" fill="#FCE19A" />
            </g>
          ))}
          <circle cx="0" cy="0" r="7" fill="#3D1A0B" stroke="#16110E" strokeWidth="2" />
        </g>

        {/* Green Cardamom Pods (Top Left) */}
        <g transform="translate(96 196) rotate(-32)">
          <path
            d="M0 -22 C14 -14 16 14 0 24 C-16 14 -14 -14 0 -22 Z"
            fill="url(#cardamom-grad)"
            stroke="#16110E"
            strokeWidth="2.3"
          />
          <path
            d="M0 -18 V20 M-6 -12 C-4 0 -4 8 -6 14 M6 -12 C4 0 4 8 6 14"
            stroke="#364015"
            strokeWidth="1.5"
          />
        </g>

        {/* Garlic Clove (Bottom Right) */}
        <g transform="translate(476 416) rotate(22)">
          <path
            d="M-6 -26 C18 -14 26 14 8 28 C-14 34 -28 16 -22 -4 C-18 -18 -12 -22 -6 -26 Z"
            fill="#F6F5F2"
            stroke="#16110E"
            strokeWidth="2.4"
          />
          <path
            d="M-4 -20 C6 -4 6 14 -2 24"
            stroke="#D5C8B8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Whole Black Peppercorns */}
        {[
          [154, 134, 7],
          [176, 118, 5.5],
          [432, 476, 6.5],
          [408, 492, 5],
          [82, 304, 6],
        ].map(([cx, cy, r], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="#16110E" />
            <circle cx={(cx ?? 0) - 2} cy={(cy ?? 0) - 2} r={(r ?? 5) * 0.28} fill="#706257" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Minimal geometric architectural silhouettes for the six real Indian cities. */
export function CityMonogram({
  city,
  className = 'h-6 w-6',
}: {
  city: string;
  className?: string;
}) {
  switch (city) {
    case 'Bengaluru':
      // Vidhana Soudha grand dome & colonnade
      return (
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
          <path
            d="M4 23H24M6 23V16H22V23"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M9 16C9 12 11.2 9.5 14 9.5C16.8 9.5 19 12 19 16"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M14 9.5V5.5M10 19.5V23M14 19.5V23M18 19.5V23"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'Mumbai':
      // Gateway of India central triumphal arch
      return (
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
          <path
            d="M4 23V11H24V23M4 11L7 7H21L24 11"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 23V17.5C10.5 15.2 12 13.8 14 13.8C16 13.8 17.5 15.2 17.5 17.5V23"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path d="M7 7V5M21 7V5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'Delhi':
      // India Gate stepped arch
      return (
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
          <path
            d="M5 23V9H23V23M7 9V6.5H21V9M9 6.5V5H19V6.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M11 23V16C11 14.3 12.3 13 14 13C15.7 13 17 14.3 17 16V23"
            stroke="currentColor"
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'Hyderabad':
      // Charminar twin minarets + arch
      return (
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
          <path
            d="M7 23V6M21 23V6M5.5 10H8.5M19.5 10H22.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M7 14H21M10.5 23V18.5C10.5 16.8 12 15.6 14 15.6C16 15.6 17.5 16.8 17.5 18.5V23"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="7" cy="5.5" r="1.3" fill="currentColor" />
          <circle cx="21" cy="5.5" r="1.3" fill="currentColor" />
        </svg>
      );
    case 'Chennai':
      // Gopuram stepped temple tower
      return (
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
          <path
            d="M5 23H23L20.5 18H7.5L5 23Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8 18L10 13H18L20 18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 13L12 8.5H16L17.5 13M12 8.5C12 6.8 16 6.8 16 8.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      // Pune Shaniwar Wada arched bastion
      return (
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
          <path
            d="M4 23V12H8V9H11V12H17V9H20V12H24V23"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 23V18C10.5 16 12 14.5 14 14.5C16 14.5 17.5 16 17.5 18V23"
            stroke="currentColor"
            strokeWidth="1.8"
          />
        </svg>
      );
  }
}

/** Kinetic spoken-word waveform sculpture for Act II ("Order by talking"). */
export function VoiceWaveSculpture({ className = 'w-full h-24' }: SvgProps) {
  const bars = [
    { x: 14, h: 24, d: '0ms', fill: '#16110E' },
    { x: 32, h: 46, d: '120ms', fill: '#16110E' },
    { x: 50, h: 68, d: '240ms', fill: '#C13114' },
    { x: 68, h: 42, d: '360ms', fill: '#16110E' },
    { x: 86, h: 76, d: '480ms', fill: '#F2A71B' },
    { x: 104, h: 54, d: '600ms', fill: '#16110E' },
    { x: 122, h: 30, d: '720ms', fill: '#C13114' },
    { x: 140, h: 64, d: '200ms', fill: '#16110E' },
    { x: 158, h: 82, d: '340ms', fill: '#F2A71B' },
    { x: 176, h: 48, d: '460ms', fill: '#16110E' },
    { x: 194, h: 34, d: '580ms', fill: '#C13114' },
    { x: 212, h: 58, d: '160ms', fill: '#16110E' },
    { x: 230, h: 28, d: '400ms', fill: '#16110E' },
  ];
  return (
    <svg viewBox="0 0 248 96" fill="none" aria-hidden="true" className={className}>
      <line
        x1="0"
        y1="48"
        x2="248"
        y2="48"
        stroke="#16110E"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={48 - bar.h / 2}
          width="9"
          height={bar.h}
          rx="4.5"
          fill={bar.fill}
          className="animate-wave-bar"
          style={{ animationDelay: bar.d }}
        />
      ))}
    </svg>
  );
}

/** Sculpted studio illustrations for each of the 7 real allergens. */
export function AllergenArtwork({
  allergen,
  className = 'h-14 w-14',
}: {
  allergen: string;
  className?: string;
}) {
  switch (allergen) {
    case 'peanut':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          {/* Sculpted peanut shell */}
          <path
            d="M21 15C27 9 37 11 38 19C39 24 35 28 37 32C40 36 47 38 45 46C43 54 32 56 26 50C21 45 24 39 21 34C18 30 14 22 21 15Z"
            fill="#F2A71B"
            stroke="#16110E"
            strokeWidth="2.4"
          />
          <path
            d="M24 22L32 18M24 28L34 25M26 39L39 36M28 46L40 43"
            stroke="#7D4A00"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Inner peanut kernel peeking */}
          <ellipse
            cx="44"
            cy="21"
            rx="6.5"
            ry="9"
            transform="rotate(26 44 21)"
            fill="#F6F5F2"
            stroke="#16110E"
            strokeWidth="2.2"
          />
          <path d="M44 15V26" stroke="#C13114" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'dairy':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          {/* Traditional steel milk lota / pitcher */}
          <path
            d="M23 16H41L39 24C44 28 46 36 43 44C41 49 37 52 32 52C27 52 23 49 21 44C18 36 20 28 25 24L23 16Z"
            fill="#F6F5F2"
            stroke="#16110E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <ellipse
            cx="32"
            cy="16"
            rx="9"
            ry="3"
            fill="#F2A71B"
            stroke="#16110E"
            strokeWidth="2.2"
          />
          <path
            d="M26 35C29 33 35 37 38 35"
            stroke="#16110E"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'egg':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <path
            d="M32 11C42 11 49 27 49 39C49 48 41.5 54 32 54C22.5 54 15 48 15 39C15 27 22 11 32 11Z"
            fill="#F6F5F2"
            stroke="#16110E"
            strokeWidth="2.4"
          />
          <circle cx="32" cy="38" r="9" fill="#F2A71B" stroke="#16110E" strokeWidth="2.2" />
          <circle cx="29" cy="35" r="2.2" fill="#FFFDF8" />
        </svg>
      );
    case 'gluten':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          {/* Sculpted wheat stalk */}
          <path d="M32 54V12" stroke="#16110E" strokeWidth="2.5" strokeLinecap="round" />
          {[18, 28, 38].map((y) => (
            <g key={y}>
              <path
                d={`M32 ${y + 6}C24 ${y + 4} 20 ${y - 2} 22 ${y - 8}C28 ${y - 6} 32 ${y} 32 ${y + 6}Z`}
                fill="#F2A71B"
                stroke="#16110E"
                strokeWidth="2.1"
              />
              <path
                d={`M32 ${y + 6}C40 ${y + 4} 44 ${y - 2} 42 ${y - 8}C36 ${y - 6} 32 ${y} 32 ${y + 6}Z`}
                fill="#F2A71B"
                stroke="#16110E"
                strokeWidth="2.1"
              />
            </g>
          ))}
        </svg>
      );
    case 'shellfish':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          {/* Curved sculpted prawn */}
          <path
            d="M44 22C44 15 36 12 28 14C18 17 13 28 16 39C19 49 29 53 38 50C44 48 48 43 46 39C42 38 38 41 34 40C28 39 25 34 27 28C29 23 36 22 44 22Z"
            fill="#F2A71B"
            stroke="#16110E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="18" r="2" fill="#16110E" />
          <path
            d="M44 17C50 14 54 16 56 20M22 25L29 29M18 35L26 36M24 44L31 41"
            stroke="#16110E"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'soy':
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          {/* Soy bean pod */}
          <path
            d="M15 44C14 34 22 24 34 18C42 14 48 15 50 20C52 25 46 35 36 42C26 49 16 50 15 44Z"
            fill="#F6F5F2"
            stroke="#16110E"
            strokeWidth="2.4"
          />
          <circle cx="24" cy="40" r="4.5" fill="#F2A71B" stroke="#16110E" strokeWidth="2" />
          <circle cx="34" cy="32" r="4.8" fill="#F2A71B" stroke="#16110E" strokeWidth="2" />
          <circle cx="43" cy="24" r="4.2" fill="#F2A71B" stroke="#16110E" strokeWidth="2" />
        </svg>
      );
    default:
      // tree_nut — curved cashew & almond pair
      return (
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <path
            d="M20 20C28 11 44 13 46 25C48 35 40 48 28 50C20 51 17 44 22 39C26 35 31 33 30 27C29 23 23 24 20 20Z"
            fill="#F6F5F2"
            stroke="#16110E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M36 22C39 27 38 35 32 41"
            stroke="#F2A71B"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

/**
 * Interactive 4-tier Indian Dabba (tiffin carrier) for Act IV ("Nothing is ordered until you say yes").
 * Lid stays securely latched until unlatched=true, then lifts smoothly to reveal warm golden glow.
 */
export function DabbaStackGraphic({
  unlatched = false,
  className = 'w-full max-w-[340px] h-auto',
}: {
  unlatched?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="48 16 352 390" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="dabba-steel" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D9D3C7" />
          <stop offset="28%" stopColor="#FAF9F6" />
          <stop offset="68%" stopColor="#CFC7BA" />
          <stop offset="100%" stopColor="#8E8477" />
        </linearGradient>
        <linearGradient id="dabba-haldi" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D68A0E" />
          <stop offset="30%" stopColor="#FBC34A" />
          <stop offset="72%" stopColor="#F2A71B" />
          <stop offset="100%" stopColor="#B87106" />
        </linearGradient>
        <linearGradient id="dabba-mirch" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94200A" />
          <stop offset="30%" stopColor="#E04826" />
          <stop offset="72%" stopColor="#C13114" />
          <stop offset="100%" stopColor="#7C1A08" />
        </linearGradient>
        <radialGradient id="lid-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F2A71B" stopOpacity="0.85" />
          <stop offset="60%" stopColor="#F2A71B" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F2A71B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Architectural diagram callout ticks on right side */}
      <g fontFamily="var(--font-sans)" fontSize="12" fontWeight="700">
        <line
          x1="258"
          y1="156"
          x2="298"
          y2="156"
          stroke="#F2A71B"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        <circle cx="298" cy="156" r="3" fill="#F2A71B" />
        <text x="308" y="160" fill="#F2A71B">
          {unlatched ? 'Approved' : 'Your yes'}
        </text>

        <line
          x1="258"
          y1="214"
          x2="298"
          y2="214"
          stroke="#F6F5F2"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle cx="298" cy="214" r="2.5" fill="#F6F5F2" />
        <text x="308" y="218" fill="#F6F5F2">
          Your dish
        </text>

        <line
          x1="258"
          y1="274"
          x2="298"
          y2="274"
          stroke="#F6F5F2"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle cx="298" cy="274" r="2.5" fill="#C13114" />
        <text x="308" y="278" fill="#D4CAC0">
          Guardrails
        </text>

        <line
          x1="258"
          y1="334"
          x2="298"
          y2="334"
          stroke="#F6F5F2"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle cx="298" cy="334" r="2.5" fill="#F6F5F2" />
        <text x="308" y="338" fill="#D4CAC0">
          Pay in ₹
        </text>
      </g>

      {/* Outer side frame rails of the Indian tiffin carrier */}
      <path
        d="M84 114 V358 C84 374 96 382 114 382 H226 C244 382 256 374 256 358 V114"
        stroke="#F6F5F2"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M84 114 C84 56 256 56 256 114"
        stroke="#F2A71B"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Top carry grip */}
      <rect
        x="136"
        y="56"
        width="68"
        height="16"
        rx="8"
        fill="#F2A71B"
        stroke="#16110E"
        strokeWidth="3"
      />

      {/* Tier 4 (Bottom — Steel) */}
      <rect
        x="96"
        y="302"
        width="148"
        height="64"
        rx="14"
        fill="url(#dabba-steel)"
        stroke="#16110E"
        strokeWidth="3"
      />
      <line x1="96" y1="316" x2="244" y2="316" stroke="#16110E" strokeWidth="2.5" />
      {/* Signal mark on bottom tier */}
      <circle cx="170" cy="340" r="7" fill="#16110E" />

      {/* Tier 3 (Mirch Enamel — Guardrails) */}
      <rect
        x="96"
        y="242"
        width="148"
        height="64"
        rx="14"
        fill="url(#dabba-mirch)"
        stroke="#16110E"
        strokeWidth="3"
      />
      <line x1="96" y1="256" x2="244" y2="256" stroke="#16110E" strokeWidth="2.5" />
      <polygon points="170,268 180,286 160,286" fill="#F6F5F2" />

      {/* Tier 2 (Haldi Enamel — Dish) */}
      <rect
        x="96"
        y="182"
        width="148"
        height="64"
        rx="14"
        fill="url(#dabba-haldi)"
        stroke="#16110E"
        strokeWidth="3"
      />
      <line x1="96" y1="196" x2="244" y2="196" stroke="#16110E" strokeWidth="2.5" />
      <rect
        x="162"
        y="210"
        width="16"
        height="16"
        rx="3"
        transform="rotate(45 170 218)"
        fill="#16110E"
      />

      {/* Warm golden glow + rising steam revealed when lid unlatches */}
      <g
        style={{
          opacity: unlatched ? 1 : 0,
          transition: 'opacity 360ms ease',
        }}
      >
        <ellipse cx="170" cy="178" rx="82" ry="32" fill="url(#lid-glow)" />
        <path
          className="animate-steam-1"
          d="M148 176 C142 158 156 148 150 132"
          stroke="#F6F5F2"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          className="animate-steam-2"
          d="M170 172 C178 152 162 140 172 122"
          stroke="#F2A71B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          className="animate-steam-3"
          d="M192 176 C198 158 184 148 190 132"
          stroke="#F6F5F2"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* Tier 1 (Top Steel Tier + Animated Lid & Side Clasps) */}
      <g
        style={{
          transform: unlatched ? 'translateY(-24px) rotate(-3deg)' : 'translateY(0px)',
          transformOrigin: '170px 150px',
          transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <rect
          x="96"
          y="128"
          width="148"
          height="56"
          rx="14"
          fill="url(#dabba-steel)"
          stroke="#16110E"
          strokeWidth="3"
        />
        {/* Domed lid cap */}
        <path
          d="M104 128 C108 106 232 106 236 128 Z"
          fill="#F2A71B"
          stroke="#16110E"
          strokeWidth="3"
        />
        {/* Lid knob */}
        <rect
          x="158"
          y="98"
          width="24"
          height="12"
          rx="6"
          fill="#F6F5F2"
          stroke="#16110E"
          strokeWidth="3"
        />
        {/* Center approval indicator */}
        <circle
          cx="170"
          cy="156"
          r="11"
          fill={unlatched ? '#F2A71B' : '#C13114'}
          stroke="#16110E"
          strokeWidth="2.5"
        />
        {unlatched ? (
          <path
            d="M165 156L168.8 159.8L176 152.5"
            stroke="#16110E"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path d="M166 156H174" stroke="#F6F5F2" strokeWidth="2.6" strokeLinecap="round" />
        )}
      </g>

      {/* Side brass locking clasps */}
      <rect
        x="75"
        y="162"
        width="18"
        height="34"
        rx="6"
        fill={unlatched ? '#F2A71B' : '#C13114'}
        stroke="#16110E"
        strokeWidth="2.8"
        style={{
          transform: unlatched ? 'translateX(-8px) rotate(-18deg)' : 'none',
          transformOrigin: '84px 179px',
          transition: 'transform 340ms ease, fill 300ms ease',
        }}
      />
      <rect
        x="247"
        y="162"
        width="18"
        height="34"
        rx="6"
        fill={unlatched ? '#F2A71B' : '#C13114'}
        stroke="#16110E"
        strokeWidth="2.8"
        style={{
          transform: unlatched ? 'translateX(8px) rotate(18deg)' : 'none',
          transformOrigin: '256px 179px',
          transition: 'transform 340ms ease, fill 300ms ease',
        }}
      />
    </svg>
  );
}

/** Sculpted empty brass katori bowl with rising aroma curves for empty Chat / Cart states. */
export function EmptyTiffinArt({ className = 'h-20 w-24' }: SvgProps) {
  return (
    <svg viewBox="0 0 112 88" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="katori-gold" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FBC34A" />
          <stop offset="50%" stopColor="#F2A71B" />
          <stop offset="100%" stopColor="#B87106" />
        </linearGradient>
      </defs>
      {/* Rising aroma lines */}
      <path
        className="animate-steam-1"
        d="M42 29 C38 20 46 16 42 8"
        stroke="#C13114"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        className="animate-steam-2"
        d="M56 26 C60 17 52 13 56 5"
        stroke="#16110E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        className="animate-steam-3"
        d="M70 29 C74 20 66 16 70 8"
        stroke="#C13114"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Bowl body */}
      <path
        d="M18 42 C18 65 34 78 56 78 C78 78 94 65 94 42 Z"
        fill="url(#katori-gold)"
        stroke="#16110E"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Top rim ellipse */}
      <ellipse cx="56" cy="42" rx="38" ry="9" fill="#EAE6DE" stroke="#16110E" strokeWidth="2.8" />
      <ellipse cx="56" cy="43" rx="28" ry="5" fill="#D5CEC0" />
      {/* Base foot */}
      <path d="M38 82 H74" stroke="#16110E" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Illustrated Indian tiffin delivery scooter for the live order progress rail. */
export function DeliveryScooterArt({ className = 'h-7 w-9' }: SvgProps) {
  return (
    <svg viewBox="0 0 44 32" fill="none" aria-hidden="true" className={className}>
      {/* Rear tiffin carrier box */}
      <rect
        x="4"
        y="8"
        width="13"
        height="11"
        rx="2.5"
        fill="#F2A71B"
        stroke="#16110E"
        strokeWidth="2"
      />
      <line x1="4" y1="13.5" x2="17" y2="13.5" stroke="#16110E" strokeWidth="1.6" />
      {/* Scooter body */}
      <path
        d="M7 22 H28 L33 13 H29 M28 22 L35 22 C37 22 38 19 36 17 L32 11 H27"
        stroke="#16110E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 19 H23 L26 23 H11 Z"
        fill="#C13114"
        stroke="#16110E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Wheels */}
      <circle cx="12" cy="25" r="4.2" fill="#F6F5F2" stroke="#16110E" strokeWidth="2.2" />
      <circle cx="33" cy="25" r="4.2" fill="#F6F5F2" stroke="#16110E" strokeWidth="2.2" />
      <circle cx="12" cy="25" r="1.2" fill="#16110E" />
      <circle cx="33" cy="25" r="1.2" fill="#16110E" />
    </svg>
  );
}
