import * as React from "react"
import { cn } from "@/lib/utils"

interface LogoProps extends React.SVGProps<SVGSVGElement> {
    // any additional props can be defined here
}

const Logo: React.FC<LogoProps> = ({ className, ...props }) => (
  <svg
    viewBox="0 0 160 100"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("h-8 w-auto text-primary-foreground", className)}
    fill="currentColor"
    {...props}
  >
    <g transform="translate(10, 0)">
      {/* Speech Bubble */}
      <path
        d="M65 0C29.1 0 0 24.62 0 55C0 68.45 6.3 80.6 16.8 89.2L5 99L26.37 87.1C37.33 92.93 50.63 96 65 96C100.9 96 130 71.38 130 41C130 10.62 100.9 0 65 0ZM65 82C39 82 18 64.4 18 41S39 0 65 0s47 17.6 47 41-21 41-47 41Z"
        transform="scale(0.8) translate(0, 5)"
        fillRule="evenodd"
        clipRule="evenodd"
      />
      
      {/* Infinity Symbol */}
      <path
        d="M65 33C56.72 33 50 39.72 50 48C50 56.28 56.72 63 65 63C73.28 63 80 56.28 80 48C80 39.72 73.28 33 65 33ZM65 57C60.03 57 56 52.97 56 48S60.03 39 65 39S74 43.03 74 48S69.97 57 65 57Z"
        transform="scale(1.2) translate(-21, -12)"
      />
       <path
        d="M87.2,48.1c0-6.1-4.9-11-11-11s-11,4.9-11,11c0,6.1,4.9,11,11,11S87.2,54.2,87.2,48.1z M78.2,48.1c0,1.1-0.9,2-2,2 s-2-0.9-2-2s0.9-2,2-2S78.2,47,78.2,48.1z"
        transform="scale(1.5) translate(-43, -16)"
      />
       <path
        d="M52.8,48.1c0-6.1-4.9-11-11-11s-11,4.9-11,11c0,6.1,4.9,11,11,11S52.8,54.2,52.8,48.1z M43.8,48.1c0,1.1-0.9,2-2,2 s-2-0.9-2-2s0.9-2,2-2S43.8,47,43.8,48.1z"
        transform="scale(1.5) translate(-5, -16)"
       />

      {/* Sound waves */}
      <g transform="translate(110, 28)">
        <path d="M5.1 0C2.3 0 0 2.3 0 5.1V18.4C0 21.2 2.3 23.5 5.1 23.5H5.1C7.9 23.5 10.2 21.2 10.2 18.4V5.1C10.2 2.3 7.9 0 5.1 0Z" transform="translate(0, 8) scale(0.8)"/>
        <path d="M5.1 0C2.3 0 0 2.3 0 5.1V28.5C0 31.3 2.3 33.6 5.1 33.6H5.1C7.9 33.6 10.2 31.3 10.2 28.5V5.1C10.2 2.3 7.9 0 5.1 0Z" transform="translate(15, 4) scale(0.9)"/>
        <path d="M5.1 0C2.3 0 0 2.3 0 5.1V39.7C0 42.5 2.3 44.8 5.1 44.8H5.1C7.9 44.8 10.2 42.5 10.2 39.7V5.1C10.2 2.3 7.9 0 5.1 0Z" transform="translate(30, 0) scale(1)"/>
      </g>
    </g>
  </svg>
);

export default Logo;
