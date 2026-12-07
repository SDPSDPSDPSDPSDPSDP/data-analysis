"use client";

import Link from "next/link";
import { useEffect } from "react";
import LinkButton from "@/components/ui/link-button/LinkButton";
import ErrorText from "@/components/ui/error-text/ErrorText";

// Shows a friendly message instead of a blank page; the raw error goes to the console, not the user.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Page render failed", error);
  }, [error]);
  return (
    <main className="page message-page">
      <h1>This page failed to load</h1>
      <ErrorText>The page hit an unexpected problem. Trying again usually fixes it.</ErrorText>
      <p>
        <LinkButton onClick={retry}>Try again</LinkButton> or <Link href="/">go back to all charts</Link>.
      </p>
    </main>
  );
}
