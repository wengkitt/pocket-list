import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "leaflet/dist/leaflet.css";
import "./style.css";
export const metadata = {
  title: "Unhyped · Hong Kong Food Guide",
  description:
    "Explore Hong Kong by dish, neighbourhood and restaurant. Save your favourites for later.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
