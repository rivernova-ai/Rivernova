import { Geist, Geist_Mono } from 'next/font/google';

// Fonts for the public marketing surface. Shared so portalled UI (dialogs) can
// attach the same CSS variables outside the marketing layout wrapper.
export const geist = Geist({ subsets: ['latin'], variable: '--font-marketing-sans' });
export const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-marketing-mono' });

export const marketingFontVars = `${geist.variable} ${geistMono.variable}`;
