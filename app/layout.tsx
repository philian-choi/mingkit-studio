import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "밍킷 스튜디오 (Mingkit Studio) | 푸드 다큐멘터리 대본 아카이브 & 프롬프터",
  description: "밍킷 유튜브 채널의 43편 미식 다큐멘터리 전편 대본 아카이브, 실시간 녹음 프롬프터, 에디터 및 Vercel 자동 배포 스튜디오",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="dark h-full">
      <body className="min-h-full flex flex-col bg-[#09090b] text-[#f4f4f5] antialiased selection:bg-[#f59e0b] selection:text-black">
        {children}
      </body>
    </html>
  );
}
