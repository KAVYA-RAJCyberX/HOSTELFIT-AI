import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { PwaRegistrar } from "@/components/PwaRegistrar";

export const metadata: Metadata = {
  title: "HostelFit AI — Student Wellness, Mess Meals & Routine Planner",
  description:
    "AI-powered healthy lifestyle planner for college students living in hostels. Plan balanced meals around hostel mess food, schedule workouts around lectures, and build sustainable habits.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF9F5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAF9F5] text-[#1F2923] font-sans">
        <AppProvider>
          {children}
          <PwaRegistrar />
        </AppProvider>
      </body>
    </html>
  );
}
