import {describe, expect, it} from "vitest";
import de from "@/locales/de.json";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import fr from "@/locales/fr.json";
import pt from "@/locales/pt.json";
import ru from "@/locales/ru.json";
import uk from "@/locales/uk.json";
import zh from "@/locales/zh.json";

const KEYS = [
    "bottomBar.tokens",
    "assets.tokens",
    "assets.nfts",
    "assets.nftCount",
    "assets.nftCountLimited",
    "assets.registryDelay",
    "assets.viewAll",
    "assets.swapTokens",
    "assets.swapToken",
    "assets.inviteTitle",
    "assets.inviteDescription",
    "assets.inviteAction",
    "assets.loadError",
    "assets.retry",
    "assets.forSale",
    "assets.auction",
    "assets.auctionEnded",
    "assets.notForSale",
    "assets.lastSale",
    "assets.lastSoldFor",
    "settings.cache.button",
    "settings.cache.confirm",
    "settings.cache.done",
    "settings.cache.error",
    "settings.ipfs.title",
    "settings.ipfs.description",
    "settings.ipfs.hint",
    "settings.ipfs.add",
    "settings.ipfs.url",
    "settings.ipfs.invalid",
    "settings.ipfs.duplicate",
    "settings.ipfs.reset",
    "settings.ipfs.resetConfirm",
    "settings.ipfs.moveUp",
    "settings.ipfs.moveDown",
    "accountWizard.importAccount.importAccountChecking",
    "accountWizard.importAccount.importAccountFound",
    "accountWizard.importAccount.importAccountNotFound",
    "sign.poolAssignmentExplanation",
    "pool.title",
    "pool.solo",
    "pool.soloDescription",
    "pool.change",
    "pool.current",
    "pool.pending",
    "pool.pendingDescription",
    "pool.loadError",
    "pool.publicPools",
    "pool.listError",
    "pool.listEmpty",
    "pool.fee",
    "pool.live",
    "pool.offline",
    "pool.statusUnknown",
    "pool.custom",
    "pool.customDescription",
    "pool.notFound",
    "pool.lookupError",
    "pool.noPublicKey",
    "pool.burn",
    "pool.alreadyCurrent",
    "pool.joined",
];

const lookup = (texts: object, key: string) =>
    key.split(".").reduce<any>((node, part) => node?.[part], texts);

it("translates the pool explanation, which is shown right before signing", () => {
    const texts = [de, en, es, fr, pt, ru, uk, zh].map(({sign}) => sign.poolAssignmentExplanation);
    expect(new Set(texts).size).toBe(texts.length);
});

describe.each(Object.entries({de, en, es, fr, pt, ru, uk, zh}))("locale %s", (_name, texts) => {
    it.each(KEYS)("translates %s", (key) => {
        expect(lookup(texts, key)).toEqual(expect.stringMatching(/\S/));
        // a lost placeholder would hide the value
        const placeholders = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort();
        expect(placeholders(lookup(texts, key))).toEqual(placeholders(lookup(en, key)));
    });
});
