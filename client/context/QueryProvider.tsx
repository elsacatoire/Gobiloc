"use client";

import { createQueryClient } from "@/api/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

export const QueryProvider = ({ children }: { children: ReactNode }) => {
	const [queryClient] = useState(createQueryClient);
	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
};
