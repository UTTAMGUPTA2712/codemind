import "./globals.css";
import { SettingsProvider } from "../features/settings/context/SettingsContext";

export const metadata = {
    title: "CodeMind",
    description: "CodeMind App",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>
                <SettingsProvider>
                    {children}
                </SettingsProvider>
            </body>
        </html>
    );
}
