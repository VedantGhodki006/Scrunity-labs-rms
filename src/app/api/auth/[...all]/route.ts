import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// Created per call, so building the app needs no environment variables.
export const { GET, POST } = toNextJsHandler((request: Request) => getAuth().handler(request));
