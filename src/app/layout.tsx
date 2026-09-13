import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MRCGP LMS — Royal College Training Portal",
  description:
    "Learning, training, and administration portal for MRCGP programs.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} light h-full antialiased`}
      style={{ colorScheme: "light" }}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var accent = localStorage.getItem('mrcgp_accent_color') || 'emerald';
                  document.documentElement.setAttribute('data-accent', accent);
                  
                  function updateTheme() {
                    var theme = localStorage.getItem('mrcgp_theme_mode') || 'light';
                    var isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                    if (isDark) {
                      document.documentElement.classList.add('dark');
                      document.documentElement.classList.remove('light');
                      document.documentElement.style.colorScheme = 'dark';
                    } else {
                      document.documentElement.classList.remove('dark');
                      document.documentElement.classList.add('light');
                      document.documentElement.style.colorScheme = 'light';
                    }
                  }
                  updateTheme();

                  var mq = window.matchMedia('(prefers-color-scheme: dark)');
                  if (mq && mq.addEventListener) {
                    mq.addEventListener('change', function() {
                      if (localStorage.getItem('mrcgp_theme_mode') === 'system') {
                        updateTheme();
                      }
                    });
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-full flex flex-col bg-[#f8f9fa] text-[#191c1d]"
        style={{ colorScheme: "light" }}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
