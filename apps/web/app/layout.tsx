import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Anbu",
  description: "Personal relationship records and check-in reminders."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
