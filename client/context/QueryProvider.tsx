"use client";

import { createQueryClient } from "@/api/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

// Gives every component the cache of the data read from the API.
export const QueryProvider = ({ children }: { children: ReactNode }) => {
	const [queryClient] = useState(createQueryClient);
	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
};
