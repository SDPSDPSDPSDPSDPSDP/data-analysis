"use client";

import "@/styles/global/colors.css";
import "@/styles/global/tokens.css";
import "@/styles/global/base.css";
import "@/styles/global/page.css";
import "@/styles/global/buttons.css";
import "@/styles/global/message-page.css";
import ErrorPage from "./error";

// Replaces the root layout when it fails, so it renders its own html and body.
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
