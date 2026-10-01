import { apiClient } from "@/lib/api/client";
interface InstructorBatch {
    batchId: string;
    title: string;
    slug: string;
    status: string;
    price: number;
    currency: string;
    thumbnail?: string;
    enrollmentCount?: number;
    capacity?: number | null;
    myRole?: string;
    createdAt: string;
}
export interface InstructorStats {
    totalBatches: number;
    totalStudents: number;
    totalRevenue: number;
    recentBatches: InstructorBatch[];
}
export interface InstructorBatchesResponse {
    data: InstructorBatch[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}
export interface MeetingCredentialsResponse {
    zoomClientId: string | null;
    zoomSecretConfigured: boolean;
    jitsiAppId: string | null;
    jitsiSecretConfigured: boolean;
    googleMeetConnected: boolean;
    googleMeetConnectedAt?: string;
}

export interface GoogleConnectionResponse {
    connectionId: string;
    connectedAt: string;
}

export const instructorService = {
    getStats: async (): Promise<InstructorStats> => {
        const { data } = await apiClient.get<InstructorStats>("/instructor/stats");
        return data;
    },
    getBatches: async (page = 1, limit = 10): Promise<InstructorBatchesResponse> => {
        const { data } = await apiClient.get<InstructorBatchesResponse>("/instructor/batches", {
            params: { page, limit }
        });
        return data;
    },
    saveGoogleConnection: async (connectionId: string): Promise<MeetingCredentialsResponse> => {
        const { data } = await apiClient.put<MeetingCredentialsResponse>(
            "/instructor/meeting-credentials/google",
            { connectionId }
        );
        return data;
    },
    getGoogleConnection: async (): Promise<GoogleConnectionResponse | null> => {
        try {
            const { data } = await apiClient.get<MeetingCredentialsResponse>(
                "/instructor/meeting-credentials"
            );
            if (data.googleMeetConnected) {
                return {
                    connectionId: "", // connectionId is not returned for security
                    connectedAt: data.googleMeetConnectedAt || new Date().toISOString(),
                };
            }
            return null;
        } catch {
            return null;
        }
    },
    disconnectGoogle: async (): Promise<void> => {
        await apiClient.delete("/instructor/meeting-credentials/google");
    },
};
