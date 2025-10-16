import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RF-DETR Dashboard",
  description: "Live detections feed powered by RF-DETR on Apple Silicon.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-gray-950 text-gray-100 min-h-screen antialiased">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </body>
    </html>
  );
}
