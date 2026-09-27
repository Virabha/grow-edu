"use client";

import { useEffect, useState } from "react";
import { Loader2, LogOut, Video } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { instructorService, type GoogleConnectionResponse } from "@/lib/api/services/instructor";
import { getApiError } from "@/lib/api/errors";

const COMPOSIO_API_URL = process.env.NEXT_PUBLIC_COMPOSIO_API_URL || "https://api.composio.dev/api/v1";
const COMPOSIO_API_KEY = process.env.NEXT_PUBLIC_COMPOSIO_API_KEY;

export function GoogleMeetSection() {
    const [isLoading, setIsLoading] = useState(true);
    const [isConnecting, setIsConnecting] = useState(false);
    const [isDisconnecting, setIsDisconnecting] = useState(false);
    const [connection, setConnection] = useState<GoogleConnectionResponse | null>(null);

    useEffect(() => {
        loadConnection();
    }, []);

    async function loadConnection() {
        try {
            const conn = await instructorService.getGoogleConnection();
            setConnection(conn);
        } catch (err) {
            console.error("Failed to load Google connection:", err);
        } finally {
            setIsLoading(false);
        }
    }

    async function handleConnect() {
        if (!COMPOSIO_API_KEY) {
            toast.error("Composio API key is not configured");
            return;
        }

        setIsConnecting(true);
        try {
            // Open Composio connection modal in a popup
            const width = 600;
            const height = 700;
            const left = window.screenX + (window.outerWidth - width) / 2;
            const top = window.screenY + (window.outerHeight - height) / 2;

            const authUrl = new URL(`${COMPOSIO_API_URL}/connection/authorize`);
            authUrl.searchParams.set("apiKey", COMPOSIO_API_KEY);
            authUrl.searchParams.set("appName", "googlecalendar");
            authUrl.searchParams.set("redirectUrl", `${window.location.origin}/instructor/profile`);

            const popup = window.open(
                authUrl.toString(),
                "ComposioAuth",
                `width=${width},height=${height},left=${left},top=${top}`
            );

            if (!popup) {
                throw new Error("Failed to open connection popup. Please check your browser's popup settings.");
            }

            // Poll for connection completion
            let connectionId: string | null = null;
            let attempts = 0;
            const maxAttempts = 120; // 2 minutes with 1s checks

            const pollInterval = setInterval(async () => {
                attempts++;
                if (attempts > maxAttempts || popup.closed) {
                    clearInterval(pollInterval);
                    if (!connectionId) {
                        throw new Error("Connection window was closed or timed out");
                    }
                    return;
                }

                try {
                    const creds = await instructorService.getGoogleConnection();
                    if (creds && !connectionId) {
                        connectionId = creds.connectionId;
                        clearInterval(pollInterval);
                        popup.close();
                        setConnection(creds);
                        toast.success("Google Calendar connected successfully!");
                    }
                } catch (err) {
                    // Still loading, continue polling
                }
            }, 1000);
        } catch (err) {
            const error = getApiError(err, "Failed to connect Google Calendar");
            toast.error(error.message);
        } finally {
            setIsConnecting(false);
        }
    }

    async function handleDisconnect() {
        if (!confirm("Are you sure you want to disconnect Google Calendar? Your existing meetings will not be affected, but you won't be able to create new meetings.")) {
            return;
        }

        setIsDisconnecting(true);
        try {
            await instructorService.disconnectGoogle();
            setConnection(null);
            toast.success("Google Calendar disconnected");
        } catch (err) {
            const error = getApiError(err, "Failed to disconnect Google Calendar");
            toast.error(error.message);
        } finally {
            setIsDisconnecting(false);
        }
    }

    if (isLoading) {
        return (
            <div className="rounded-md border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-md border border-border bg-card p-5 sm:p-6">
            <div className="mb-5">
                <div className="flex items-center gap-2">
                    <Video className="size-5 text-primary" />
                    <p className="font-display text-xl font-medium text-foreground">
                        Google Meet
                    </p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                    Connect your Google Calendar to create live sessions with Google Meet.
                </p>
            </div>

            {connection ? (
                <div className="space-y-4">
                    <div className="rounded-md bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-3">
                        <p className="text-sm text-green-800 dark:text-green-200">
                            ✓ Connected
                            {connection.userEmail && (
                                <span className="ml-2 font-medium">{connection.userEmail}</span>
                            )}
                        </p>
                        <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                            Connected on {new Date(connection.connectedAt).toLocaleDateString()}
                        </p>
                    </div>
                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleDisconnect}
                        disabled={isDisconnecting}
                        className="gap-1.5"
                    >
                        {isDisconnecting && <Loader2 className="size-3.5 animate-spin" />}
                        {isDisconnecting ? "Disconnecting…" : "Disconnect"}
                    </Button>
                </div>
            ) : (
                <Button
                    onClick={handleConnect}
                    disabled={isConnecting || !COMPOSIO_API_KEY}
                    className="gap-1.5"
                >
                    {isConnecting && <Loader2 className="size-3.5 animate-spin" />}
                    {isConnecting ? "Connecting…" : "Connect Google Calendar"}
                </Button>
            )}
        </div>
    );
}
