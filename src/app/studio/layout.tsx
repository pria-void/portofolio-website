/** Layout terpisah untuk Studio — tanpa boot screen, kursor kustom & smooth scroll situs. */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
