import { useState } from "react";
import type { T } from "./settings";

// Use source image pixels. A patch from the right side of the stack
// covers the original shoes as the legs move.
const left =
  "M524 759 C514 780 507 805 502 834 Q480 833 474 846 L460 862 Q450 864 445 881 Q431 886 425 902 Q410 906 404 922 L381 950 Q365 955 370 990 Q383 1035 493 1003 Q568 970 569 948 L562 906 L555 874 Q563 856 541 848 Q551 795 570 759Z";
const right =
  "M680 751 C658 778 652 832 648 867 Q627 866 621 886 L615 896 Q603 900 601 917 L586 937 Q576 940 570 956 L554 982 Q535 985 539 1025 Q548 1061 629 1049 Q730 1024 722 965 L716 940 L708 904 Q713 885 688 876 Q694 789 722 771 L742 751Z";

export function Mascot({ t }: { t: T }) {
  const [ready, setReady] = useState(false);
  return (
    <svg
      className="mascot"
      opacity={ready ? 1 : 0}
      viewBox="0 0 1490 1056"
      role="img"
      aria-label={t(
        "Листок в кедах на стопке бумаги",
        "Listok in sneakers on a stack of paper",
      )}
    >
      <defs>
        <image
          id="paper-art"
          href="./listok-paper.webp"
          onLoad={() => setReady(true)}
          width="1490"
          height="1056"
        />
        <linearGradient
          id="joint"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="748"
          x2="0"
          y2="797"
        >
          <stop stopColor="white" />
          <stop offset="1" stopColor="black" />
        </linearGradient>
        <mask id="still">
          <path fill="white" d="M0 230H720L748 255H766L780 230H1490V1056H0Z" />
          <path
            fill="url(#joint)"
            stroke="url(#joint)"
            strokeWidth="7"
            d={left + right}
          />
        </mask>
        <clipPath id="eyes">
          <ellipse cx="689" cy="451" rx="28" ry="37" />
          <ellipse cx="821" cy="471" rx="28" ry="37" />
        </clipPath>
        <clipPath id="stack">
          <path d="M339 741H741V1056H339Z" />
        </clipPath>
        <clipPath id="leaves">
          <path d="M0 0H1490V235H780L767 256H746L719 235H0Z" />
        </clipPath>
        <clipPath id="first-shoe">
          <path d="M536 741 Q513 775 502 834 Q480 833 474 846 L460 862 Q450 864 445 881 Q431 886 425 902 Q410 906 404 922 L381 950 Q365 955 370 990 Q383 1037 493 1003 Q568 970 569 948 L562 906 L555 874 Q563 856 541 848 Q556 770 588 741Z" />
        </clipPath>
        <clipPath id="second-shoe">
          <path d="M692 740 Q657 773 648 867 Q627 866 621 886 L615 896 Q603 900 601 917 L586 937 Q576 940 570 956 L554 982 Q535 985 539 1025 Q548 1061 629 1049 Q730 1024 722 965 L716 940 L708 904 Q713 885 688 876 Q696 794 722 771 L750 740Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#stack)">
        <use href="#paper-art" transform="matrix(1.6 0 0 1 -926 -44)" />
      </g>
      <use href="#paper-art" mask="url(#still)" />
      <g clipPath="url(#eyes)">
        <use href="#paper-art" x="62" y="9" />
      </g>
      {/* The blink axis runs through both eye centers. */}
      <g transform="translate(689 451) rotate(8.62)">
        <g className="blink">
          <g
            transform="rotate(-8.62) translate(-689 -451)"
            clipPath="url(#eyes)"
          >
            <use href="#paper-art" />
          </g>
        </g>
      </g>
      <use className="sprout" href="#paper-art" clipPath="url(#leaves)" />
      <use className="shoe" href="#paper-art" clipPath="url(#first-shoe)" />
      <use
        className="shoe second"
        href="#paper-art"
        clipPath="url(#second-shoe)"
      />
    </svg>
  );
}
