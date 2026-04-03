import './globals.css';

export const metadata = {
  title: 'NFL Wins Pool',
  description: 'The Bill Simmons NFL wins pool — 10 friends, 3 teams each, most combined wins takes the pot.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen" style={{ background: 'linear-gradient(170deg, #0b1120 0%, #0d1a2d 40%, #0b1120 100%)' }}>
        {children}
      </body>
    </html>
  );
}
