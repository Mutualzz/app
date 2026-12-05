import { keyframes } from "@emotion/react";

export const typingDotAnimation = keyframes`
    0%, 60%, 100% { transform: translateY(0); opacity: 0.6; }
    30% { transform: translateY(-3px); opacity: 1; }
`;

export const badgePillAnimation = keyframes`
    0% { clip-path: inset(0 50% 0 50% round 9999px); opacity: 0; }
    100% { clip-path: inset(0 0% 0 0% round 9999px); opacity: 1; }
`;

export const typingShimmerAnimation = keyframes`
    0%, 60%, 100% { filter: brightness(1) drop-shadow(0 0 0 transparent); }
    30% { filter: brightness(1.6) drop-shadow(0 0 4px rgba(255, 255, 255, 0.9)); }
`;

export const typingWaveAnimation = keyframes`
    0%, 50%, 100% { transform: translateY(0); }
    25% { transform: translateY(-6px); }
`;

export const typingPulseAnimation = keyframes`
    0%, 60%, 100% { transform: scale(1); }
    30% { transform: scale(1.3); }
`;

export const typingSpinAnimation = keyframes`
    0% { transform: rotate(0deg); }
    50%, 100% { transform: rotate(360deg); }
`;

export const typingJellyAnimation = keyframes`
    0%, 60%, 100% { transform: scale(1, 1); }
    15% { transform: scale(1.25, 0.75); }
    30% { transform: scale(0.8, 1.2); }
    45% { transform: scale(1.1, 0.9); }
`;
