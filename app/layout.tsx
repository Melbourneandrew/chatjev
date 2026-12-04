import "./style.css";
const description = "A conversation built one word at a time.";
const socialImage = { url: "/chatjev-banded-sphere.png", width: 1200, height: 630, alt: "ChatJEV. One word at a time. A pale, banded ASCII sphere on flat dark gray." };

export const metadata = {
  metadataBase: new URL("https://chatjev.app"),
  openGraph: { type: "website", siteName: "ChatJEV", title: "ChatJEV", description, images: [socialImage] },
  twitter: { card: "summary_large_image", title: "ChatJEV", description, images: [socialImage] },
  icons: { icon: [{ url: "/favicon.ico", sizes: "16x16 32x32 48x48" }, { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" }], apple: "/apple-touch-icon.png" },
  title: "ChatJEV",
  description,
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
