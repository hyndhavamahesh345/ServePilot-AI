import { Toaster } from 'sonner';
import './globals.css';

export const metadata = {
  title: 'ServePilot AI — Your Restaurant. Running Smarter.',
  description:
    'Multi-tenant AI-powered restaurant back-office platform for supplier invoice extraction, inventory matching, approvals, and purchase order drafting.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-sans min-h-screen bg-[#FAF9F6] text-[#111318]">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
