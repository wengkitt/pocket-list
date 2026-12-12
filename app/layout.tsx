import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "leaflet/dist/leaflet.css";
import "./style.css";
export const metadata = {
  title: "Pocket List by Weng Kitt",
  description:
    "Weng Kitt’s personal food and drink journal. Browse places, orders and favourites around the world.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
