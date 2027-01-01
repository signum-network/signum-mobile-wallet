import {useMemo} from "react";
import {eq} from "drizzle-orm";
import {ipfsDocuments} from "@/db/schema";
import {useDatabase} from "@/hooks/useDatabase";

/**
 * Keeps text documents from IPFS on the phone. Images have their own cache, see IpfsImage.
 * The CID is all that is needed as key: other content, or another type, has another CID.
 */
export const useIpfsDocumentCache = () => {
    const db = useDatabase();

    return useMemo(
        () => ({
            read: async (cid: string) =>
                (await db.select().from(ipfsDocuments).where(eq(ipfsDocuments.cid, cid)))[0]?.content,
            write: async (cid: string, content: string) => {
                await db
                    .insert(ipfsDocuments)
                    .values({cid, content})
                    .onConflictDoUpdate({target: ipfsDocuments.cid, set: {content}});
            },
        }),
        [db]
    );
};
