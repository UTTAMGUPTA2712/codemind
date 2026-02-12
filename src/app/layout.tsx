import "./globals.css";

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
            <body>{children}</body>
        </html>
    );
}
