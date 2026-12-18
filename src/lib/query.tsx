import type { ComponentType } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Only the Club pages fetch with react-query, so the provider lives with them
// instead of in App (keeps it out of the home page's first download).
const queryClient = new QueryClient();

export function withQuery<P extends object>(Page: ComponentType<P>) {
  const WithQuery = (props: P) => (
    <QueryClientProvider client={queryClient}>
      <Page {...props} />
    </QueryClientProvider>
  );
  return WithQuery;
}
