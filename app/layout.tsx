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
    <html lang="ko" className="dark h-full" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const savedTheme = localStorage.getItem('mingkit_theme');
                if (savedTheme === 'light') {
                  document.documentElement.classList.remove('dark');
                } else {
                  document.documentElement.classList.add('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)] antialiased selection:bg-amber-500 selection:text-black">
        {children}
      </body>
    </html>
  );
}
