import React from "react";

interface CadennceLogoProps {
  size?: number;
  className?: string;
}

export const CadennceLogo: React.FC<CadennceLogoProps> = ({
  size = 28,
  className = "",
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Cadennce logo"
    >
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="9"
        fill="currentColor"
        fillOpacity=".1"
        stroke="currentColor"
        strokeOpacity=".28"
        strokeWidth="1.2"
      />
      {/* Acoustic cadence bars forming a C-wave */}
      <path
        d="M25.5 11.2C23.5 9.2 20.8 8 17.8 8C11.9 8 7.5 12.4 7.5 18C7.5 23.6 11.9 28 17.8 28C20.8 28 23.5 26.8 25.5 24.8"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <rect x="14.5" y="14" width="2.2" height="8" rx="1.1" fill="currentColor" />
      <rect x="18.8" y="11.5" width="2.2" height="13" rx="1.1" fill="currentColor" />
      <rect x="23.1" y="15" width="2.2" height="6" rx="1.1" fill="currentColor" />
    </svg>
  );
};
