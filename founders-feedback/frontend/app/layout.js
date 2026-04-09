import "./globals.css";

export const metadata = {
  title: "Founders Feedback",
  description: "Connect founders with testers",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
